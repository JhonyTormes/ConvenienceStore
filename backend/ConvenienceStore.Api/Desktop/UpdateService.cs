using System.Globalization;
using System.Windows.Forms;
using Velopack;
using Velopack.Exceptions;
using Velopack.Sources;

namespace ConvenienceStore.Api.Desktop;

public static class UpdateService
{
    private const string RepositoryUrl = "https://github.com/JhonyTormes/ConvenienceStore";
    private const string SourceOverrideVariable = "MPCONVENIENCIA_UPDATE_SOURCE";

    private static readonly TimeSpan MinimumInterval = TimeSpan.FromHours(20);

    public static bool IsInstalled
    {
        get
        {
            try
            {
                return CreateManager().IsInstalled;
            }
            catch
            {
                return false;
            }
        }
    }

    public static bool ApplyPendingAtStartup(string[] args)
    {
        try
        {
            var manager = CreateManager();
            if (!manager.IsInstalled)
                return false;

            var pending = manager.UpdatePendingRestart;
            if (pending is null)
                return false;

            AppLog.Write($"Aplicando atualização {pending.Version} e reiniciando o sistema.");
            manager.ApplyUpdatesAndRestart(pending, args);
            return true;
        }
        catch (NotInstalledException)
        {
            return false;
        }
        catch (Exception ex)
        {
            AppLog.Write("Falha ao aplicar atualização pendente: " + ex);
            return false;
        }
    }

    public static async Task CheckInBackgroundAsync()
    {
        try
        {
            if (WasCheckedRecently())
                return;

            var manager = CreateManager();
            if (!manager.IsInstalled)
                return;

            var update = await manager.CheckForUpdatesAsync();
            MarkChecked();

            if (update is null)
            {
                AppLog.Write("Verificação de atualizações: nenhuma novidade.");
                return;
            }

            AppLog.Write($"Atualização {update.TargetFullRelease.Version} encontrada. Baixando...");
            await manager.DownloadUpdatesAsync(update);
            AppLog.Write("Atualização baixada. Será aplicada na próxima vez que o sistema iniciar.");
        }
        catch (NotInstalledException)
        {
            // Executando fora de uma instalação do Velopack (por exemplo, bin/Debug).
        }
        catch (Exception ex)
        {
            AppLog.Write("Falha ao verificar atualizações: " + ex);
        }
    }

    public static async Task CheckInteractiveAsync(string[] args)
    {
        try
        {
            var manager = CreateManager();
            if (!manager.IsInstalled)
            {
                MessageBox.Show(
                    "As atualizações automáticas só funcionam na versão instalada do sistema.",
                    "MP Conveniência",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information);
                return;
            }

            var update = await manager.CheckForUpdatesAsync();
            MarkChecked();

            if (update is null)
            {
                var version = manager.CurrentVersion?.ToString() ?? Application.ProductVersion;
                MessageBox.Show(
                    $"Você já está usando a versão mais recente ({version}).",
                    "MP Conveniência",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information);
                return;
            }

            var answer = MessageBox.Show(
                $"Atualização {update.TargetFullRelease.Version} disponível.\n\n" +
                "Deseja baixar e reiniciar o sistema agora?",
                "MP Conveniência",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question);

            if (answer != DialogResult.Yes)
                return;

            await manager.DownloadUpdatesAsync(update);
            AppLog.Write(
                $"Atualização {update.TargetFullRelease.Version} baixada. Reiniciando para aplicar.");
            manager.ApplyUpdatesAndRestart(update.TargetFullRelease, args);
        }
        catch (NotInstalledException)
        {
            // Já tratado por IsInstalled.
        }
        catch (Exception ex)
        {
            AppLog.Write("Falha ao verificar atualizações (manual): " + ex);
            MessageBox.Show(
                "Não foi possível verificar as atualizações agora.\n\nTente novamente mais tarde.",
                "MP Conveniência",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning);
        }
    }

    private static UpdateManager CreateManager()
    {
        var sourceOverride = Environment.GetEnvironmentVariable(SourceOverrideVariable);

        if (!string.IsNullOrWhiteSpace(sourceOverride))
            return new UpdateManager(sourceOverride);

        return new UpdateManager(
            new GithubSource(RepositoryUrl, accessToken: null, prerelease: false));
    }

    private static bool WasCheckedRecently()
    {
        try
        {
            if (!File.Exists(AppPaths.LastUpdateCheckFile))
                return false;

            var text = File.ReadAllText(AppPaths.LastUpdateCheckFile).Trim();
            return DateTime.TryParse(
                       text,
                       CultureInfo.InvariantCulture,
                       DateTimeStyles.RoundtripKind,
                       out var checkedAt)
                   && DateTime.UtcNow - checkedAt.ToUniversalTime() < MinimumInterval;
        }
        catch
        {
            return false;
        }
    }

    private static void MarkChecked()
    {
        try
        {
            File.WriteAllText(
                AppPaths.LastUpdateCheckFile,
                DateTime.UtcNow.ToString("O", CultureInfo.InvariantCulture));
        }
        catch
        {
            // Ignorado de propósito.
        }
    }
}
