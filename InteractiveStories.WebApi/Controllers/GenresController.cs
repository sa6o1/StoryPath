using System.Net;
using InteractiveStories.Core.Models;
using InteractiveStories.Core.Services;
using Microsoft.AspNetCore.Mvc;

namespace InteractiveStories.WebApi.Controllers;

[ApiController]
[Route("api/genres")]
public class GenresController : ControllerBase
{
    private readonly GenreService genreService;

    public GenresController(GenreService genreService)
    {
        this.genreService = genreService;
    }

    [HttpGet]
    public async Task<ActionResult<List<GenreModel>>> GetAll(CancellationToken cancellationToken)
    {
        return Ok(await genreService.GetAllAsync(cancellationToken));
    }

    // Временен режим за демонстрация до въвеждането на администраторска роля.
    private bool CanEdit()
    {
        var ip = HttpContext.Connection.RemoteIpAddress;
        var origin = Request.Headers["Origin"].ToString();
        return HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment()
            && ip != null && IPAddress.IsLoopback(ip)
            && (origin == "" || origin == "http://localhost:5500" || origin == "http://127.0.0.1:5500");
    }

    [HttpPost]
    public Task<IActionResult> Create(GenreInput input, CancellationToken token)
        => Save(null, input, token);

    [HttpPut("{id:int}")]
    public Task<IActionResult> Rename(int id, GenreInput input, CancellationToken token)
        => Save(id, input, token);

    private async Task<IActionResult> Save(int? id, GenreInput input, CancellationToken token)
    {
        if (!CanEdit()) return StatusCode(403);
        try
        {
            var result = await genreService.SaveAsync(id, input.Name ?? "", token);
            if (result == null) return NotFound("Жанрът вече не съществува.");
            return id.HasValue ? Ok(result) : StatusCode(201, result);
        }
        catch (ArgumentException e) { return BadRequest(e.Message); }
        catch (GenreConflictException e) { return Conflict(e.Message); }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken token)
    {
        if (!CanEdit()) return StatusCode(403);
        try
        {
            if (!await genreService.DeleteAsync(id, token))
                return NotFound("Жанрът вече не съществува.");
            return NoContent();
        }
        catch (GenreConflictException e) { return Conflict(e.Message); }
    }
}

public class GenreInput
{
    public string? Name { get; set; }
}
