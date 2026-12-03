using ExpenseTracker.Dtos.Category;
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
public class CategoryController : ControllerBase
{
    private readonly ICategoryRepo _catRepo;
    private readonly UserManager<AppUser> _userManager;
    private readonly ILogger<CategoryController> _logger;

    public CategoryController(
        ICategoryRepo catRepo,
        ILogger<CategoryController> logger,
        UserManager<AppUser> userManager)
    {
        _catRepo = catRepo;
        _logger = logger;
        _userManager = userManager;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCategoryDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var cat = dto.CreateDto();
        cat.UserId = user.Id;

        var createdCat = await _catRepo.CreateAsync(cat);
        return CreatedAtAction(nameof(GetById), new { id = createdCat.Id }, createdCat.ToDto());
    }

    [HttpGet]
    public async Task<IActionResult> GetAllByUser()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var catsUser = await _catRepo.GetAllByUserIdAsync(user.Id);
        if (catsUser.Count == 0)
            return Ok(Array.Empty<CategoryDto>());

        return Ok(catsUser.Select(c => c.ToDto()));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var cat = await _catRepo.GetByIdForUserAsync(id, user.Id);
        if (cat == null)
            return NotFound();

        return Ok(cat.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, UpdateCategoryDto dto)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var existing = await _catRepo.GetByIdForUserAsync(id, user.Id);
        if (existing == null)
            return NotFound();

        var cat = await _catRepo.UpdateAsync(id, dto.UpdateDto());
        return Ok(cat!.ToDto());
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized();

        var catExist = await _catRepo.GetByIdForUserAsync(id, user.Id);
        if (catExist == null)
            return NotFound();

        if (await _catRepo.HasExpenses(id))
            return BadRequest("Cannot delete a category with existing expenses");

        await _catRepo.DeleteAsync(id);
        return NoContent();
    }
}