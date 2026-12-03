using System.Globalization;
using ExpenseTracker.Data;
using ExpenseTracker.Helpers;
using ExpenseTracker.Interfaces;
using ExpenseTracker.Models;
using Microsoft.EntityFrameworkCore;

namespace ExpenseTracker.Repos;

public class ExpenseRepo : IExpenseRepo
{
    private readonly AppDbContext _context;

    public ExpenseRepo(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Expense?> CreateAsync(int categoryId, Expense expense, string userId)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.Id == categoryId && c.UserId == userId);
        if (category == null)
            return null;

        expense.CategoryId = category.Id;
        await _context.Expenses.AddAsync(expense);
        await _context.SaveChangesAsync();

        await _context.Entry(expense).Reference(e => e.Category).LoadAsync();
        return expense;
    }

    public async Task<Expense?> DeleteAsync(int id, string userId)
    {
        var isExist = await _context.Expenses
            .FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
        if (isExist == null)
            return null;

        _context.Expenses.Remove(isExist);
        await _context.SaveChangesAsync();
        return isExist;
    }

  public async Task<(List<Expense> Items, int TotalCount)> GetAllAsync(string userId, QueryObject? query)
    {
        var expenses = _context.Expenses
            .Where(e => e.UserId == userId)
            .Include(e => e.Category)
            .AsQueryable();

        if (query != null)
        {
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var rawSearch = query.Search.Trim();
                var filter = rawSearch.ToLower();
                var normalizedFilter = SearchHelper.NormalizeDigits(rawSearch).ToLower();
                var hasAmount = SearchHelper.TryParseAmountSearch(rawSearch, out var searchAmount);
                var hasDate = SearchHelper.TryParseDateSearch(rawSearch, out var searchDate);
                var dayStart = hasDate ? searchDate.Date : default;
                var dayEnd = hasDate ? dayStart.AddDays(1) : default;

                expenses = expenses.Where(e =>
                    (e.Category != null && e.Category.Name.ToLower().Contains(filter)) ||
                    (e.Category != null && e.Category.Name.ToLower().Contains(normalizedFilter)) ||
                    (e.Description != null && e.Description.ToLower().Contains(filter)) ||
                    (e.Description != null && e.Description.ToLower().Contains(normalizedFilter)) ||
                    (hasAmount && e.Amount == searchAmount) ||
                    (hasAmount && Math.Truncate(e.Amount) == searchAmount) ||
                    (hasDate && e.Date >= dayStart && e.Date < dayEnd));
            }

            if (!string.IsNullOrWhiteSpace(query.CategoryName))
            {
                var filter = query.CategoryName.ToLower();
                expenses = expenses.Where(e =>
                    e.Category != null &&
                    e.Category.Name.ToLower().Contains(filter));
            }

            if (query.FromDate.HasValue)
                expenses = expenses.Where(e => e.Date >= query.FromDate.Value);

            if (query.ToDate.HasValue)
            {
                var end = query.ToDate.Value.Date.AddDays(1);
                expenses = expenses.Where(e => e.Date < end);
            }

            if (query.MinAmount.HasValue)
                expenses = expenses.Where(e => e.Amount >= query.MinAmount.Value);

            if (query.MaxAmount.HasValue)
                expenses = expenses.Where(e => e.Amount <= query.MaxAmount.Value);

            if (query.MonthNumber >= 1 && query.MonthNumber <= 12)
                expenses = expenses.Where(e => e.Date.Month == query.MonthNumber);

            if (!string.IsNullOrWhiteSpace(query.SortBy))
            {
                switch (query.SortBy.ToLower())
                {
                    case "categoryname":
                        expenses = query.IsDecending
                            ? expenses.OrderByDescending(e => e.Category!.Name)
                            : expenses.OrderBy(e => e.Category!.Name);
                        break;
                    case "amount":
                        expenses = query.IsDecending
                            ? expenses.OrderByDescending(e => e.Amount)
                            : expenses.OrderBy(e => e.Amount);
                        break;
                    case "date":
                        expenses = query.IsDecending
                            ? expenses.OrderByDescending(e => e.Date)
                            : expenses.OrderBy(e => e.Date);
                        break;
                    default:
                        expenses = expenses.OrderByDescending(e => e.Id);
                        break;
                }
            }
            else
            {
                expenses = expenses.OrderByDescending(e => e.Date).ThenByDescending(e => e.Id);
            }
        }
        else
        {
            expenses = expenses.OrderByDescending(e => e.Date).ThenByDescending(e => e.Id);
        }

        var totalCount = await expenses.CountAsync();

        if (query is { PageNumber: > 0, PageSize: > 0 })
        {
            var skip = (query.PageNumber - 1) * query.PageSize;
            expenses = expenses.Skip(skip).Take(query.PageSize);
        }

        var items = await expenses.ToListAsync();
        return (items, totalCount);
    }

    public async Task<Expense?> UpdateAsync(int id, Expense expense, string userId)
    {
        var isExist = await _context.Expenses
            .Include(c => c.Category)
            .FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);

        if (isExist == null)
            return null;

        isExist.Amount = expense.Amount;
        isExist.Description = expense.Description;
        if (expense.Date != default)
            isExist.Date = expense.Date;

        if (isExist.CategoryId != expense.CategoryId)
        {
            var categoryOwned = await _context.Categories
                .AnyAsync(c => c.Id == expense.CategoryId && c.UserId == userId);
            if (!categoryOwned)
                throw new InvalidOperationException("Category not found");

            isExist.CategoryId = expense.CategoryId;
        }

        await _context.SaveChangesAsync();
        await _context.Entry(isExist).Reference(e => e.Category).LoadAsync();
        return isExist;
    }

    public async Task<Expense?> GetByIdForUserAsync(int id, string userId)
    {
        return await _context.Expenses
            .Where(e => e.Id == id && e.UserId == userId)
            .Include(c => c.Category)
            .FirstOrDefaultAsync();
    }

    public async Task<List<Expense>> GetByCategoryIdForUserAsync(int catId, string userId)
    {
        return await _context.Expenses
            .Where(c => c.CategoryId == catId && c.UserId == userId)
            .Include(c => c.Category)
            .OrderByDescending(e => e.Date)
            .ToListAsync();
    }

    public async Task<Expense?> ReturnMinAmount(string userId)
    {
        var minAmount = await _context.Expenses
            .Where(u => u.UserId == userId)
            .MinAsync(e => (decimal?)e.Amount);

        if (!minAmount.HasValue)
            return null;

        return await _context.Expenses
            .Where(e => e.UserId == userId && e.Amount == minAmount.Value)
            .Include(c => c.Category)
            .OrderBy(e => e.Id)
            .FirstOrDefaultAsync();
    }

    public async Task<Expense?> ReturnMaxAmount(string userId)
    {
        var maxAmount = await _context.Expenses
            .Where(u => u.UserId == userId)
            .MaxAsync(e => (decimal?)e.Amount);

        if (!maxAmount.HasValue)
            return null;

        return await _context.Expenses
            .Where(e => e.UserId == userId && e.Amount == maxAmount.Value)
            .Include(c => c.Category)
            .OrderBy(e => e.Id)
            .FirstOrDefaultAsync();
    }

    public async Task<List<Expense>> GetByMonth(string userId, int monthNumber, int year)
    {
        if (monthNumber is < 1 or > 12)
            return [];

        return await _context.Expenses
            .Where(e => e.UserId == userId &&
                        e.Date.Month == monthNumber && e.Date.Year == year)
            .Include(e => e.Category)
            .OrderByDescending(e => e.Date)
            .ToListAsync();
    }

    public async Task<List<Expense>> GetCurrentMonthExpenses(string userId)
    {
        var currentMonth = DateTime.UtcNow.Month;
        var currentYear = DateTime.UtcNow.Year;

        return await _context.Expenses
            .Where(e => e.UserId == userId &&
                        e.Date.Month == currentMonth && e.Date.Year == currentYear)
            .Include(e => e.Category)
            .OrderByDescending(e => e.Date)
            .ToListAsync();
    }
}