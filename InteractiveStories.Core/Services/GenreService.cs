using InteractiveStories.Data.Entities;
using Microsoft.Data.SqlClient;
using InteractiveStories.Core.Models;
using InteractiveStories.Data;
using Microsoft.EntityFrameworkCore;

namespace InteractiveStories.Core.Services;

public class GenreService
{
    private readonly ApplicationDbContext context;

    public GenreService(ApplicationDbContext context)
    {
        this.context = context;
    }

    public async Task<List<GenreModel>> GetAllAsync(CancellationToken cancellationToken)
    {
        return await context.Genres
            .AsNoTracking()
            .OrderBy(genre => genre.Id)
            .Select(genre => new GenreModel { Id = genre.Id, Name = genre.Name })
            .ToListAsync(cancellationToken);
    }

    public async Task<GenreModel?> SaveAsync(int? id, string name, CancellationToken token)
    {
        name = name.Trim();
        if (name.Length == 0 || name.Length > 50)
            throw new ArgumentException("Името трябва да съдържа от 1 до 50 знака.");

        if (await context.Genres.AnyAsync(g => g.Name == name && g.Id != id, token))
            throw new GenreConflictException("Вече има жанр с това име.");

        Genre genre;
        if (id.HasValue)
        {
            var existing = await context.Genres.SingleOrDefaultAsync(g => g.Id == id.Value, token);
            if (existing == null) return null;
            genre = existing;
        }
        else
        {
            genre = new Genre();
            context.Genres.Add(genre);
        }

        genre.Name = name;
        try
        {
            await context.SaveChangesAsync(token);
        }
        catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 2601 or 2627 })
        {
            // Две едновременни заявки могат да преминат първата проверка.
            throw new GenreConflictException("Вече има жанр с това име.", e);
        }
        return new GenreModel { Id = genre.Id, Name = genre.Name };
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken token)
    {
        var genre = await context.Genres.SingleOrDefaultAsync(g => g.Id == id, token);
        if (genre == null) return false;

        const string message = "Жанрът се използва от история и не може да бъде изтрит.";
        if (await context.Stories.AnyAsync(s => s.GenreId == id, token))
            throw new GenreConflictException(message);

        context.Genres.Remove(genre);
        try
        {
            await context.SaveChangesAsync(token);
        }
        catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 547 })
        {
            throw new GenreConflictException(message, e);
        }
        return true;
    }
}

public class GenreConflictException : Exception
{
    public GenreConflictException(string message, Exception? inner = null) : base(message, inner) { }
}
