using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Dtos.Budget;

public class CreateBudgetDto
{
    public int? CategoryId { get; set; }

    [Range(1, 12)]
    public int Month { get; set; }

    [Range(2000, 2100)]
    public int Year { get; set; }

    [Range(0.01, double.MaxValue)]
    public decimal LimitAmount { get; set; }
}