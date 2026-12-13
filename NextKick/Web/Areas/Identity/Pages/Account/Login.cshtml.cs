using Microsoft.AspNetCore.Mvc.RazorPages;
using System.ComponentModel.DataAnnotations;
namespace Web;

[AllowAnonymous]
public class LoginModel(SignInManager<Player> sign) : PageModel
{
    [BindProperty, Required, EmailAddress] public string Email { get; set; } = "";
    [BindProperty, Required] public string Password { get; set; } = "";
    [BindProperty] public bool Remember { get; set; }
    [BindProperty(SupportsGet = true)] public string? ReturnUrl { get; set; }
    public async Task<IActionResult> OnPostAsync()
    {
        if (!ModelState.IsValid) return Page();
        var result = await sign.PasswordSignInAsync(Email, Password, Remember, true);
        var next = Url.IsLocalUrl(ReturnUrl) ? ReturnUrl! : "/";
        if (result.Succeeded) return LocalRedirect(next);
        if (result.RequiresTwoFactor) return RedirectToPage("./LoginWith2fa", new { returnUrl = next, rememberMe = Remember });
        ModelState.AddModelError("", "Check your email address and password. After repeated attempts, wait before retrying.");
        return Page();
    }
}
