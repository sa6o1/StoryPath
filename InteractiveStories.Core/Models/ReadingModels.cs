namespace InteractiveStories.Core.Models;

public record StorySummary(int Id, string Title, string Description, string Genre);
public record ChoiceModel(int Id, string Text);
public record SceneModel(int Id, string Chapter, string Title, string Content,
    bool IsEnding, List<ChoiceModel> Choices);
