using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Dtos.Account;

public class RefreshTokenDto
{
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}