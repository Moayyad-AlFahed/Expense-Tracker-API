using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Dtos.Budget;

public class UpdateBudgetDto
{
    [Range(0.01, double.MaxValue)]
    public decimal LimitAmount { get; set; }
}