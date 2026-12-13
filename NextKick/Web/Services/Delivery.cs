using System.Net.Mail;
using Microsoft.AspNetCore.Identity.UI.Services;
namespace Web.Services;

public class Delivery(IConfiguration settings, IWebHostEnvironment env) : IEmailSender
{
    public async Task SendEmailAsync(string email, string subject, string htmlMessage)
    {
        using var smtp = new SmtpClient();
        if (env.IsDevelopment() && settings["Mail:Host"] is null)
        {
            var dir = Path.Combine(Path.GetTempPath(), "nextkick-" + Environment.UserName, "mail");
            Directory.CreateDirectory(dir);
            if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(dir, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
            smtp.DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory;
            smtp.PickupDirectoryLocation = dir;
        }
        else
        {
            smtp.Host = settings["Mail:Host"] ?? throw new InvalidOperationException("Set Mail:Host");
            smtp.Port = settings.GetValue("Mail:Port", 587);
            smtp.EnableSsl = true;
            smtp.Credentials = new System.Net.NetworkCredential(settings["Mail:User"], settings["Mail:Password"]);
        }
        using var mail = new MailMessage(settings["Mail:From"] ?? "team@orlandovietsoccer.invalid", email, subject, htmlMessage) { IsBodyHtml = true };
        await smtp.SendMailAsync(mail);
    }
}
public class Rule(string message, int code = 400) : Exception(message) { public int Code => code; }
