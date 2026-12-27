using Nematisport.Windows;
using Xunit;

namespace Nematisport.Windows.Tests;

public class ServerEndpointTests
{
    [Fact]
    public void NormalizesHttpsEndpoint()
    {
        Assert.Equal("https://shop.example.com/", ServerEndpoint.Normalize(" https://shop.example.com/ ")?.ToString());
    }

    [Fact]
    public void AllowsHttpOnlyForLoopbackDevelopment()
    {
        Assert.Equal("http://localhost:3000/", ServerEndpoint.Normalize("http://localhost:3000")?.ToString());
        Assert.Null(ServerEndpoint.Normalize("http://shop.example.com"));
    }

    [Theory]
    [InlineData("https://user:pass@example.com")]
    [InlineData("https://example.com/api")]
    [InlineData("https://example.com?x=1")]
    [InlineData("https://example.com#fragment")]
    public void RejectsCredentialsPathsQueriesAndFragments(string input)
    {
        Assert.Null(ServerEndpoint.Normalize(input));
    }
}
