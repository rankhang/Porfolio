using Microsoft.AspNetCore.Mvc.RazorPages;
using System.ComponentModel.DataAnnotations;
namespace Web;

[AllowAnonymous]
public class JoinModel(UserManager<Player> users, SignInManager<Player> sign, League league) : PageModel
{
    [BindProperty, Required, StringLength(50)] public string Display { get; set; } = "";
    [BindProperty, Required, EmailAddress, StringLength(250)] public string Email { get; set; } = "";
    [BindProperty, Required, StringLength(200, MinimumLength = 6)] public string Password { get; set; } = "";
    [BindProperty(SupportsGet = true)] public string? ReturnUrl { get; set; }
    public async Task<IActionResult> OnPostAsync()
    {
        if (!ModelState.IsValid) return Page();
        var names = Display.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
        var player = new Player { First = names[0], Last = names.ElementAtOrDefault(1) ?? "",
            Display = Display.Trim(), Email = Email.Trim(), UserName = Email.Trim() };
        var result = await users.CreateAsync(player, Password);
        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError("", error.Description);
            return Page();
        }
        await league.Enroll(player.Id);
        await sign.SignInAsync(player, isPersistent: false);
        return LocalRedirect("/");
    }
}
