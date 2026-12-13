using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.AspNetCore.WebUtilities;
using System.ComponentModel.DataAnnotations;
using System.Text;
using System.Text.Encodings.Web;
namespace Web;

[AllowAnonymous]
public class RecoveryModel(UserManager<Player> users, IEmailSender mail) : PageModel
{
    [BindProperty, Required, EmailAddress, StringLength(250)] public string Email { get; set; } = "";
    public async Task<IActionResult> OnPostAsync()
    {
        if (!ModelState.IsValid) return Page();
        var player = await users.FindByEmailAsync(Email.Trim());
        if (player?.Email != null && await users.HasPasswordAsync(player))
        {
            var token = await users.GeneratePasswordResetTokenAsync(player);
            var code = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
            var link = Url.Page("/Account/ResetPassword", null, new { area = "Identity", code }, Request.Scheme)!;
            await mail.SendEmailAsync(player.Email, "Reset your Orlando Viet Soccer password",
                $"<a href=\"{HtmlEncoder.Default.Encode(link)}\">Reset password</a>");
        }
        return RedirectToPage("./ForgotPasswordConfirmation");
    }
}
