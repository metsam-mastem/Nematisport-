using System.Net.Http;
using System.Text.Json;
using System.Windows;

namespace Nematisport.Windows;

public partial class MainWindow : Window
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(12) };

    public MainWindow()
    {
        InitializeComponent();
    }

    private async void CheckButton_Click(object sender, RoutedEventArgs e)
    {
        var endpoint = ServerEndpoint.Normalize(ServerUrl.Text);
        if (endpoint is null)
        {
            StatusText.Text = "آدرس نامعتبر است؛ HTTPS الزامی است.";
            return;
        }

        CheckButton.IsEnabled = false;
        StatusText.Text = "در حال بررسی اتصال...";
        try
        {
            using var response = await Http.GetAsync(new Uri(endpoint, "/api/health"));
            response.EnsureSuccessStatusCode();
            await using var stream = await response.Content.ReadAsStreamAsync();
            using var payload = await JsonDocument.ParseAsync(stream);
            if (payload.RootElement.GetProperty("status").GetString() != "ok")
                throw new InvalidOperationException("Server is not ready.");
            StatusText.Text = "اتصال برقرار است؛ سرویس آماده پاسخ‌گویی است.";
        }
        catch (Exception ex)
        {
            StatusText.Text = $"اتصال ناموفق: {ex.Message}";
        }
        finally
        {
            CheckButton.IsEnabled = true;
        }
    }
}
