using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using ExpenseTracker.Interfaces;
using ExpenseTracker.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace ExpenseTracker.Services;

public class TokenService : ITokenService
{
    private readonly IConfiguration _config;
    private readonly SymmetricSecurityKey _key;
    private readonly UserManager<AppUser> _userManager;

    private const int AccessTokenMinutes = 45;
    private const int RefreshTokenDays = 7;

    public TokenService(IConfiguration config, UserManager<AppUser> userManager)
    {
        _config = config;
        _userManager = userManager;
        var key = _config["JWT:SigningKey"]
            ?? throw new InvalidOperationException("JWT:SigningKey is not configured.");
        _key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
    }

    public DateTime GetAccessTokenExpiryUtc() =>
        DateTime.UtcNow.AddMinutes(AccessTokenMinutes);

    public async Task<string> CreateAccessTokenAsync(AppUser user)
    {
        if (user.Email == null || user.UserName == null)
            throw new InvalidOperationException("User email and username are required for token issuance.");

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(ClaimTypes.NameIdentifier, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.GivenName, user.UserName)
        };

        var roles = await _userManager.GetRolesAsync(user);
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var creds = new SigningCredentials(_key, SecurityAlgorithms.HmacSha512Signature);

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = GetAccessTokenExpiryUtc(),
            SigningCredentials = creds,
            Issuer = _config["JWT:Issuer"],
            Audience = _config["JWT:Audience"]
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var token = tokenHandler.CreateToken(tokenDescriptor);
        return tokenHandler.WriteToken(token);
    }

    public string GenerateRefreshToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

    public string HashRefreshToken(string refreshToken)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken));
        return Convert.ToHexString(bytes);
    }

    public bool ValidateRefreshToken(AppUser user, string refreshToken)
    {
        if (string.IsNullOrEmpty(user.RefreshTokenHash) || user.RefreshTokenExpiresUtc == null)
            return false;
        if (user.RefreshTokenExpiresUtc < DateTime.UtcNow)
            return false;

        return user.RefreshTokenHash == HashRefreshToken(refreshToken);
    }

    public async Task StoreRefreshTokenAsync(AppUser user, string refreshToken)
    {
        user.RefreshTokenHash = HashRefreshToken(refreshToken);
        user.RefreshTokenExpiresUtc = DateTime.UtcNow.AddDays(RefreshTokenDays);
        await _userManager.UpdateAsync(user);
    }

    public async Task RevokeRefreshTokenAsync(AppUser user)
    {
        user.RefreshTokenHash = null;
        user.RefreshTokenExpiresUtc = null;
        await _userManager.UpdateAsync(user);
    }
}