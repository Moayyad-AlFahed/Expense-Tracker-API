using ExpenseTracker.Helpers;
using ExpenseTracker.Models;

namespace ExpenseTracker.Interfaces;

public interface IExpenseRepo
{
    Task<(List<Expense> Items, int TotalCount)> GetAllAsync(string userId, QueryObject? query);
    Task<Expense?> CreateAsync(int categoryId, Expense expense, string userId);
    Task<Expense?> GetByIdForUserAsync(int id, string userId);
    Task<List<Expense>> GetByCategoryIdForUserAsync(int catId, string userId);
    Task<Expense?> UpdateAsync(int id, Expense expense, string userId);
    Task<Expense?> DeleteAsync(int id, string userId);
    Task<Expense?> ReturnMinAmount(string userId);
    Task<Expense?> ReturnMaxAmount(string userId);
    Task<List<Expense>> GetByMonth(string userId, int monthNumber, int year);
    Task<List<Expense>> GetCurrentMonthExpenses(string userId);
}