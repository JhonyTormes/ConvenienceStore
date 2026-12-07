using System.Diagnostics;

namespace ConvenienceStore.Api.Desktop;

public static class WindowLauncher
{
    public const string Url = "http://127.0.0.1:5200";

    public static void Open()
    {
        var browser = FindBrowser();

        if (browser is null)
        {
            Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true });
            return;
        }

        var arguments =
            $"--app={Url} --start-maximized --no-first-run --no-default-browser-check " +
            $"--user-data-dir=\"{AppPaths.BrowserProfile}\"";

        Process.Start(new ProcessStartInfo(browser, arguments) { UseShellExecute = false });
    }

    private static string? FindBrowser()
    {
        var programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        var programFilesX86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

        var candidates = new[]
        {
            Path.Combine(programFilesX86, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(programFiles, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(localAppData, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(programFiles, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(programFilesX86, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(localAppData, @"Google\Chrome\Application\chrome.exe"),
        };

        return candidates.FirstOrDefault(File.Exists);
    }
}
