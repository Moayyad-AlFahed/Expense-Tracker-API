using ExpenseTracker.Models;

namespace ExpenseTracker.Interfaces;

public interface ITokenService
{
    Task<string> CreateAccessTokenAsync(AppUser user);
    string GenerateRefreshToken();
    string HashRefreshToken(string refreshToken);
    bool ValidateRefreshToken(AppUser user, string refreshToken);
    Task StoreRefreshTokenAsync(AppUser user, string refreshToken);
    Task RevokeRefreshTokenAsync(AppUser user);
    DateTime GetAccessTokenExpiryUtc();
}