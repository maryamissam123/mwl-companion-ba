namespace MWL.Companion.Client;

public sealed class ManagementApiClientFactory(IHttpClientFactory httpClientFactory)
{
    public ManagementApiClient Create(string instanceName)
        => new(httpClientFactory.CreateClient(instanceName));
}
