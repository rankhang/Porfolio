using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.AspNetCore.WebUtilities;
using System.Text;
namespace Web;

[AllowAnonymous]
public class ConfirmationModel(UserManager<Player> users) : PageModel
{
    public bool Success { get; private set; }
    public string Next { get; private set; } = "/";
    public async Task OnGetAsync(string? userId, string? code, string? returnUrl)
    {
        if (userId == null || code == null || await users.FindByIdAsync(userId) is not { } player) return;
        if (Url.IsLocalUrl(returnUrl)) Next = returnUrl!;
        try { Success = (await users.ConfirmEmailAsync(player, Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(code)))).Succeeded; }
        catch (FormatException) { Success = false; }
    }
}
