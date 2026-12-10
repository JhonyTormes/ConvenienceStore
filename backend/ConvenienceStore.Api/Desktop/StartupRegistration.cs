using Microsoft.Win32;

namespace ConvenienceStore.Api.Desktop;

public static class StartupRegistration
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string ValueName = "MPConveniencia";

    public static bool IsEnabled
    {
        get
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunKey);
            return key?.GetValue(ValueName) is string;
        }
    }

    public static void SetEnabled(bool enabled)
    {
        using var key = Registry.CurrentUser.CreateSubKey(RunKey);
        if (key is null)
            return;

        if (enabled)
        {
            var exe = Environment.ProcessPath ?? Application.ExecutablePath;
            key.SetValue(ValueName, $"\"{exe}\" --tray");
        }
        else
        {
            key.DeleteValue(ValueName, throwOnMissingValue: false);
        }
    }

    public static void EnsureConfigured()
    {
        try
        {
            if (File.Exists(AppPaths.StartupConfiguredFile))
                return;

            Directory.CreateDirectory(AppPaths.Root);
            SetEnabled(true);
            File.WriteAllText(AppPaths.StartupConfiguredFile, DateTime.UtcNow.ToString("O"));
        }
        catch
        {
            // Ignorado de propósito.
        }
    }

    public static void ClearConfiguredMarker()
    {
        try
        {
            File.Delete(AppPaths.StartupConfiguredFile);
        }
        catch
        {
            // Ignorado de propósito.
        }
    }
}
