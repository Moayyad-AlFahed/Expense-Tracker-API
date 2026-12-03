using ExpenseTracker.Dtos.Account;
using ExpenseTracker.Interfaces;
using ExpenseTracker.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseTracker.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AccountController : ControllerBase
{
    private readonly UserManager<AppUser> _userManager;
    private readonly ILogger<AccountController> _logger;
    private readonly SignInManager<AppUser> _signInManager;
    private readonly ITokenService _tokenService;

    public AccountController(
        UserManager<AppUser> userManager,
        ILogger<AccountController> logger,
        SignInManager<AppUser> signInManager,
        ITokenService tokenService)
    {
        _userManager = userManager;
        _logger = logger;
        _signInManager = signInManager;
        _tokenService = tokenService;
    }

    [HttpPost("Register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var appUser = new AppUser
        {
            UserName = dto.Username.Trim(),
            Email = dto.Email.Trim()
        };

        try
        {
            var user = await _userManager.CreateAsync(appUser, dto.Password);
            if (!user.Succeeded)
                return BadRequest(new { errors = user.Errors });

            var roleResult = await _userManager.AddToRoleAsync(appUser, "User");
            if (!roleResult.Succeeded)
                return BadRequest(new { errors = roleResult.Errors });

            return Ok(await IssueAuthResponseAsync(appUser));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred during registration");
            throw;
        }
    }

    [HttpPost("Login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        try
        {
            var userExist = await _userManager.Users
                .FirstOrDefaultAsync(u => u.UserName == dto.Username);

            if (userExist == null)
                return Unauthorized(new { message = "Invalid credentials", code = "invalid_credentials" });

            var res = await _signInManager.CheckPasswordSignInAsync(userExist, dto.Password, false);
            if (!res.Succeeded)
                return Unauthorized(new { message = "Invalid credentials", code = "invalid_credentials" });

            return Ok(await IssueAuthResponseAsync(userExist));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred during login");
            throw;
        }
    }

    [HttpPost("Refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var candidates = await _userManager.Users
            .Where(u => u.RefreshTokenHash != null && u.RefreshTokenExpiresUtc != null)
            .ToListAsync();

        var user = candidates.FirstOrDefault(u => _tokenService.ValidateRefreshToken(u, dto.RefreshToken));
        if (user == null)
            return Unauthorized("Invalid refresh token");

        var newRefresh = _tokenService.GenerateRefreshToken();
        await _tokenService.StoreRefreshTokenAsync(user, newRefresh);

        return Ok(new NewUserDto
        {
            Username = user.UserName!,
            Email = user.Email!,
            Token = await _tokenService.CreateAccessTokenAsync(user),
            RefreshToken = newRefresh,
            AccessTokenExpiresUtc = _tokenService.GetAccessTokenExpiryUtc()
        });
    }

    [Authorize]
    [HttpPost("Logout")]
    public async Task<IActionResult> Logout()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        await _tokenService.RevokeRefreshTokenAsync(user);
        return NoContent();
    }

    [Authorize]
    [HttpPut("UpdateProfile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateUserDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        if (!string.IsNullOrWhiteSpace(dto.Username))
            user.UserName = dto.Username.Trim();

        if (!string.IsNullOrWhiteSpace(dto.Email))
            user.Email = dto.Email.Trim();

        var updateRes = await _userManager.UpdateAsync(user);
        if (!updateRes.Succeeded)
            return BadRequest(new { errors = updateRes.Errors });

        if (!string.IsNullOrWhiteSpace(dto.NewPassword))
        {
            if (string.IsNullOrWhiteSpace(dto.CurrentPassword))
                return BadRequest("Current password is required to change password");

            var passwordRes = await _userManager
                .ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
            if (!passwordRes.Succeeded)
                return BadRequest(new { errors = passwordRes.Errors });
        }

        return Ok(await IssueAuthResponseAsync(user));
    }

    [Authorize]
    [HttpDelete]
    public async Task<IActionResult> DeleteProfile()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var deletedUser = await _userManager.DeleteAsync(user);
        if (!deletedUser.Succeeded)
            return BadRequest(new { errors = deletedUser.Errors });

        return NoContent();
    }

    private async Task<NewUserDto> IssueAuthResponseAsync(AppUser user)
    {
        var refreshToken = _tokenService.GenerateRefreshToken();
        await _tokenService.StoreRefreshTokenAsync(user, refreshToken);

        return new NewUserDto
        {
            Username = user.UserName!,
            Email = user.Email!,
            Token = await _tokenService.CreateAccessTokenAsync(user),
            RefreshToken = refreshToken,
            AccessTokenExpiresUtc = _tokenService.GetAccessTokenExpiryUtc()
        };
    }
}