using InteractiveStories.Core.Services;
using Microsoft.AspNetCore.Mvc;

namespace InteractiveStories.WebApi.Controllers;

[ApiController]
[Route("api/stories")]
public class StoriesController : ControllerBase
{
    private readonly ReadingService service;

    public StoriesController(ReadingService service)
    {
        this.service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Catalog()
    {
        return Ok(await service.GetCatalogAsync());
    }

    [HttpGet("{storyId:int}/start")]
    public async Task<IActionResult> Start(int storyId)
    {
        var scene = await service.StartAsync(storyId);
        return scene == null ? NotFound() : Ok(scene);
    }

    [HttpGet("{storyId:int}/scenes/{sceneId:int}/choices/{choiceId:int}")]
    public async Task<IActionResult> Follow(int storyId, int sceneId, int choiceId)
    {
        var scene = await service.FollowAsync(storyId, sceneId, choiceId);
        return scene == null ? NotFound() : Ok(scene);
    }
}
