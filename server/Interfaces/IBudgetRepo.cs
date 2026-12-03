using ExpenseTracker.Dtos.Budget;
using ExpenseTracker.Models;

namespace ExpenseTracker.Interfaces;

public interface IBudgetRepo
{
    Task<Budget> CreateAsync(Budget budget);
    Task<Budget?> GetByIdForUserAsync(int id, string userId);
    Task<List<Budget>> GetAllForUserAsync(string userId, int? month, int? year);
    Task<Budget?> UpdateAsync(int id, string userId, decimal limitAmount);
    Task<bool> DeleteAsync(int id, string userId);
    Task<List<BudgetStatusDto>> GetStatusAsync(string userId, int month, int year);
}