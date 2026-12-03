using ExpenseTracker.Interfaces;
using ExpenseTracker.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseTracker.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ReportController : ControllerBase
{
    private readonly IReportService _reportService;
    private readonly UserManager<AppUser> _userManager;

    public ReportController(IReportService reportService, UserManager<AppUser> userManager)
    {
        _reportService = reportService;
        _userManager = userManager;
    }

    [HttpGet("MonthlyReport")]
    public async Task<IActionResult> GetMonthlyReport(int month, int year)
    {
        if (month is < 1 or > 12)
            return BadRequest("Month must be between 1 and 12");

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var report = await _reportService.GenerateMonthlyReport(user.Id, month, year);
        return Ok(report);
    }

    [HttpGet("SummaryReport")]
    public async Task<IActionResult> GetSummaryReport()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var report = await _reportService.GenerateSummaryReport(user.Id);
        return Ok(report);
    }
}