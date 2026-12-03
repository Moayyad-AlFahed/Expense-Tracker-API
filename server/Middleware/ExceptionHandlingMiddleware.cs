using System.Data.Common;
using System.Net;
using System.Text.Json;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace ExpenseTracker.Middleware;

public sealed class ExceptionHandlingMiddleware
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger,
        IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await WriteErrorAsync(context, ex);
        }
    }

    private async Task WriteErrorAsync(HttpContext context, Exception ex)
    {
        var (status, code, message) = MapException(ex);

        _logger.LogError(ex, "Unhandled exception for {Method} {Path} (code {Code})",
            context.Request.Method,
            context.Request.Path,
            code);

        if (context.Response.HasStarted)
        {
            throw ex;
        }

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)status;

        var body = new ApiErrorBody
        {
            Message = message,
            Code = code,
            Detail = _env.IsDevelopment() ? ex.Message : null,
        };

        await context.Response.WriteAsync(JsonSerializer.Serialize(body, JsonOptions));
    }

    private static (HttpStatusCode Status, string Code, string Message) MapException(Exception ex)
    {
        var root = ex;
        while (root.InnerException is not null)
            root = root.InnerException;

        if (root is SqlException sql)
        {
            return sql.Number switch
            {
                -2 or 258 => (
                    HttpStatusCode.ServiceUnavailable,
                    "database_timeout",
                    "The database did not respond in time. Verify SQL Server is running and reachable."),
                4060 => (
                    HttpStatusCode.ServiceUnavailable,
                    "database_unavailable",
                    "The application database is missing. Run migrations: dotnet ef database update."),
                18456 => (
                    HttpStatusCode.ServiceUnavailable,
                    "database_login_failed",
                    "The API could not authenticate to SQL Server. Check the connection string."),
                _ => (
                    HttpStatusCode.ServiceUnavailable,
                    "database_error",
                    "A database error occurred. Try again later."),
            };
        }

        if (ex is DbException)
        {
            return (
                HttpStatusCode.ServiceUnavailable,
                "database_error",
                "A database error occurred. Try again later.");
        }

        return (
            HttpStatusCode.InternalServerError,
            "server_error",
            "An unexpected error occurred.");
    }

    private sealed class ApiErrorBody
    {
        public required string Message { get; init; }
        public required string Code { get; init; }
        public string? Detail { get; init; }
    }
}

public static class ExceptionHandlingMiddlewareExtensions
{
    public static IApplicationBuilder UseApiExceptionHandling(this IApplicationBuilder app) =>
        app.UseMiddleware<ExceptionHandlingMiddleware>();
}