using System.Net.Security;
using System.Text.Json; // NEW: needed for JsonElement in the info endpoint
using Microsoft.Extensions.Options;
using MWL.Companion.Client;
using MWL.Companion.Configuration;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddOptions<CompanionOptions>()
    .Bind(builder.Configuration.GetSection(CompanionOptions.SectionName))
    .ValidateOnStart();

builder.Services.AddSingleton<ManagementApiClientFactory>();

CompanionOptions companionOptions = builder.Configuration
    .GetSection(CompanionOptions.SectionName)
    .Get<CompanionOptions>() ?? new CompanionOptions();

// Register a named HttpClient for each configured Umbraco instance
foreach (var (instanceName, instance) in companionOptions.Instances)
{
    builder.Services
        .AddHttpClient(instanceName)
        .ConfigurePrimaryHttpMessageHandler(() =>
        {
            //the main httpClient handler
            HttpClientHandler handler = new HttpClientHandler();

            // Allow invalid certificates only for loopback (local dev) requests
            if (instance.AllowInvalidCertificate)
            {
                handler.ServerCertificateCustomValidationCallback = (request, certificate, chain, errors) =>
                    errors == SslPolicyErrors.None || (request?.RequestUri?.IsLoopback == true);
            }

            return handler;
        })
        .ConfigureHttpClient(client => client.BaseAddress = new Uri(instance.BaseUrl))
        .AddHttpMessageHandler(sp => new ManagementApiTokenHandler(
            instanceName,
            sp.GetRequiredService<IOptions<CompanionOptions>>(),
            sp.GetRequiredService<ILogger<ManagementApiTokenHandler>>()));
}

// Register CORS so we can configure it below
builder.Services.AddCors();

WebApplication app = builder.Build();

// CHANGED: allowed origins come from configuration (appsettings*.json), so no internal URL is hardcoded
string[] allowedOrigins = app.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();

// Allow the Vue dev server to make requests to the C# API
app.UseCors(policy => policy
    .WithOrigins(allowedOrigins) // CHANGED: was two hardcoded URLs
    .AllowAnyMethod()
    .AllowAnyHeader()
);

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();


// Shared instance validation helper avoids repeating this in every endpoint
bool IsValidInstance(string instance, IOptions<CompanionOptions> options) => options.Value.Instances.ContainsKey(instance);

// Instances endpoint returns all configured instance names
app.MapGet("/api/instances", (IOptions<CompanionOptions> options) => {
    var result = options.Value.Instances.Select(kv => new {
        name = kv.Key,
        baseUrl = kv.Value.BaseUrl
    });
    return Results.Ok(result);
});

// Returns a BadRequest result if the instance is invalid, otherwise null
IResult? ValidateInstance(string instance, IOptions<CompanionOptions> options)
{
    if (!IsValidInstance(instance, options))
        return Results.BadRequest($"Unknown instance: '{instance}'");

    // Return null if valid caller checks for null to decide whether to short-circuit
    return null;
}

// Returns the configured languages for this instance, used to populate
// the language switcher.
app.MapGet("/api/languages", async (string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    return Results.Ok(await factory.Create(instance).GetLanguagesAsync(cancellationToken));
});

// — Content endpoints — grouped under /api/content
var contentApi = app.MapGroup("/api/content");

// Fetches the root level of the page tree Vue calls: GET /api/tree/root. This returns the top-level pages (like "MWL")
contentApi.MapGet("/tree/root", async (string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    // Create the API client using the "Local" instance from appsettings.json. This client already has the auth token handled automatically
    var client = factory.Create(instance);

    // Call the existing method in managementapiclient.cs that fetches the root pages
    var result = await client.GetDocumentTreeRootAsync();

    // Send the result back to Vue as JSON
    return Results.Ok(result);
});

// Fetches the children of a specific page
contentApi.MapGet("/tree/children/{parentId:guid}", async (Guid parentId, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    // parentId comes from the URL — Vue passes the page ID it wants children for
    var client = factory.Create(instance);

    // Fetch children of the page with the given ID
    var result = await client.GetDocumentTreeChildrenAsync(parentId);

    return Results.Ok(result);
});

// Fetches the full content of a single page. This is the detailed content all the blocks, text, images etc.
contentApi.MapGet("/document/{id:guid}", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);

    // Fetch the full document content by ID
    var result = await client.GetDocumentAsync(id);

    return Results.Ok(result);
});

// Returns the ancestor pages for breadcrumb navigation
contentApi.MapGet("/document/{id:guid}/ancestors", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);
    var result = await client.GetDocumentAncestorsAsync(id);
    return Results.Ok(result);
});

// NEW: everything the Info tab needs in one call: public URLs, document type and template.
// Each part is fetched on its own, so one failing part (e.g. 403) does not break the others.
contentApi.MapGet("/document/{id:guid}/info", async (
    Guid id,
    Guid? documentTypeId,
    Guid? templateId,
    string instance,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);

    // Runs one call; returns null instead of throwing
    async Task<JsonElement?> Try(Func<Task<JsonElement>> call)
    {
        try { return await call(); }
        catch (HttpRequestException) { return null; }
    }

    // The item endpoints return an array; the first entry is the one asked for
    static JsonElement? First(JsonElement? element) =>
        element is { ValueKind: JsonValueKind.Array } array && array.GetArrayLength() > 0
            ? array[0].Clone()
            : null;

    var urls = await Try(() => client.GetDocumentUrlsAsync(id, cancellationToken));
    var documentType = documentTypeId is null ? null : First(await Try(() => client.GetDocumentTypeItemAsync(documentTypeId.Value, cancellationToken)));
    var template = templateId is null ? null : First(await Try(() => client.GetTemplateItemAsync(templateId.Value, cancellationToken)));

    return Results.Ok(new { urls, documentType, template });
});

// Returns a document type definition as raw JSON
contentApi.MapGet("/document-type/{id:guid}", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    // Reject unknown instances
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    try
    {
        // Forward to Umbraco and return its JSON as-is
        return Results.Ok(await factory.Create(instance).GetDocumentTypeAsync(id, cancellationToken));
    }
    catch (HttpRequestException ex)
    {
        // Surfaces Umbraco's message, e.g. "403 Forbidden" if the API user can't read Settings
        return Results.BadRequest(ex.Message);
    }
});

// Returns a data type definition as raw JSON
contentApi.MapGet("/data-type/{id:guid}", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    // Reject unknown instances
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    try
    {
        // Forward to Umbraco and return its JSON as-is
        return Results.Ok(await factory.Create(instance).GetDataTypeAsync(id, cancellationToken));
    }
    catch (HttpRequestException ex)
    {
        return Results.BadRequest(ex.Message);
    }
});

contentApi.MapPost("/document", async (
    CreateDocumentRequestModel request,
    string instance,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    // Reject payloads missing the fields Umbraco requires, with a clear message
    if (request.Id is null || request.Id == Guid.Empty) return Results.BadRequest("Id is required.");
    if (request.Parent is null) return Results.BadRequest("Parent is required.");
    if (request.DocumentType is null) return Results.BadRequest("DocumentType is required.");

    var client = factory.Create(instance);

    // Forward the create straight to Umbraco's Management API
    using var response = await client.CreateDocumentAsync(request, cancellationToken);
    return Results.Ok(new { id = request.Id });
});

contentApi.MapPut("/document/{id:guid}", async (
    Guid id,
    UpdateDocumentRequestModel request,
    string instance,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);

    // Forward the update straight to Umbraco's Management API
    await client.UpdateDocumentAsync(id, request, cancellationToken);

    // No content to return on a successful update
    return Results.NoContent();
});

contentApi.MapPut("/document/{id:guid}/name", async (
    Guid id,
    RenameRequest request,
    string instance,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    if (string.IsNullOrWhiteSpace(request.Name)) return Results.BadRequest("Name is required.");

    var client = factory.Create(instance);
    var document = await client.GetDocumentAsync(id, cancellationToken);
    var update = new UpdateDocumentRequestModel
    {
        Values = document.Values.Select(value => new DocumentValueRequestModel { Culture = value.Culture, Segment = value.Segment, Alias = value.Alias, Value = value.Value }).ToList(),
        Variants = document.Variants.Select((variant, index) => new DocumentVariantRequestModel { Culture = variant.Culture, Segment = variant.Segment, Name = index == 0 ? request.Name.Trim() : variant.Name }).ToList(),
        Template = document.Template
    };

    await client.UpdateDocumentAsync(id, update, cancellationToken);
    return Results.NoContent();
});

// Returns one page of a container's children as { total, items: [{ id }] }.
// sort = index (highest index first) | name (A-Z) | updated (newest first); search filters by name.
contentApi.MapGet("/articles/{parentId:guid}", async (
    Guid parentId,
    string instance,
    string? sort,
    string? search,
    int? skip,
    int? take,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // Reject unknown instances
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    // Clamp paging values so a bad query string can't request everything at once
    int safeSkip = Math.Max(skip ?? 0, 0);
    int safeTake = Math.Clamp(take ?? 20, 1, 100);

    // Treat blank search as "no search"
    string? filter = string.IsNullOrWhiteSpace(search) ? null : search.Trim();

    var client = factory.Create(instance);
    string orderBy;
    string orderDirection;
    switch (sort)
    {
        case null:
        case "":
        case "index":
            // Highest index first (newest first); "sortOrder" is the value to change if Umbraco rejects it
            orderBy = "sortOrder";
            orderDirection = "Descending";
            break;
        case "name":
            orderBy = "name";
            orderDirection = "Ascending";
            break;
        case "updated":
            orderBy = "updateDate";
            orderDirection = "Descending";
            break;
        default:
            return Results.BadRequest($"Unknown sort: '{sort}'");
    }

    try
    {
        // Named cancellationToken because filter sits before it in the signature
        var collection = await client.GetDocumentCollectionAsync(parentId, orderBy, orderDirection, safeSkip, safeTake, filter, cancellationToken: cancellationToken);
        return Results.Ok(new { total = collection.Total, items = collection.Items.Select(item => new { id = item.Id }) });
    }
    catch (HttpRequestException ex)
    {
        // Surface Umbraco's error text (e.g. an unsupported orderBy) instead of a bare 500
        return Results.BadRequest(ex.Message);
    }
});

// Publishes a document. Vue sends PublishDocumentRequestModel directly ({ publishSchedules: [{ culture, schedule: null }] }); schedule null = publish now.
contentApi.MapPut("/document/{id:guid}/publish", async (
    Guid id,
    PublishDocumentRequestModel request,
    string instance,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // Reject unknown instances
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    try
    {
        // Forward to Umbraco's publish endpoint
        await factory.Create(instance).PublishDocumentAsync(id, request, cancellationToken);
        return Results.NoContent();
    }
    catch (HttpRequestException ex)
    {
        return Results.BadRequest(ex.Message);
    }
});

// Unpublishes a document (it goes back to Draft, and is NOT deleted). Vue sends UnpublishDocumentRequestModel: { cultures: ["en-US"] }
contentApi.MapPut("/document/{id:guid}/unpublish", async (
    Guid id,
    UnpublishDocumentRequestModel request,
    string instance,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // Reject unknown instances
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    try
    {
        // Forward to Umbraco's unpublish endpoint
        await factory.Create(instance).UnpublishDocumentAsync(id, request, cancellationToken);
        return Results.NoContent();
    }
    catch (HttpRequestException ex)
    {
        // Same reasoning as publish: surface Umbraco's message
        return Results.BadRequest(ex.Message);
    }
});

contentApi.MapDelete("/document/{id:guid}", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    await factory.Create(instance).DeleteDocumentAsync(id, cancellationToken);
    return Results.NoContent();
});

contentApi.MapGet("/recycle-bin", async (string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    return Results.Ok(await factory.Create(instance).GetDocumentRecycleBinRootAsync(cancellationToken));
});

contentApi.MapGet("/recycle-bin/children/{parentId:guid}", async (Guid parentId, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    return Results.Ok(await factory.Create(instance).GetDocumentRecycleBinChildrenAsync(parentId, cancellationToken));
});

contentApi.MapPut("/recycle-bin/{id:guid}/restore", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    await factory.Create(instance).RestoreDocumentAsync(id, cancellationToken);
    return Results.NoContent();
});

// Media endpoints grouped under /api/media
var mediaApi = app.MapGroup("/api/media");

// accepts skip/take
mediaApi.MapGet("/tree/root", async (
    string instance,
    int? skip,
    int? take,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    // clamp paging values so a bad query string can't request everything at once
    int safeSkip = Math.Max(skip ?? 0, 0);
    int safeTake = Math.Clamp(take ?? 100, 1, 100);

    var client = factory.Create(instance);
    var result = await client.GetMediaTreeRootAsync(safeSkip, safeTake, cancellationToken);
    return Results.Ok(result);
});

mediaApi.MapPost("/upload", async (HttpRequest request, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null)
        return validationError;
    if (!request.HasFormContentType)
        return Results.BadRequest("A multipart file upload is required.");

    var form = await request.ReadFormAsync(cancellationToken);
    var file = form.Files.GetFile("file");
    if (file is null || file.Length == 0)
        return Results.BadRequest("Choose an image to upload.");
    if (!file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
        return Results.BadRequest("Only image files are allowed.");

    var root = await factory.Create(instance).GetMediaTreeRootAsync(cancellationToken: cancellationToken);
    var mediaTypeId = root.Items.FirstOrDefault(item => item.MediaType?.Icon != "icon-folder")?.MediaType?.Id;
    if (mediaTypeId is null)
        return Results.BadRequest("No image media type is available.");

    var client = factory.Create(instance);
    await using var stream = file.OpenReadStream();
    using var response = await client.CreateMediaAsync(mediaTypeId.Value, Path.GetFileNameWithoutExtension(file.FileName), stream, Path.GetFileName(file.FileName), file.ContentType, cancellationToken: cancellationToken);
    string? mediaId = null;
    if (response.Headers.TryGetValues("Umb-Generated-Resource", out var generatedResources))
    {
        var generatedResource = generatedResources.FirstOrDefault();
        if (Guid.TryParse(generatedResource, out var generatedId))
        {
            mediaId = generatedId.ToString();
        }
        else if (Uri.TryCreate(generatedResource, UriKind.RelativeOrAbsolute, out var resourceUri)
                 && Guid.TryParse(resourceUri.Segments.LastOrDefault()?.Trim('/'), out var resourceId))
        {
            mediaId = resourceId.ToString();
        }
    }

    return Results.Ok(new { id = mediaId });
});

mediaApi.MapGet("/tree/children/{parentId:guid}", async (
    Guid parentId,
    string instance,
    int? skip,
    int? take,
    ManagementApiClientFactory factory,
    IOptions<CompanionOptions> options,
    CancellationToken cancellationToken) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    int safeSkip = Math.Max(skip ?? 0, 0);
    int safeTake = Math.Clamp(take ?? 100, 1, 100);

    var client = factory.Create(instance);
    var result = await client.GetMediaTreeChildrenAsync(parentId, safeSkip, safeTake, cancellationToken);
    return Results.Ok(result);
});

mediaApi.MapGet("/{id:guid}", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);
    var result = await client.GetMediaAsync(id);
    return Results.Ok(result);
});

mediaApi.MapGet("/{id:guid}/file", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);
    var media = await client.GetMediaAsync(id, cancellationToken);
    var fileValue = media.Values.FirstOrDefault(value => value.Alias == "umbracoFile")?.Value;
    if (fileValue is null || !fileValue.Value.TryGetProperty("src", out var sourceProperty))
        return Results.NotFound("The media file URL was not found.");

    var source = sourceProperty.GetString();
    if (string.IsNullOrWhiteSpace(source)) return Results.NotFound("The media file URL was not found.");

    using var response = await client.GetMediaFileAsync(source, cancellationToken);
    if (!response.IsSuccessStatusCode) return Results.StatusCode((int)response.StatusCode);

    var bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);
    var contentType = response.Content.Headers.ContentType?.ToString() ?? "application/octet-stream";
    return Results.File(bytes, contentType);
});

mediaApi.MapPut("/{id:guid}", async (Guid id, RenameRequest request, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    if (string.IsNullOrWhiteSpace(request.Name)) return Results.BadRequest("Name is required.");

    var client = factory.Create(instance);
    var media = await client.GetMediaAsync(id, cancellationToken);
    var update = new UpdateMediaRequestModel
    {
        Values = media.Values.Select(value => new MediaValueModel { Culture = value.Culture, Segment = value.Segment, Alias = value.Alias, Value = value.Value }).ToList(),
        Variants = media.Variants.Select((variant, index) => new MediaVariantRequestModel { Culture = variant.Culture, Segment = variant.Segment, Name = index == 0 ? request.Name.Trim() : variant.Name }).ToList()
    };

    await client.UpdateMediaAsync(id, update, cancellationToken);
    return Results.NoContent();
});

mediaApi.MapDelete("/{id:guid}", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    await factory.Create(instance).DeleteMediaAsync(id, cancellationToken);
    return Results.NoContent();
});

mediaApi.MapGet("/recycle-bin", async (string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    return Results.Ok(await factory.Create(instance).GetMediaRecycleBinRootAsync(cancellationToken));
});

mediaApi.MapGet("/recycle-bin/children/{parentId:guid}", async (Guid parentId, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    return Results.Ok(await factory.Create(instance).GetMediaRecycleBinChildrenAsync(parentId, cancellationToken));
});

mediaApi.MapPut("/recycle-bin/{id:guid}/restore", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options, CancellationToken cancellationToken) =>
{
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;
    await factory.Create(instance).RestoreMediaAsync(id, cancellationToken);
    return Results.NoContent();
});

mediaApi.MapGet("/{id:guid}/ancestors", async (Guid id, string instance, ManagementApiClientFactory factory, IOptions<CompanionOptions> options) =>
{
    // If validation fails, return the error result immediately
    var validationError = ValidateInstance(instance, options);
    if (validationError is not null) return validationError;

    var client = factory.Create(instance);
    var result = await client.GetMediaAncestorsAsync(id);
    return Results.Ok(result);
});

app.MapFallbackToFile("index.html");
app.Run();

public sealed record RenameRequest(string Name);