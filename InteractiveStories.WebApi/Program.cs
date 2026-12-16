using InteractiveStories.Data.Entities;
using Microsoft.AspNetCore.Identity;
using InteractiveStories.Core.Services;
using InteractiveStories.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Set ConnectionStrings:DefaultConnection using User Secrets.");
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.User.RequireUniqueEmail = true;
    options.Password.RequiredLength = 8;
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
}).AddEntityFrameworkStores<ApplicationDbContext>();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "InteractiveStories.Session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.Events.OnRedirectToLogin = ctx =>
    {
        ctx.Response.StatusCode = 401;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = ctx =>
    {
        ctx.Response.StatusCode = 403;
        return Task.CompletedTask;
    };
});

builder.Services.AddScoped<GenreService>();
builder.Services.AddScoped<ReadingService>();

// Разрешава заявки от отделния локален клиент.
builder.Services.AddCors(options =>
{
    options.AddPolicy("LocalClient", policy => policy
        .WithOrigins("http://localhost:5500", "http://127.0.0.1:5500")
        .WithMethods("GET", "POST", "PUT", "DELETE")
        .AllowCredentials()
        .AllowAnyHeader());
});

var app = builder.Build();
if (app.Environment.IsDevelopment())
{
    if (args.Contains("--seed-demo"))
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await DemoStory.AddAsync(db);
        return;
    }

    app.MapOpenApi();
    app.UseCors("LocalClient");
}
else
{
    app.UseHttpsRedirection();
}
// Браузърът допуска този специален заглавен ред само след CORS проверка.
app.Use(async (http, next) =>
{
    var request = http.Request;
    if (HttpMethods.IsPost(request.Method)
        && (request.Path.StartsWithSegments("/api/account") || request.Path.StartsWithSegments("/api/progress"))
        && request.Headers["X-Story-Client"] != "1")
    {
        http.Response.StatusCode = 403;
        return;
    }
    await next();
});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
