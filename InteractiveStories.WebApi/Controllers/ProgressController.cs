using System.Security.Claims;
using InteractiveStories.Core.Models;
using InteractiveStories.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace InteractiveStories.WebApi.Controllers;

[Authorize]
[ApiController]
[Route("api/progress")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class ProgressController : ControllerBase
{
    private readonly ReadingService service;
    // Идентификаторът идва от подписаната сесия, а не от формата.
    private string ReaderId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    public ProgressController(ReadingService service)
    {
        this.service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Saved()
    {
        return Ok(await service.SavedStoriesAsync(ReaderId));
    }

    [HttpGet("completed")]
    public async Task<IActionResult> Completed() => Ok(await service.CompletedStoriesAsync(ReaderId));

    [HttpGet("{storyId:int}")]
    public async Task<IActionResult> Continue(int storyId)
    {
        var scene = await service.ResumeAsync(ReaderId, storyId);
        return scene == null ? NotFound() : Ok(scene);
    }

    [HttpPost("{storyId:int}/start")]
    public Task<IActionResult> Restart(int storyId)
        => Change(() => service.RestartAsync(ReaderId, storyId));

    [HttpPost("{storyId:int}/scenes/{sceneId:int}/choices/{choiceId:int}")]
    public Task<IActionResult> Choose(int storyId, int sceneId, int choiceId)
        => Change(() => service.ChooseAsync(ReaderId, storyId, sceneId, choiceId));

    private async Task<IActionResult> Change(Func<Task<SceneModel?>> operation)
    {
        try
        {
            var scene = await operation();
            return scene == null ? NotFound() : Ok(scene);
        }
        catch (DbUpdateConcurrencyException) { return Conflict(); }
        catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 2601 or 2627 })
        {
            return Conflict();
        }
    }
}
