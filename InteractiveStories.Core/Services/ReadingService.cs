using InteractiveStories.Core.Models;
using InteractiveStories.Data;
using Microsoft.EntityFrameworkCore;

namespace InteractiveStories.Core.Services;

public class ReadingService
{
    private readonly ApplicationDbContext db;

    public ReadingService(ApplicationDbContext db)
    {
        this.db = db;
    }

    public Task<List<StorySummary>> GetCatalogAsync()
    {
        return db.Stories.Where(s => s.IsPublished && s.StartScene != null
                && s.StartScene.Chapter.StoryId == s.Id)
            .OrderBy(s => s.Title)
            .Select(s => new StorySummary(s.Id, s.Title, s.Description, s.Genre.Name))
            .ToListAsync();
    }

    public async Task<SceneModel?> StartAsync(int storyId)
    {
        int? startId = await db.Stories
            .Where(s => s.Id == storyId && s.IsPublished)
            .Select(s => s.StartSceneId).SingleOrDefaultAsync();

        if (startId == null) return null;
        return await LoadSceneAsync(storyId, startId.Value);
    }

    public async Task<SceneModel?> FollowAsync(int storyId, int sceneId, int choiceId)
    {
        // Читателят избира действие. Сървърът определя целевата сцена.
        int? targetId = await db.Choices
            .Where(c => c.Id == choiceId && c.FromSceneId == sceneId
                && !c.FromScene.IsEnding && c.FromScene.Chapter.StoryId == storyId
                && c.ToScene.Chapter.StoryId == storyId)
            .Select(c => (int?)c.ToSceneId).SingleOrDefaultAsync();

        if (targetId == null) return null;
        return await LoadSceneAsync(storyId, targetId.Value);
    }

    private async Task<SceneModel?> LoadSceneAsync(int storyId, int sceneId)
    {
        var scene = await db.Scenes.AsNoTracking().Include(s => s.Chapter)
            .SingleOrDefaultAsync(s => s.Id == sceneId && s.Chapter.StoryId == storyId
                && s.Chapter.Story.IsPublished);
        if (scene == null) return null;

        var choices = new List<ChoiceModel>();
        if (!scene.IsEnding)
        {
            choices = await db.Choices
                .Where(c => c.FromSceneId == sceneId && c.ToScene.Chapter.StoryId == storyId)
                .OrderBy(c => c.OrderNumber)
                .Select(c => new ChoiceModel(c.Id, c.Text)).ToListAsync();
        }
        return new SceneModel(scene.Id, scene.Chapter.Title, scene.Title,
            scene.Content, scene.IsEnding, choices);
    }
}
