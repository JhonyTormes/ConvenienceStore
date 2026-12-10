using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

namespace ConvenienceStore.Api.Desktop;

public sealed class TrayContext : ApplicationContext
{
    private readonly NotifyIcon _trayIcon;
    private readonly Func<Task> _checkForUpdates;
    private bool _checkingForUpdates;

    public TrayContext(Func<Task> checkForUpdates)
    {
        _checkForUpdates = checkForUpdates;

        var menu = new ContextMenuStrip();

        var open = new ToolStripMenuItem("Abrir sistema", null, (_, _) => WindowLauncher.Open());
        open.Font = new Font(open.Font, FontStyle.Bold);
        menu.Items.Add(open);

        menu.Items.Add(new ToolStripMenuItem("Abrir pasta de dados", null, (_, _) => OpenDataFolder()));
        menu.Items.Add(new ToolStripSeparator());

        var startup = new ToolStripMenuItem("Iniciar com o Windows")
        {
            CheckOnClick = true,
            Checked = StartupRegistration.IsEnabled
        };
        startup.CheckedChanged += (_, _) => StartupRegistration.SetEnabled(startup.Checked);
        menu.Items.Add(startup);

        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(new ToolStripMenuItem("Verificar atualizações", null, CheckForUpdates));
        menu.Items.Add(new ToolStripMenuItem($"Versão {Application.ProductVersion}") { Enabled = false });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(new ToolStripMenuItem("Sair", null, (_, _) => ExitApp()));

        _trayIcon = new NotifyIcon
        {
            Icon = LoadIcon(),
            Text = "MP Conveniência",
            Visible = true,
            ContextMenuStrip = menu
        };

        _trayIcon.DoubleClick += (_, _) => WindowLauncher.Open();
    }

    private async void CheckForUpdates(object? sender, EventArgs e)
    {
        if (_checkingForUpdates)
            return;

        _checkingForUpdates = true;
        try
        {
            await _checkForUpdates();
        }
        catch (Exception ex)
        {
            AppLog.Write("Falha ao verificar atualizações: " + ex);
        }
        finally
        {
            _checkingForUpdates = false;
        }
    }

    private static Icon LoadIcon()
    {
        try
        {
            var exe = Environment.ProcessPath;
            if (!string.IsNullOrEmpty(exe))
            {
                var icon = Icon.ExtractAssociatedIcon(exe);
                if (icon is not null)
                    return icon;
            }
        }
        catch
        {
            // Usa o ícone padrão abaixo.
        }

        return SystemIcons.Application;
    }

    private static void OpenDataFolder()
    {
        Directory.CreateDirectory(AppPaths.Root);
        Process.Start(new ProcessStartInfo("explorer.exe", $"\"{AppPaths.Root}\"")
        {
            UseShellExecute = true
        });
    }

    private void ExitApp()
    {
        _trayIcon.Visible = false;
        Application.Exit();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _trayIcon.Visible = false;
            _trayIcon.Dispose();
        }

        base.Dispose(disposing);
    }
}
