global using Web.Data;
global using Web.Services;
global using Web.Models;
global using Microsoft.EntityFrameworkCore;
global using Microsoft.AspNetCore.Identity;
global using Microsoft.AspNetCore.Mvc;
global using Microsoft.AspNetCore.Authorization;
global using System.Security.Claims;
using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.AspNetCore.RateLimiting;
using Serilog;
using System.Threading.RateLimiting;

var b = WebApplication.CreateBuilder(args);
var dev = b.Environment.IsDevelopment();
b.Services.AddSerilog(c => c.MinimumLevel.Information().MinimumLevel.Override("Microsoft", Serilog.Events.LogEventLevel.Warning).WriteTo.Console());
b.Services.AddDbContext<KickDb>(o => o.UseSqlServer(b.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("Configure ConnectionStrings:Default.")));
b.Services.AddDefaultIdentity<Player>(o =>
{
    o.SignIn.RequireConfirmedAccount = false;
    o.User.RequireUniqueEmail = true;
    o.Password.RequiredLength = 6;
    o.Password.RequireDigit = o.Password.RequireLowercase = o.Password.RequireUppercase = o.Password.RequireNonAlphanumeric = false;
    o.Lockout.MaxFailedAccessAttempts = 5;
}).AddRoles<IdentityRole>().AddEntityFrameworkStores<KickDb>();
b.Services.ConfigureApplicationCookie(o =>
{
    o.Cookie.HttpOnly = true;
    o.Cookie.SecurePolicy = dev ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.ExpireTimeSpan = TimeSpan.FromDays(30);
});
b.Services.AddTransient<IEmailSender, Delivery>();
b.Services.AddControllersWithViews(o => o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
b.Services.AddRazorPages();
b.Services.AddScoped<League>();
b.Services.AddSingleton<Community>();
b.Services.AddMemoryCache();
b.Services.AddHttpClient<Forecast>(client => { client.Timeout = TimeSpan.FromSeconds(6); client.DefaultRequestHeaders.UserAgent.ParseAdd("OrlandoVietSoccer/1.0"); });
b.Services.AddHostedService<CalendarWorker>();
b.Services.AddScoped<Administration>();
b.Services.Configure<SecurityStampValidatorOptions>(o => o.ValidationInterval = TimeSpan.FromMinutes(1));
b.Services.AddSingleton(TimeProvider.System);
b.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(c =>
        HttpMethods.IsPost(c.Request.Method) ? RateLimitPartition.GetFixedWindowLimiter(
            c.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? c.Connection.RemoteIpAddress?.ToString() ?? "guest",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = c.User.Identity?.IsAuthenticated == true ? 90 : 15, Window = TimeSpan.FromMinutes(1) })
        : RateLimitPartition.GetNoLimiter("get"));
});
var app = b.Build();
if (args is ["grant-admin", var uid])
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<Administration>().Grant(uid);
    return;
}
if (!dev)
{
    if (string.IsNullOrWhiteSpace(b.Configuration["AllowedHosts"]) || b.Configuration["AllowedHosts"] == "*")
        throw new InvalidOperationException("Set AllowedHosts to the production hostname.");
    app.UseHsts(); app.UseHttpsRedirection();
}
app.UseExceptionHandler(error => error.Run(async ctx =>
{
    ctx.Response.StatusCode = 500;
    await ctx.Response.WriteAsync("Could not complete this request. Please try again.");
}));
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
    ctx.Response.Headers["X-Frame-Options"] = "DENY";
    ctx.Response.Headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
    if (!ctx.Request.Path.HasValue || !Path.HasExtension(ctx.Request.Path.Value))
        ctx.Response.OnStarting(() => { ctx.Response.Headers.CacheControl = "no-store"; return Task.CompletedTask; });
    await next();
});
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (Rule e) when (!ctx.Response.HasStarted)
    {
        ctx.Response.StatusCode = e.Code;
        ctx.Response.ContentType = "text/plain; charset=utf-8";
        await ctx.Response.WriteAsync(e.Message);
    }
});
app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();
app.MapControllerRoute("main", "{controller=Desk}/{action=Index}/{id?}");
app.MapRazorPages();
if (Demo.Enabled(app.Environment, app.Configuration))
{
    using var scope = app.Services.CreateScope();
    var catalog = scope.ServiceProvider.GetRequiredService<KickDb>().Database.GetDbConnection().Database;
    if (!catalog.EndsWith("Demo", StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Demo requires a dedicated database ending in Demo.");
    await Demo.Seed(app.Services);
}
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    // Optional first launch on hosts without a command line. Never upgrade existing data here.
    if (app.Environment.IsProduction() && app.Configuration["InitializeEmptyDatabase"] is { Length: > 0 } target)
    {
        var db = services.GetRequiredService<KickDb>();
        var connection = db.Database.GetDbConnection();
        if (!string.Equals(connection.Database, target, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Unexpected initialization database.");
        await db.Database.OpenConnectionAsync();
        try
        {
            await using var check = connection.CreateCommand();
            check.CommandText = "SELECT COUNT(*) FROM sys.tables WHERE is_ms_shipped = 0";
            if (Convert.ToInt32(await check.ExecuteScalarAsync()) == 0)
                await db.Database.MigrateAsync();
        }
        finally { await db.Database.CloseConnectionAsync(); }
    }
    await services.GetRequiredService<Community>().Initialize(services.GetRequiredService<KickDb>());
    if (Demo.Enabled(app.Environment, app.Configuration))
    {
        var db = services.GetRequiredService<KickDb>();
        var id = services.GetRequiredService<Community>().Id;
        if (!await db.Members.AnyAsync(m => m.ClubId == id && m.Owner))
        {
            var sample = await db.Members.Include(m => m.Player).SingleOrDefaultAsync(m => m.ClubId == id && m.Admin && m.Active && m.Player.Email == "sample1@example.invalid");
            if (sample != null && Demo.IsSample(sample.Player)) await services.GetRequiredService<League>().GrantOwner(sample.PlayerId);
        }
    }
    if (args is ["grant-owner", var playerId])
    {
        await services.GetRequiredService<League>().GrantOwner(playerId);
        return;
    }
}
app.Run();
