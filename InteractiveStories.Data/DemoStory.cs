using InteractiveStories.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace InteractiveStories.Data;

public static class DemoStory
{
    public static async Task AddAsync(ApplicationDbContext db)
    {
        const string authorId = "demo-lighthouse-author";
        const string title = "Фарът на тихия залив";

        await using var transaction = await db.Database.BeginTransactionAsync();
        if (await db.Stories.AnyAsync(s => s.AuthorId == authorId && s.Title == title))
        {
            Console.WriteLine("Историята вече е добавена.");
            return;
        }

        var genre = await db.Genres.SingleOrDefaultAsync(g => g.Name == "Мистерия")
            ?? throw new InvalidOperationException("Липсва жанрът Мистерия. Провери таблицата Genres.");

        // Демонстрационен автор без парола и без възможност за вход с парола.
        var author = await db.Users.FindAsync(authorId)
            ?? new ApplicationUser { Id = authorId, DisplayName = "Мира Вълчева" };

        var story = new Story
        {
            Title = title, Author = author, Genre = genre,
            Description = "Изоставен фар светва за първи път от двайсет години. Някой те вика от морето."
        };
        var chapter = new Chapter { Story = story, OrderNumber = 1, Title = "Сигнал в мъглата" };
        var start = new Scene
        {
            Chapter = chapter, Title = "Три проблясъка",
            Content = "На кея си сам. Фарът примигва три пъти и радиото в джоба ти изпращява: „Виждаш ли ме?“ Ключът за кулата е още на старата си кука."
        };
        var tower = new Scene
        {
            Chapter = chapter, Title = "Над облаците",
            Content = "Изкачваш витата стълба. Върху стъклото на прожектора с тебешир е нарисувана стрелка към рифа. През мъглата се чува камбана."
        };
        var rescue = new Scene
        {
            Chapter = chapter, IsEnding = true, Title = "Път към дома",
            Content = "Лъчът очертава тесен проход между скалите. Малка лодка влиза в залива. От палубата момиче ти маха с фенерче — три кратки проблясъка."
        };
        var echo = new Scene
        {
            Chapter = chapter, IsEnding = true, Title = "Глас от утре",
            Content = "Натискаш бутона и казваш: „Виждам те.“ Гласът отсреща е твоят. Диктува ти координати и дата — утрешната. На сутринта намираш там дневника на изчезналия пазач."
        };

        db.Choices.AddRange(
            new Choice { FromScene = start, ToScene = tower, OrderNumber = 1, Text = "Качи се във фара" },
            new Choice { FromScene = start, ToScene = echo, OrderNumber = 2, Text = "Отговори по радиото" },
            new Choice { FromScene = tower, ToScene = rescue, OrderNumber = 1, Text = "Насочи прожектора към рифа" },
            new Choice { FromScene = tower, ToScene = echo, OrderNumber = 2, Text = "Повикай гласа по радиото" });
        // Първо записваме сцените, за да получат Id от SQL Server.
        await db.SaveChangesAsync();
        story.StartSceneId = start.Id;
        story.IsPublished = true;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        Console.WriteLine("Добавена е историята: " + title);
    }
}
