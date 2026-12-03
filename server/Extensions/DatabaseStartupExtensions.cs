using ExpenseTracker.Data;
using Microsoft.EntityFrameworkCore;

namespace ExpenseTracker.Extensions;

public static class DatabaseStartupExtensions
{
    public static async Task InitializeDatabaseAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var logger = scope.ServiceProvider
            .GetRequiredService<ILoggerFactory>()
            .CreateLogger("ExpenseTracker.Database");
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        try
        {
            logger.LogInformation("Applying database migrations…");
            await db.Database.MigrateAsync();
            logger.LogInformation("Database is ready.");
        }
        catch (Exception ex)
        {
            logger.LogCritical(
                ex,
                "Database initialization failed. Start SQL Server (SQLEXPRESS), confirm the connection string in appsettings.json, then run: dotnet ef database update");
        }
    }
}