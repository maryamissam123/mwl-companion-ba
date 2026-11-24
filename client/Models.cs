using System.Text.Json;

namespace MWL.Companion.Client;

// Response models mirror the Umbraco Management API (v1) OpenAPI spec, committed at
// specs/umbraco-management-api.swagger.json. Property casing follows JSON defaults (camelCase).

public sealed class TokenResponse
{
    [System.Text.Json.Serialization.JsonPropertyName("access_token")]
    public string? AccessToken { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("token_type")]
    public string? TokenType { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("expires_in")]
    public long ExpiresIn { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("scope")]
    public string? Scope { get; set; }
}

// ---- Content ("document") ----

// Unknown JSON properties are ignored by the deserializer.
public sealed class PagedDocumentCollectionResponseModel
{
    // Total number of children, ignoring skip/take (used to compute page count)
    public long Total { get; set; }

    // The children on the requested page, in the requested order
    public List<DocumentCollectionItemResponseModel> Items { get; set; } = [];
}

public sealed class DocumentCollectionItemResponseModel
{
    // The child document's id
    public Guid Id { get; set; }
}
public sealed class PagedDocumentTreeItemResponseModel
{
    public int Total { get; set; }
    public List<DocumentTreeItemResponseModel> Items { get; set; } = [];
}

public sealed class DocumentTreeItemResponseModel
{
    public bool HasChildren { get; set; }
    public Guid Id { get; set; }
    public ReferenceByIdModel? Parent { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public bool NoAccess { get; set; }
    public bool IsTrashed { get; set; }
    public DateTimeOffset CreateDate { get; set; }
    public bool IsProtected { get; set; }
    public List<ReferenceByIdModel> Ancestors { get; set; } = [];
    public DocumentTypeReferenceResponseModel? DocumentType { get; set; }
    public List<DocumentVariantItemResponseModel> Variants { get; set; } = [];
}

public sealed class PagedDocumentRecycleBinItemResponseModel
{
    public long Total { get; set; }
    public List<DocumentRecycleBinItemResponseModel> Items { get; set; } = [];
}

public sealed class DocumentRecycleBinItemResponseModel
{
    public Guid Id { get; set; }
    public DateTimeOffset CreateDate { get; set; }
    public bool HasChildren { get; set; }
    public ReferenceByIdModel? Parent { get; set; }
    public DocumentTypeReferenceResponseModel? DocumentType { get; set; }
    public List<DocumentVariantItemResponseModel> Variants { get; set; } = [];
}

public sealed class DocumentVariantItemResponseModel
{
    public string Name { get; set; } = string.Empty;
    public string? Culture { get; set; }
    public Guid Id { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public string State { get; set; } = string.Empty;
}

public sealed class DocumentResponseModel
{
    public List<DocumentValueResponseModel> Values { get; set; } = [];
    public List<DocumentVariantResponseModel> Variants { get; set; } = [];
    public Guid Id { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public DocumentTypeReferenceResponseModel? DocumentType { get; set; }
    public ReferenceByIdModel? Template { get; set; }
    public bool IsTrashed { get; set; }
}

public sealed class DocumentValueResponseModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Alias { get; set; } = string.Empty;
    public JsonElement? Value { get; set; }
    public string EditorAlias { get; set; } = string.Empty;
}

public sealed class DocumentVariantResponseModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTimeOffset CreateDate { get; set; }
    public DateTimeOffset UpdateDate { get; set; }
    public string State { get; set; } = string.Empty;
    public DateTimeOffset? PublishDate { get; set; }
    public DateTimeOffset? ScheduledPublishDate { get; set; }
    public DateTimeOffset? ScheduledUnpublishDate { get; set; }
    public Guid Id { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
}

public sealed class UpdateDocumentRequestModel
{
    public List<DocumentValueRequestModel> Values { get; set; } = [];
    public List<DocumentVariantRequestModel> Variants { get; set; } = [];
    public ReferenceByIdModel? Template { get; set; }
}

// Request body for creating a document. Mirrors UpdateDocumentRequestModel
// but adds the four fields the POST schema needs that PUT doesn't:
// Id, Parent, DocumentType (Template is optional on create in practice, but we send it).
public sealed class CreateDocumentRequestModel
{
    // Client-generated UUID — Umbraco's create schema takes the id up front
    public Guid? Id { get; set; }

    // The container this document is created under (null would mean tree root)
    public ReferenceByIdModel? Parent { get; set; }

    // Which document type to create — for newsPage this is a constant from the Vue store
    public ReferenceByIdModel? DocumentType { get; set; }

    // Which template the document uses
    public ReferenceByIdModel? Template { get; set; }

    // Property values, same shape as on update
    public List<DocumentValueRequestModel> Values { get; set; } = [];

    // Culture variants with their names, same shape as on update
    public List<DocumentVariantRequestModel> Variants { get; set; } = [];
}

public sealed class DocumentValueRequestModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Alias { get; set; } = string.Empty;
    public JsonElement? Value { get; set; }
}

public sealed class DocumentVariantRequestModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Name { get; set; } = string.Empty;
}

public sealed class PublishDocumentRequestModel
{
    public List<CultureAndScheduleRequestModel> PublishSchedules { get; set; } = [];
}

public sealed class CultureAndScheduleRequestModel
{
    public string? Culture { get; set; }
    public ScheduleRequestModel? Schedule { get; set; }
}

public sealed class ScheduleRequestModel
{
    public DateTimeOffset? PublishTime { get; set; }
    public DateTimeOffset? UnpublishTime { get; set; }
}

public sealed class UnpublishDocumentRequestModel
{
    public List<string> Cultures { get; set; } = [];
}

public sealed class PagedLanguageResponseModel
{
    public long Total { get; set; }
    public List<LanguageResponseModel> Items { get; set; } = [];
}

public sealed class LanguageResponseModel
{
    public string IsoCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool IsDefault { get; set; }
    public bool IsMandatory { get; set; }
    public string? FallbackIsoCode { get; set; }
}

// ---- Media ----

public sealed class PagedMediaTreeItemResponseModel
{
    public int Total { get; set; }
    public List<MediaTreeItemResponseModel> Items { get; set; } = [];
}

public sealed class MediaTreeItemResponseModel
{
    public bool HasChildren { get; set; }
    public Guid Id { get; set; }
    public ReferenceByIdModel? Parent { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public bool NoAccess { get; set; }
    public bool IsTrashed { get; set; }
    public DateTimeOffset CreateDate { get; set; }
    public MediaTypeReferenceResponseModel? MediaType { get; set; }
    public List<VariantItemResponseModel> Variants { get; set; } = [];
}

public sealed class PagedMediaRecycleBinItemResponseModel
{
    public long Total { get; set; }
    public List<MediaRecycleBinItemResponseModel> Items { get; set; } = [];
}

public sealed class MediaRecycleBinItemResponseModel
{
    public Guid Id { get; set; }
    public DateTimeOffset CreateDate { get; set; }
    public bool HasChildren { get; set; }
    public ReferenceByIdModel? Parent { get; set; }
    public MediaTypeReferenceResponseModel? MediaType { get; set; }
    public List<VariantItemResponseModel> Variants { get; set; } = [];
}

public sealed class VariantItemResponseModel
{
    public string Name { get; set; } = string.Empty;
    public string? Culture { get; set; }
}

public sealed class MediaResponseModel
{
    public List<MediaValueResponseModel> Values { get; set; } = [];
    public List<MediaVariantResponseModel> Variants { get; set; } = [];
    public Guid Id { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public bool IsTrashed { get; set; }
    public MediaTypeReferenceResponseModel? MediaType { get; set; }
}

public sealed class UpdateMediaRequestModel
{
    public List<MediaValueModel> Values { get; set; } = [];
    public List<MediaVariantRequestModel> Variants { get; set; } = [];
}

public sealed class MediaValueModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Alias { get; set; } = string.Empty;
    public JsonElement? Value { get; set; }
}

public sealed class MediaVariantRequestModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Name { get; set; } = string.Empty;
}

public sealed class MediaValueResponseModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Alias { get; set; } = string.Empty;
    public JsonElement? Value { get; set; }
    public string EditorAlias { get; set; } = string.Empty;
}

public sealed class MediaVariantResponseModel
{
    public string? Culture { get; set; }
    public string? Segment { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTimeOffset CreateDate { get; set; }
    public DateTimeOffset UpdateDate { get; set; }
}

// ---- Shared ----

public sealed class FlagModel
{
    public string Alias { get; set; } = string.Empty;
}

public sealed class ReferenceByIdModel
{
    public Guid Id { get; set; }
}

// ---- Item lookups (names for breadcrumbs, ancestors) ----

public sealed class DocumentItemResponseModel
{
    public Guid Id { get; set; }
    public bool HasChildren { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public bool IsTrashed { get; set; }
    public bool IsProtected { get; set; }
    public DocumentTypeReferenceResponseModel? DocumentType { get; set; }
    public List<DocumentVariantItemResponseModel> Variants { get; set; } = [];
}

public sealed class MediaItemResponseModel
{
    public Guid Id { get; set; }
    public bool HasChildren { get; set; }
    public List<FlagModel> Flags { get; set; } = [];
    public bool IsTrashed { get; set; }
    public MediaTypeReferenceResponseModel? MediaType { get; set; }
    public List<VariantItemResponseModel> Variants { get; set; } = [];
}

public sealed class DocumentAncestorsResponseModel
{
    public Guid Id { get; set; }
    public List<DocumentItemResponseModel> Ancestors { get; set; } = [];
}

public sealed class MediaAncestorsResponseModel
{
    public Guid Id { get; set; }
    public List<MediaItemResponseModel> Ancestors { get; set; } = [];
}

public sealed class DocumentTypeReferenceResponseModel
{
    public Guid Id { get; set; }
    public string Icon { get; set; } = string.Empty;
    public ReferenceByIdModel? Collection { get; set; }
}

public sealed class MediaTypeReferenceResponseModel
{
    public Guid Id { get; set; }
    public string Icon { get; set; } = string.Empty;
    public ReferenceByIdModel? Collection { get; set; }
}
