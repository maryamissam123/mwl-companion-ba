using System.Net.Http.Json;
using System.Text.Json;

namespace MWL.Companion.Client;

/// <summary>
/// Typed client for the Umbraco Management API (v1). Created per request via ManagementApiClientFactory, which supplies a named HttpClient 
/// pre-configured with the instance base URL and the auth token handler.
/// </summary>
public sealed class ManagementApiClient(HttpClient http)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    //Content aka Document(s)

    public Task<PagedDocumentTreeItemResponseModel> GetDocumentTreeRootAsync(int? skip = null, int? take = null, CancellationToken cancellationToken = default)
        => GetAsync<PagedDocumentTreeItemResponseModel>(AppendQuery("/umbraco/management/api/v1/tree/document/root", skip, take), cancellationToken);

    public Task<PagedDocumentTreeItemResponseModel> GetDocumentTreeChildrenAsync(Guid parentId, int? skip = null, int? take = null, CancellationToken cancellationToken = default)
        => GetAsync<PagedDocumentTreeItemResponseModel>(AppendQuery($"/umbraco/management/api/v1/tree/document/children?parentId={parentId}", skip, take), cancellationToken);

    // Fetches a sorted, paged, optionally filtered list of a document's children via
    // Umbraco's collection endpoint. filter matches against the child's name.
    public Task<PagedDocumentCollectionResponseModel> GetDocumentCollectionAsync(Guid parentId, string orderBy, string orderDirection, int skip, int take, string? filter = null, CancellationToken cancellationToken = default)
    {
        // Base URL with ordering and paging
        string url = $"/umbraco/management/api/v1/collection/document/{parentId}?orderBy={Uri.EscapeDataString(orderBy)}&orderDirection={orderDirection}&skip={skip}&take={take}";

        // Only add the filter when there is one, escaped so special characters are safe
        if (!string.IsNullOrWhiteSpace(filter)) url += $"&filter={Uri.EscapeDataString(filter)}";

        return GetAsync<PagedDocumentCollectionResponseModel>(url, cancellationToken);
    }

    public Task<DocumentResponseModel> GetDocumentAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<DocumentResponseModel>($"/umbraco/management/api/v1/document/{id}", cancellationToken);

    public Task<List<DocumentItemResponseModel>> GetDocumentAncestorsAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<List<DocumentAncestorsResponseModel>>($"/umbraco/management/api/v1/item/document/ancestors?id={id}", cancellationToken)
            .ContinueWith(t => t.Result.FirstOrDefault()?.Ancestors ?? [], cancellationToken);

    public async Task<HttpResponseMessage> UpdateDocumentAsync(Guid id, UpdateDocumentRequestModel model, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsJsonAsync($"/umbraco/management/api/v1/document/{id}", model, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    // POSTs a new document to Umbraco. Umbraco answers 201 Created with an
    // EMPTY body (the new id comes back in a header), so we don't try to parse JSON here.
    public async Task<HttpResponseMessage> CreateDocumentAsync(CreateDocumentRequestModel model, CancellationToken cancellationToken = default)
    {
        // Send the request using the same JSON options as every other call
        HttpResponseMessage response = await http.PostAsJsonAsync("/umbraco/management/api/v1/document", model, JsonOptions, cancellationToken);

        // Throw a descriptive exception (including Umbraco's error body) on failure
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public async Task<HttpResponseMessage> DeleteDocumentAsync(Guid id, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsync($"/umbraco/management/api/v1/document/{id}/move-to-recycle-bin", null, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public Task<PagedDocumentRecycleBinItemResponseModel> GetDocumentRecycleBinRootAsync(CancellationToken cancellationToken = default)
        => GetAsync<PagedDocumentRecycleBinItemResponseModel>("/umbraco/management/api/v1/recycle-bin/document/root", cancellationToken);

    public Task<PagedDocumentRecycleBinItemResponseModel> GetDocumentRecycleBinChildrenAsync(Guid parentId, CancellationToken cancellationToken = default)
        => GetAsync<PagedDocumentRecycleBinItemResponseModel>($"/umbraco/management/api/v1/recycle-bin/document/children?parentId={parentId}", cancellationToken);

    public async Task<HttpResponseMessage> RestoreDocumentAsync(Guid id, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsJsonAsync($"/umbraco/management/api/v1/recycle-bin/document/{id}/restore", new { target = (object?)null }, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public async Task<HttpResponseMessage> PublishDocumentAsync(Guid id, PublishDocumentRequestModel model, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsJsonAsync($"/umbraco/management/api/v1/document/{id}/publish", model, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public async Task<HttpResponseMessage> UnpublishDocumentAsync(Guid id, UnpublishDocumentRequestModel model, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsJsonAsync($"/umbraco/management/api/v1/document/{id}/unpublish", model, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    // Fetches a document type definition as raw JSON (properties, compositions, ...)
    public Task<JsonElement> GetDocumentTypeAsync(Guid id, CancellationToken cancellationToken = default)
        // GET the document type and hand back the JSON untouched, so no model class is needed
        => GetAsync<JsonElement>($"/umbraco/management/api/v1/document-type/{id}", cancellationToken);

    // Fetches a data type definition as raw JSON (editor alias + configuration, e.g. the block config)
    public Task<JsonElement> GetDataTypeAsync(Guid id, CancellationToken cancellationToken = default)
        // raw JSON passthrough
        => GetAsync<JsonElement>($"/umbraco/management/api/v1/data-type/{id}", cancellationToken);

    // NEW: public URLs of a document, one per published culture. Empty list when it is not published.
    public Task<JsonElement> GetDocumentUrlsAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<JsonElement>($"/umbraco/management/api/v1/document/urls?id={id}", cancellationToken);

    // NEW: name and icon of a document type (the item endpoint needs less permission than the full one)
    public Task<JsonElement> GetDocumentTypeItemAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<JsonElement>($"/umbraco/management/api/v1/item/document-type?id={id}", cancellationToken);

    // NEW: name of a template
    public Task<JsonElement> GetTemplateItemAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<JsonElement>($"/umbraco/management/api/v1/item/template?id={id}", cancellationToken);

    // Fetches the languages actually configured on this Umbraco instance.
    public Task<PagedLanguageResponseModel> GetLanguagesAsync(CancellationToken cancellationToken = default)
        => GetAsync<PagedLanguageResponseModel>("/umbraco/management/api/v1/language", cancellationToken);

    //Media

    public Task<PagedMediaTreeItemResponseModel> GetMediaTreeRootAsync(int? skip = null, int? take = null, CancellationToken cancellationToken = default)
        => GetAsync<PagedMediaTreeItemResponseModel>(AppendQuery("/umbraco/management/api/v1/tree/media/root", skip, take), cancellationToken);

    public Task<PagedMediaTreeItemResponseModel> GetMediaTreeChildrenAsync(Guid parentId, int? skip = null, int? take = null, CancellationToken cancellationToken = default)
        => GetAsync<PagedMediaTreeItemResponseModel>(AppendQuery($"/umbraco/management/api/v1/tree/media/children?parentId={parentId}", skip, take), cancellationToken);

    public Task<MediaResponseModel> GetMediaAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<MediaResponseModel>($"/umbraco/management/api/v1/media/{id}", cancellationToken);

    public Task<HttpResponseMessage> GetMediaFileAsync(string path, CancellationToken cancellationToken = default)
        => http.GetAsync(path, cancellationToken);

    public async Task<HttpResponseMessage> CreateMediaAsync(Guid mediaTypeId, string name, Stream fileStream, string fileName, string contentType, Guid? parentId = null, CancellationToken cancellationToken = default)
    {
        var temporaryFileId = Guid.NewGuid();
        using (var upload = new MultipartFormDataContent())
        {
            upload.Add(new StringContent(temporaryFileId.ToString()), "Id");
            var fileContent = new StreamContent(fileStream);
            fileContent.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(contentType);
            upload.Add(fileContent, "File", fileName);

            using HttpResponseMessage uploadResponse = await http.PostAsync("/umbraco/management/api/v1/temporary-file", upload, cancellationToken);
            await EnsureSuccessAsync(uploadResponse, cancellationToken);
        }

        var metadata = new
        {
            values = new[] { new { alias = "umbracoFile", value = new { temporaryFileId } } },
            variants = new[] { new { name } },
            parent = parentId.HasValue ? new { id = parentId.Value } : null,
            mediaType = new { id = mediaTypeId }
        };

        HttpResponseMessage response = await http.PostAsJsonAsync("/umbraco/management/api/v1/media", metadata, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public async Task<HttpResponseMessage> UpdateMediaAsync(Guid id, UpdateMediaRequestModel model, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsJsonAsync($"/umbraco/management/api/v1/media/{id}", model, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public async Task<HttpResponseMessage> DeleteMediaAsync(Guid id, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsync($"/umbraco/management/api/v1/media/{id}/move-to-recycle-bin", null, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public Task<PagedMediaRecycleBinItemResponseModel> GetMediaRecycleBinRootAsync(CancellationToken cancellationToken = default)
        => GetAsync<PagedMediaRecycleBinItemResponseModel>("/umbraco/management/api/v1/recycle-bin/media/root", cancellationToken);

    public Task<PagedMediaRecycleBinItemResponseModel> GetMediaRecycleBinChildrenAsync(Guid parentId, CancellationToken cancellationToken = default)
        => GetAsync<PagedMediaRecycleBinItemResponseModel>($"/umbraco/management/api/v1/recycle-bin/media/children?parentId={parentId}", cancellationToken);

    public async Task<HttpResponseMessage> RestoreMediaAsync(Guid id, CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response = await http.PutAsJsonAsync($"/umbraco/management/api/v1/recycle-bin/media/{id}/restore", new { target = (object?)null }, JsonOptions, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return response;
    }

    public Task<List<MediaItemResponseModel>> GetMediaAncestorsAsync(Guid id, CancellationToken cancellationToken = default)
        => GetAsync<List<MediaAncestorsResponseModel>>($"/umbraco/management/api/v1/item/media/ancestors?id={id}", cancellationToken)
            .ContinueWith(t => t.Result.FirstOrDefault()?.Ancestors ?? [], cancellationToken);

    // ---- Internals ----

    private static string AppendQuery(string path, int? skip, int? take)
    {
        if (skip is null && take is null)
        {
            return path;
        }

        char separator = path.Contains('?') ? '&' : '?';
        return $"{path}{separator}skip={skip}&take={take}";
    }

    private async Task<T> GetAsync<T>(string path, CancellationToken cancellationToken)
    {
        using HttpResponseMessage response = await http.GetAsync(path, cancellationToken);
        await EnsureSuccessAsync(response, cancellationToken);
        return await response.Content.ReadFromJsonAsync<T>(JsonOptions, cancellationToken)
            ?? throw new InvalidOperationException($"Empty response body for {path}.");
    }

    private static async Task EnsureSuccessAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        if (response.IsSuccessStatusCode)
        {
            return;
        }

        string body = await response.Content.ReadAsStringAsync(cancellationToken);
        throw new HttpRequestException($"{(int)response.StatusCode} {response.ReasonPhrase}: {Truncate(body)}");
    }

    private static string Truncate(string value, int maxLength = 500)
        => value.Length <= maxLength ? value : value[..maxLength];
}