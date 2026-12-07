namespace ConvenienceStore.Api.Desktop;

public static class AppLog
{
    private const long MaxSize = 5 * 1024 * 1024;

    private static readonly object Sync = new();
    private static FileStream? _stream;
    private static StreamWriter? _writer;

    public static void Start(bool captureConsole)
    {
        try
        {
            var file = new FileInfo(AppPaths.LogFile);
            if (file.Exists && file.Length > MaxSize)
            {
                var previous = Path.Combine(AppPaths.Root, "app.old.log");
                File.Delete(previous);
                File.Move(AppPaths.LogFile, previous);
            }

            _stream = new FileStream(
                AppPaths.LogFile,
                FileMode.Append,
                FileAccess.Write,
                FileShare.ReadWrite,
                bufferSize: 1);
            _writer = new StreamWriter(_stream) { AutoFlush = true };

            if (captureConsole)
            {
                Console.SetOut(_writer);
                Console.SetError(_writer);
            }
        }
        catch
        {
            // Sem log em arquivo o sistema continua funcionando.
        }
    }

    public static void Write(string message)
    {
        try
        {
            lock (Sync)
            {
                _writer?.WriteLine($"[{DateTime.Now:yyyy-MM-dd HH:mm:ss}] {message}");
            }
        }
        catch
        {
            // Ignorado de propósito.
        }
    }

    public static void Stop()
    {
        try
        {
            lock (Sync)
            {
                _writer?.Flush();
                _writer?.Dispose();
            }
        }
        catch
        {
            // Ignorado de propósito.
        }
    }
}
