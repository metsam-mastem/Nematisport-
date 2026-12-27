namespace Nematisport.Windows;

public static class ServerEndpoint
{
    public static Uri? Normalize(string input)
    {
        var value = input.Trim().TrimEnd('/');
        if (value.Length == 0 || value.Any(char.IsWhiteSpace)) return null;
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri)) return null;
        var local = uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
            || uri.Host == "127.0.0.1"
            || uri.Host == "::1";
        if (uri.Scheme != Uri.UriSchemeHttps && !(uri.Scheme == Uri.UriSchemeHttp && local)) return null;
        if (!string.IsNullOrEmpty(uri.UserInfo) || !string.IsNullOrEmpty(uri.Query)
            || !string.IsNullOrEmpty(uri.Fragment) || (uri.AbsolutePath != "/" && uri.AbsolutePath != "")) return null;
        return new Uri(uri.GetLeftPart(UriPartial.Authority));
    }
}
