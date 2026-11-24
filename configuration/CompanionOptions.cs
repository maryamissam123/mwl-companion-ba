namespace MWL.Companion.Configuration;

/// <summary>
/// Root options for the companion app.
/// Each named entry is an Umbraco instance the app can connect to.
/// </summary>
public sealed class CompanionOptions
{
    public const string SectionName = "Companion";

    public Dictionary<string, UmbracoInstanceOptions> Instances { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}

public sealed class UmbracoInstanceOptions
{
    /// <summary>Base URL of the Umbraco site, e.g. https://localhost:44330 or https://mwl-pb.euwest01.umbraco.io.</summary>
    public string BaseUrl { get; set; } = string.Empty;

    /// <summary>OAuth2 client id of the API User created in the Umbraco backoffice (prefixed "umbraco-back-office-").</summary>
    public string ClientId { get; set; } = string.Empty;

    /// <summary>OAuth2 client secret of the API User. Never commit this; use user-secrets or env vars.</summary>
    public string ClientSecret { get; set; } = string.Empty;

    /// <summary>
    /// Development-only;
    /// must stay false for any non-local instance.
    /// </summary>
    public bool AllowInvalidCertificate { get; set; }
}
