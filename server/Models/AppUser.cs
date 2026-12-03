using Microsoft.AspNetCore.Identity;

namespace ExpenseTracker.Models;

public class AppUser : IdentityUser
{
    public List<Category> Categories { get; set; } = [];
    public List<Expense> Expenses { get; set; } = [];
    public List<Budget> Budgets { get; set; } = [];
    public string? RefreshTokenHash { get; set; }
    public DateTime? RefreshTokenExpiresUtc { get; set; }
}