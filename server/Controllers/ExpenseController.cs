using ExpenseTracker.Dtos.Common;
using ExpenseTracker.Dtos.Expence;
using ExpenseTracker.Helpers;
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
public class ExpenseController : ControllerBase
{
    private readonly UserManager<AppUser> _userManager;
    private readonly IExpenseRepo _repo;

    public ExpenseController(UserManager<AppUser> userManager, IExpenseRepo repo)
    {
        _userManager = userManager;
        _repo = repo;
    }

    [HttpPost("{categoryId:int}")]
    public async Task<IActionResult> Create(int categoryId, [FromBody] CreateExpenseDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var expense = dto.CreateDto();
        expense.UserId = user.Id;

        var created = await _repo.CreateAsync(categoryId, expense, user.Id);
        if (created == null)
            return NotFound();

        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToDto());
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] QueryObject query)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        if (query.MonthNumber is < 0 or > 12)
            return BadRequest("Month number must be between 0 and 12");

        var (items, totalCount) = await _repo.GetAllAsync(user.Id, query);

        var result = new PagedResult<ExpenseDto>
        {
            Items = items.Select(e => e.ToDto()).ToList(),
            PageNumber = query.PageNumber > 0 ? query.PageNumber : 1,
            PageSize = query.PageSize > 0 ? query.PageSize : totalCount,
            TotalCount = totalCount
        };

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var expense = await _repo.GetByIdForUserAsync(id, user.Id);
        if (expense == null)
            return NotFound();

        return Ok(expense.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateExpenseDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        try
        {
            var expense = await _repo.UpdateAsync(id, dto.UpdateDto(), user.Id);
            if (expense == null)
                return NotFound();

            return Ok(expense.ToDto());
        }
        catch (InvalidOperationException)
        {
            return BadRequest("Category not found");
        }
    }

    [HttpGet("[action]/{categoryId:int}")]
    public async Task<IActionResult> GetByCategoryId([FromRoute] int categoryId)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var expenses = await _repo.GetByCategoryIdForUserAsync(categoryId, user.Id);
        return Ok(expenses.Select(e => e.ToDto()));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var expenseToDelete = await _repo.DeleteAsync(id, user.Id);
        if (expenseToDelete == null)
            return NotFound();

        return NoContent();
    }

    [HttpGet("[action]")]
    public async Task<IActionResult> GetMinimumAmount()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var minExpense = await _repo.ReturnMinAmount(user.Id);
        if (minExpense == null)
            return NotFound();

        return Ok(minExpense.ToDto());
    }

    [HttpGet("[action]")]
    public async Task<IActionResult> GetMaximumAmount()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var maxExpense = await _repo.ReturnMaxAmount(user.Id);
        if (maxExpense == null)
            return NotFound();

        return Ok(maxExpense.ToDto());
    }

    [HttpGet("[action]/{monthNumber:int}/{year:int}")]
    public async Task<IActionResult> GetByMonth([FromRoute] int monthNumber, [FromRoute] int year)
    {
        if (monthNumber is < 1 or > 12)
            return BadRequest("Month number must be between 1 and 12");

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var expenses = await _repo.GetByMonth(user.Id, monthNumber, year);
        return Ok(expenses.Select(e => e.ToDto()));
    }

    [HttpGet("[action]")]
    public async Task<IActionResult> GetCurrentMonthExpenses()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var expenses = await _repo.GetCurrentMonthExpenses(user.Id);
        return Ok(expenses.Select(e => e.ToDto()));
    }
}