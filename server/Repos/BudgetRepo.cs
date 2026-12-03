using ExpenseTracker.Data;
using ExpenseTracker.Dtos.Budget;
using ExpenseTracker.Interfaces;
using ExpenseTracker.Models;
using Microsoft.EntityFrameworkCore;

namespace ExpenseTracker.Repos;

public class BudgetRepo : IBudgetRepo
{
    private readonly AppDbContext _context;

    public BudgetRepo(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Budget> CreateAsync(Budget budget)
    {
        var duplicate = await _context.Budgets.AnyAsync(b =>
            b.UserId == budget.UserId &&
            b.Month == budget.Month &&
            b.Year == budget.Year &&
            b.CategoryId == budget.CategoryId);

        if (duplicate)
            throw new InvalidOperationException("A budget for this period already exists.");

        await _context.Budgets.AddAsync(budget);
        await _context.SaveChangesAsync();
        await _context.Entry(budget).Reference(b => b.Category).LoadAsync();
        return budget;
    }

    public async Task<Budget?> GetByIdForUserAsync(int id, string userId)
    {
        return await _context.Budgets
            .Include(b => b.Category)
            .FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId);
    }

    public async Task<List<Budget>> GetAllForUserAsync(string userId, int? month, int? year)
    {
        var query = _context.Budgets
            .Include(b => b.Category)
            .Where(b => b.UserId == userId);

        if (month is >= 1 and <= 12)
            query = query.Where(b => b.Month == month);

        if (year is >= 2000)
            query = query.Where(b => b.Year == year);

        return await query.OrderBy(b => b.CategoryId).ToListAsync();
    }

    public async Task<Budget?> UpdateAsync(int id, string userId, decimal limitAmount)
    {
        var budget = await GetByIdForUserAsync(id, userId);
        if (budget == null)
            return null;

        budget.LimitAmount = limitAmount;
        await _context.SaveChangesAsync();
        return budget;
    }

    public async Task<bool> DeleteAsync(int id, string userId)
    {
        var budget = await GetByIdForUserAsync(id, userId);
        if (budget == null)
            return false;

        _context.Budgets.Remove(budget);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<BudgetStatusDto>> GetStatusAsync(string userId, int month, int year)
    {
        var budgets = await GetAllForUserAsync(userId, month, year);
        var expenses = await _context.Expenses
            .Where(e => e.UserId == userId && e.Date.Month == month && e.Date.Year == year)
            .Include(e => e.Category)
            .ToListAsync();

        var statuses = new List<BudgetStatusDto>();

        foreach (var budget in budgets)
        {
            var spent = budget.CategoryId == null
                ? expenses.Sum(e => e.Amount)
                : expenses.Where(e => e.CategoryId == budget.CategoryId).Sum(e => e.Amount);

            statuses.Add(new BudgetStatusDto
            {
                BudgetId = budget.Id,
                CategoryId = budget.CategoryId,
                CategoryName = budget.Category?.Name ?? "Overall",
                Month = budget.Month,
                Year = budget.Year,
                LimitAmount = budget.LimitAmount,
                SpentAmount = spent,
                RemainingAmount = budget.LimitAmount - spent,
                IsOverBudget = spent > budget.LimitAmount
            });
        }

        return statuses;
    }
}