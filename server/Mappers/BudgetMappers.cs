using ExpenseTracker.Dtos.Budget;
using ExpenseTracker.Models;

namespace ExpenseTracker.Mappers;

public static class BudgetMappers
{
    public static BudgetDto ToDto(this Budget budget) =>
        new()
        {
            Id = budget.Id,
            CategoryId = budget.CategoryId,
            CategoryName = budget.Category?.Name,
            Month = budget.Month,
            Year = budget.Year,
            LimitAmount = budget.LimitAmount
        };

    public static Budget ToEntity(this CreateBudgetDto dto, string userId) =>
        new()
        {
            UserId = userId,
            CategoryId = dto.CategoryId,
            Month = dto.Month,
            Year = dto.Year,
            LimitAmount = dto.LimitAmount
        };
}