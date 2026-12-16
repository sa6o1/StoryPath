using System.ComponentModel.DataAnnotations;
using InteractiveStories.Data.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace InteractiveStories.WebApi.Controllers;

[ApiController]
[Route("api/account")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class AccountController : ControllerBase
{
    private readonly UserManager<ApplicationUser> users;
    private readonly SignInManager<ApplicationUser> signIn;

    public AccountController(UserManager<ApplicationUser> users, SignInManager<ApplicationUser> signIn)
    {
        this.users = users;
        this.signIn = signIn;
    }

    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var user = await users.GetUserAsync(User);
        // Постоянен ключ за локалните любими, без имейл в localStorage.
        string? readerKey = user == null ? null : Convert.ToHexString(
            System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(user.Id)));
        return Ok(new { displayName = user?.DisplayName, readerKey });
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterInput input)
    {
        var email = input.Email.Trim();
        var user = new ApplicationUser
        {
            UserName = email, Email = email, DisplayName = input.DisplayName.Trim()
        };
        var result = await users.CreateAsync(user, input.Password);
        if (!result.Succeeded)
        {
            if (result.Errors.Any(e => e.Code.StartsWith("Password")))
                return BadRequest("Използвай поне 8 знака, малка и главна латинска буква, цифра и символ.");
            return BadRequest("Провери имейла си. Ако вече имаш профил, избери „Вход“.");
        }
        await signIn.SignInAsync(user, isPersistent: false);
        return Ok(new { user.DisplayName });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginInput input)
    {
        var result = await signIn.PasswordSignInAsync(input.Email.Trim(), input.Password,
            isPersistent: false, lockoutOnFailure: true);
        if (!result.Succeeded)
            return Unauthorized("Невалидни данни или временно заключен профил. Опитай отново след 5 минути.");
        return NoContent();
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }
}

public class LoginInput
{
    [Required, EmailAddress, MaxLength(256)]
    public string Email { get; set; } = "";
    [Required, MaxLength(128)]
    public string Password { get; set; } = "";
}

public class RegisterInput : LoginInput
{
    [Required, MaxLength(100)]
    public string DisplayName { get; set; } = "";
}
