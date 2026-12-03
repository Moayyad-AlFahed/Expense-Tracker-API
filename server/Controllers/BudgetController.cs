using ExpenseTracker.Dtos.Budget;
using ExpenseTracker.Interfaces;
using ExpenseTracker.Mappers;
using ExpenseTracker.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseTracker.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class BudgetController : ControllerBase
{
    private readonly IBudgetRepo _budgetRepo;
    private readonly ICategoryRepo _categoryRepo;
    private readonly UserManager<AppUser> _userManager;

    public BudgetController(
        IBudgetRepo budgetRepo,
        ICategoryRepo categoryRepo,
        UserManager<AppUser> userManager)
    {
        _budgetRepo = budgetRepo;
        _categoryRepo = categoryRepo;
        _userManager = userManager;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateBudgetDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        if (dto.CategoryId is int categoryId)
        {
            var category = await _categoryRepo.GetByIdForUserAsync(categoryId, user.Id);
            if (category == null)
                return BadRequest("Category not found");
        }

        try
        {
            var budget = dto.ToEntity(user.Id);
            var created = await _budgetRepo.CreateAsync(budget);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToDto());
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ex.Message);
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? month, [FromQuery] int? year)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var budgets = await _budgetRepo.GetAllForUserAsync(user.Id, month, year);
        return Ok(budgets.Select(b => b.ToDto()));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var budget = await _budgetRepo.GetByIdForUserAsync(id, user.Id);
        if (budget == null)
            return NotFound();

        return Ok(budget.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateBudgetDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var updated = await _budgetRepo.UpdateAsync(id, user.Id, dto.LimitAmount);
        if (updated == null)
            return NotFound();

        return Ok(updated.ToDto());
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var deleted = await _budgetRepo.DeleteAsync(id, user.Id);
        if (!deleted)
            return NotFound();

        return NoContent();
    }

    [HttpGet("Status")]
    public async Task<IActionResult> GetStatus([FromQuery] int month, [FromQuery] int year)
    {
        if (month is < 1 or > 12)
            return BadRequest("Month must be between 1 and 12");

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var status = await _budgetRepo.GetStatusAsync(user.Id, month, year);
        return Ok(status);
    }
}