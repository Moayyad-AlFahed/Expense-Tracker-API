using ExpenseTracker.Dtos.Expence;
using ExpenseTracker.Models;

namespace ExpenseTracker.Mappers;

public static class ExpenseMappers
{
    public static ExpenseDto ToDto(this Expense expense)
    {
        return new()
        {
            Id = expense.Id,
            Amount = expense.Amount,
            Description = expense.Description,
            Date = expense.Date,
            Username = expense.User?.UserName,
            UserId = expense.UserId,
            CategoryName = expense.Category?.Name,
            CategoryId = expense.CategoryId
        };
    }

    public static Expense CreateDto(this CreateExpenseDto dto)
    {
        return new()
        {
            Amount = dto.Amount,
            Description = dto.Description,
            Date = dto.Date ?? DateTime.UtcNow
        };
    }

    public static Expense UpdateDto(this UpdateExpenseDto dto)
    {
        return new()
        {
            Amount = dto.Amount,
            Description = dto.Description,
            CategoryId = dto.CategoryId,
            Date = dto.Date ?? default
        };
    }
}