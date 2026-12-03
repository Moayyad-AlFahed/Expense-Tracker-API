namespace ExpenseTracker.Dtos.Budget;

public class BudgetStatusDto
{
    public int? BudgetId { get; set; }
    public int? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public int Month { get; set; }
    public int Year { get; set; }
    public decimal LimitAmount { get; set; }
    public decimal SpentAmount { get; set; }
    public decimal RemainingAmount { get; set; }
    public bool IsOverBudget { get; set; }
}