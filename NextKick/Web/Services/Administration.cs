namespace Web.Services;

public class Administration(KickDb db, League league, UserManager<Player> users, RoleManager<IdentityRole> roles, Community community)
{
    public const string Admin = "SystemAdmin";
    public async Task Grant(string uid)
    {
        var user = await users.FindByIdAsync(uid);
        if (user?.EmailConfirmed != true) throw new Rule("Select a confirmed account by its immutable ID.");
        if (!await roles.RoleExistsAsync(Admin)) Check(await roles.CreateAsync(new(Admin)));
        if (!await users.IsInRoleAsync(user, Admin)) Check(await users.AddToRoleAsync(user, Admin));
    }
    static void Check(IdentityResult result)
    {
        if (!result.Succeeded) throw new Rule("The account change failed.");
    }
    public async Task<SystemView> Snapshot()
    {
        var site = await db.Settings.SingleAsync();
        var people = await db.Users.OrderBy(x => x.Display).Select(x => new AccountInfo(x.Id, x.Display, x.Email, x.LockoutEnd > DateTimeOffset.UtcNow)).ToListAsync();
        var clubs = await db.Clubs.Where(c => c.Id == community.Id).ToListAsync();
        return new(site.AllowNewClubs, site.Announcement, people,
            clubs.Where(c => c.Active).Select(c => new GroupLink(c.Id, c.Name)).ToList(),
            clubs.Where(c => !c.Active).Select(c => new GroupLink(c.Id, c.Name)).ToList());
    }
    public async Task Edit(string actor, string operation, string? id, bool enable, string? news)
    {
        switch (operation)
        {
            case "settings":
                if (news?.Length > 300) throw new Rule("Announcement too long.");
                var s = await db.Settings.SingleAsync(); s.AllowNewClubs = false; s.Announcement = news;
                await db.SaveChangesAsync(); break;
            case "account" when id != null && actor != id:
                var user = await users.FindByIdAsync(id) ?? throw new Rule("Unknown account.");
                if (await db.Members.AnyAsync(m => m.PlayerId == id && m.Owner)) throw new Rule("The owner cannot be suspended.");
                if (await users.IsInRoleAsync(user, Admin)) throw new Rule("Cannot suspend a system administrator.");
                Check(await users.SetLockoutEnabledAsync(user, true));
                Check(await users.SetLockoutEndDateAsync(user, enable ? null : DateTimeOffset.MaxValue));
                Check(await users.UpdateSecurityStampAsync(user)); break;
            case "club" when int.TryParse(id, out var club):
                await league.Locked(club, async () =>
                {
                    (await db.Clubs.SingleAsync(c => c.Id == club)).Active = enable;
                    db.Audits.Add(new() { ClubId = club, Actor = "System administrator", Text = enable ? "Group restored" : "Group archived" });
                }); break;
            default: throw new Rule("Invalid operation.");
        }
        Serilog.Log.Information("Administrator {Actor} changed {Operation} for {Id}", actor, operation, id);
    }
}
