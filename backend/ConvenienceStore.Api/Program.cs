using System.Net;
using System.Net.Sockets;
using System.Windows.Forms;
using ConvenienceStore.Api.Data;
using ConvenienceStore.Api.Desktop;
using ConvenienceStore.Api.Services;
using Microsoft.EntityFrameworkCore;
using Velopack;

namespace ConvenienceStore.Api;

public static class Program
{
    private const string AppMutexName = "MPConveniencia";
    private const int Port = 5200;

    [STAThread]
    public static void Main(string[] args)
    {
        VelopackApp.Build()
            .SetAutoApplyOnStartup(false)
            .OnFirstRun(_ => StartupRegistration.EnsureConfigured())
            .OnBeforeUninstallFastCallback(_ =>
            {
                StartupRegistration.SetEnabled(false);
                StartupRegistration.ClearConfiguredMarker();
            })
            .Run();

        AppPaths.EnsureCreated();

        if (UpdateService.IsInstalled)
            StartupRegistration.EnsureConfigured();
#if DEBUG
        AppLog.Start(captureConsole: false);
#else
        AppLog.Start(captureConsole: true);
#endif
        AppLog.Write($"Iniciando MP Conveniência (versão {Application.ProductVersion}).");

        var startHidden = args.Contains("--tray", StringComparer.OrdinalIgnoreCase);

        using var mutex = new Mutex(initiallyOwned: true, AppMutexName, out var isFirstInstance);
        if (!isFirstInstance)
        {
            OpenWindow(startHidden);
            return;
        }

        try
        {
            if (UpdateService.ApplyPendingAtStartup(args))
                return;

            if (IsPortInUse(Port))
            {
                AppLog.Write($"Porta {Port} já está em uso. Abrindo a janela existente.");
                OpenWindow(startHidden);
                return;
            }

            var app = BuildApp(args);
            app.Start();
            AppLog.Write($"Servidor iniciado em {WindowLauncher.Url}.");

            _ = Task.Run(UpdateService.CheckInBackgroundAsync);

            OpenWindow(startHidden);

            Application.Run(new TrayContext(() => UpdateService.CheckInteractiveAsync(args)));

            app.StopAsync(TimeSpan.FromSeconds(10)).GetAwaiter().GetResult();
            AppLog.Write("Encerrado.");
        }
        catch (Exception ex)
        {
            AppLog.Write(ex.ToString());
            MessageBox.Show(
                "Não foi possível iniciar o sistema.\n\n" +
                $"Detalhes técnicos em:\n{AppPaths.LogFile}",
                "MP Conveniência",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
        }
        finally
        {
            AppLog.Stop();
        }
    }

    private static void OpenWindow(bool startHidden)
    {
        if (!startHidden)
            WindowLauncher.Open();
    }

    private static bool IsPortInUse(int port)
    {
        try
        {
            using var listener = new TcpListener(IPAddress.Loopback, port);
            listener.Start();
            listener.Stop();
            return false;
        }
        catch (SocketException)
        {
            return true;
        }
    }

    private static WebApplication BuildApp(string[] args)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            Args = args.Where(a => !a.Equals("--tray", StringComparison.OrdinalIgnoreCase)).ToArray(),
            ContentRootPath = AppContext.BaseDirectory
        });

        builder.WebHost.UseUrls($"http://127.0.0.1:{Port}");

        builder.Services.AddControllers();
        builder.Services.AddOpenApi();

        var developmentConnection = builder.Configuration.GetConnectionString("DefaultConnection");
        var connectionString = builder.Environment.IsDevelopment() && !string.IsNullOrWhiteSpace(developmentConnection)
            ? developmentConnection
            : $"Data Source={AppPaths.DatabaseFile}";

        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connectionString));

        builder.Services.AddHttpClient<SolanaPayBridgeClient>(client =>
        {
            var baseUrl = builder.Configuration["SolanaPayBridge:BaseUrl"] ?? "http://127.0.0.1:9000";
            client.BaseAddress = new Uri(baseUrl.EndsWith('/') ? baseUrl : baseUrl + "/");
            client.Timeout = TimeSpan.FromMinutes(6);
        });

        builder.Services.AddCors(options =>
        {
            options.AddPolicy("Frontend", policy =>
                policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
                    .AllowAnyHeader()
                    .AllowAnyMethod());
        });

        var app = builder.Build();

        if (app.Environment.IsDevelopment())
            app.MapOpenApi();

        app.UseCors("Frontend");
        app.UseDefaultFiles();
        app.UseStaticFiles();

        app.MapControllers();
        app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
        app.MapFallbackToFile("index.html");

        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Database.Migrate();
        }

        return app;
    }
}
