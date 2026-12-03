namespace ExpenseTracker.Dtos.Health;

public class HealthReportDto
{
    public string Status { get; set; } = "healthy";
    public DateTime Timestamp { get; set; }
    public Dictionary<string, HealthCheckDto> Checks { get; set; } = [];
}

public class HealthCheckDto
{
    public string Status { get; set; } = "healthy";
    public string? Description { get; set; }
}