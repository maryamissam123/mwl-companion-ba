using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Security;
using System.Text.Json;
using Microsoft.Extensions.Options;
using MWL.Companion.Configuration;

namespace MWL.Companion.Client;

/// <summary>
/// Delegating handler that authenticates outbound Management API calls with OAuth2
/// client-credentials tokens. Tokens are cached per instance and refreshed before
/// expiry (~299s server-side); a failed call is retried once after a forced refresh
/// </summary>
public sealed class ManagementApiTokenHandler : DelegatingHandler
{
    private static readonly ConcurrentDictionary<string, CachedToken> TokenCache = new();
    private static readonly SemaphoreSlim SyncRoot = new(1, 1);

    private readonly string _instanceName;
    private readonly IOptions<CompanionOptions> _options;
    private readonly ILogger<ManagementApiTokenHandler> _logger;

    public ManagementApiTokenHandler(
        string instanceName,
        IOptions<CompanionOptions> options,
        ILogger<ManagementApiTokenHandler> logger)
    {
        _instanceName = instanceName;
        _options = options;
        _logger = logger;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        CachedToken token = await GetAccessTokenAsync(cancellationToken);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token.AccessToken);

        HttpResponseMessage response = await base.SendAsync(request, cancellationToken);

        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            // Token rejected; drop the cache and retry once
            TokenCache.TryRemove(_instanceName, out _);
            response.Dispose();

            token = await GetAccessTokenAsync(cancellationToken);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token.AccessToken);

            //Only safe to retry body-less requests; request content may already be consumed
            if (request.Content is null)
            {
                response = await base.SendAsync(request, cancellationToken);
            }
        }

        return response;
    }

    private async Task<CachedToken> GetAccessTokenAsync(CancellationToken cancellationToken)
    {
        if (TokenCache.TryGetValue(_instanceName, out CachedToken cached) && !cached.IsExpiringSoon)
        {
            return cached;
        }

        await SyncRoot.WaitAsync(cancellationToken);
        try
        {
            if (TokenCache.TryGetValue(_instanceName, out cached) && !cached.IsExpiringSoon)
            {
                return cached;
            }

            UmbracoInstanceOptions instance = _options.Value.Instances[_instanceName];
            //init a httpClient for the access token per-instance
            using HttpClient client = new HttpClient(CreateHandler(instance));
            FormUrlEncodedContent form = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["client_id"] = instance.ClientId,
                ["client_secret"] = instance.ClientSecret,
                ["grant_type"] = "client_credentials",
            });

            Uri url = new Uri(new Uri(instance.BaseUrl), "/umbraco/management/api/v1/security/back-office/token");
            using HttpResponseMessage response = await client.PostAsync(url, form, cancellationToken);
            string body = await response.Content.ReadAsStringAsync(cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                throw new InvalidOperationException(
                    $"Token request for instance '{_instanceName}' failed ({(int)response.StatusCode}): {body}");
            }

            TokenResponse token = JsonSerializer.Deserialize<TokenResponse>(body)
                ?? throw new InvalidOperationException($"Empty token response for instance '{_instanceName}'.");

            if (string.IsNullOrEmpty(token.AccessToken))
            {
                throw new InvalidOperationException($"Token response for instance '{_instanceName}' is missing access_token: {body}");
            }

            CachedToken cachedToken = new CachedToken(token.AccessToken, DateTimeOffset.UtcNow.AddSeconds(Math.Max(token.ExpiresIn - 30, 30)));
            TokenCache[_instanceName] = cachedToken;
            _logger.LogDebug("Obtained token for instance '{InstanceName}', expires {Expiry:o}.", _instanceName, cachedToken.ExpiresUtc);
            return cachedToken;
        }
        finally
        {
            SyncRoot.Release();
        }
    }

    private static HttpMessageHandler CreateHandler(UmbracoInstanceOptions instance)
    {
        HttpClientHandler handler = new HttpClientHandler();
        if (instance.AllowInvalidCertificate)
        {
            handler.ServerCertificateCustomValidationCallback = (request, certificate, chain, errors) =>
                errors == SslPolicyErrors.None || (request?.RequestUri?.IsLoopback == true);
        }

        return handler;
    }

    private sealed record CachedToken(string AccessToken, DateTimeOffset ExpiresUtc)
    {
        public bool IsExpiringSoon => ExpiresUtc < DateTimeOffset.UtcNow.AddSeconds(30);
    }
}
