using ExpenseTracker.Dtos.Category;
using ExpenseTracker.Dtos.Expence;
using ExpenseTracker.Helpers;
using ExpenseTracker.Interfaces;
using ExpenseTracker.Mappers;
using ExpenseTracker.Models;

namespace ExpenseTracker.Services;

public class ReportService : IReportService
{
    private readonly IExpenseRepo _expenseRepo;
    private readonly ILogger<ReportService> _logger;

    public ReportService(IExpenseRepo expenseRepo, ILogger<ReportService> logger)
    {
        _expenseRepo = expenseRepo;
        _logger = logger;
    }

    public async Task<MonthlyReport> GenerateMonthlyReport(string userId, int month, int year)
    {
        var expenses = await _expenseRepo.GetByMonth(userId, month, year);

        decimal totalExpenses = expenses.Sum(e => e.Amount);
        string monthName = new DateTime(year, month, 1).ToString("MMMM");

        var topCategories = expenses
            .Where(e => e.Category != null)
            .GroupBy(e => e.Category!)
            .Select(g => new CategoryDto
            {
                Id = g.Key.Id,
                Name = g.Key.Name,
                UserId = g.Key.UserId,
                TotalAmount = g.Sum(e => e.Amount)
            })
            .OrderByDescending(c => c.TotalAmount)
            .Take(3)
            .ToList();

        var daysInMonth = DateTime.DaysInMonth(year, month);
        decimal averagePerDay = daysInMonth > 0
            ? Math.Round(totalExpenses / daysInMonth, 2)
            : 0;

        return new MonthlyReport
        {
            MonthName = monthName,
            TotalExpenses = totalExpenses,
            TopCategories = topCategories,
            AveragePerDay = averagePerDay
        };
    }

    public async Task<SummaryReport> GenerateSummaryReport(string userId)
    {
        var (expenses, _) = await _expenseRepo.GetAllAsync(userId, new QueryObject());

        var totalLifeTimeSpent = expenses.Sum(e => e.Amount);
        var totalExpensesRecorded = expenses.Count;

        var topCategories = expenses
            .Where(e => e.Category != null)
            .GroupBy(e => e.Category!)
            .Select(g => new CategoryDto
            {
                Id = g.Key.Id,
                Name = g.Key.Name,
                UserId = g.Key.UserId,
                TotalAmount = g.Sum(e => e.Amount)
            })
            .OrderByDescending(c => c.TotalAmount)
            .Take(3)
            .ToList();

        ExpenseDto? highestSingleExpense = null;
        string? firstExpenseDate = null;
        string? mostRecentExpenseDate = null;

        if (expenses.Count > 0)
        {
            highestSingleExpense = expenses
                .OrderByDescending(e => e.Amount)
                .First()
                .ToDto();

            firstExpenseDate = expenses.Min(e => e.Date).ToString("dd MMM yyyy");
            mostRecentExpenseDate = expenses.Max(e => e.Date).ToString("dd MMM yyyy");
        }

        return new SummaryReport
        {
            TotalLifeTimeSpent = totalLifeTimeSpent,
            TotalExpensesRecorded = totalExpensesRecorded,
            TopSpendingCategories = topCategories,
            HighestSingleExpense = highestSingleExpense,
            FirstExpenseDate = firstExpenseDate,
            MostRecentExpenseDate = mostRecentExpenseDate
        };
    }
}