namespace ConvenienceStore.Api.Desktop;

public static class AppPaths
{
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "MPConveniencia");

    public static string DataDirectory { get; } = Path.Combine(Root, "data");

    public static string DatabaseFile { get; } = Path.Combine(DataDirectory, "conveniencestore.db");

    public static string LogFile { get; } = Path.Combine(Root, "app.log");

    public static string LastUpdateCheckFile { get; } = Path.Combine(Root, "last-update-check.txt");

    public static string StartupConfiguredFile { get; } = Path.Combine(Root, "startup-configured.txt");

    public static string BrowserProfile { get; } = Path.Combine(Root, "browser");

    public static void EnsureCreated()
    {
        Directory.CreateDirectory(Root);
        Directory.CreateDirectory(DataDirectory);
    }
}
