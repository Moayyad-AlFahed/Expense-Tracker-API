using ExpenseTracker.Data;
using ExpenseTracker.Dtos.Health;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseTracker.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class HealthController : ControllerBase
{
    private readonly AppDbContext _db;

    public HealthController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<HealthReportDto>> Get(CancellationToken cancellationToken)
    {
        var report = new HealthReportDto
        {
            Status = "healthy",
            Timestamp = DateTime.UtcNow,
            Checks = new Dictionary<string, HealthCheckDto>
            {
                ["api"] = new() { Status = "healthy" },
            },
        };

        try
        {
            var ok = await _db.Database.CanConnectAsync(cancellationToken);
            report.Checks["database"] = new HealthCheckDto
            {
                Status = ok ? "healthy" : "unhealthy",
                Description = ok ? null : "database_cannot_connect",
            };
            if (!ok)
                report.Status = "unhealthy";
        }
        catch (Exception)
        {
            report.Status = "unhealthy";
            report.Checks["database"] = new HealthCheckDto
            {
                Status = "unhealthy",
                Description = "database_unreachable",
            };
        }

        if (report.Status == "unhealthy")
            return StatusCode(StatusCodes.Status503ServiceUnavailable, report);

        return Ok(report);
    }
}