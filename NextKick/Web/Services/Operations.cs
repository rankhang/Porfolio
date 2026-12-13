namespace Web.Services;

public partial class League
{
    public async Task<int> Configure(ClubForm f, string uid)
    {
        if (!TimeZoneInfo.TryFindSystemTimeZoneById(f.Zone, out _)) throw new Rule("Select a valid time zone.");
        void Apply(Club c)
        {
            c.Description = f.Announcement ?? ""; c.Venue = f.Venue; c.Logo = f.Logo;
            c.Capacity = f.Capacity; c.Minutes = f.Minutes; c.Zone = f.Zone;
        }
        if (f.Id <= 0) throw new Rule("Group creation is disabled.", 403);
        await Manage(f.Id, uid, a =>
        {
            Apply(a.Club); Log(a, "Updated group settings");
            return Task.CompletedTask;
        });
        return f.Id;
    }
    public async Task<AdminBoard> Summary(int club, string uid)
    {
        var admin = await Access(club, uid, true);
        var board = (await Dashboard(uid, club))!;
        var members = await db.Members.Include(x => x.Player).Where(x => x.ClubId == club).OrderBy(x => x.Player.Display).ToListAsync();
        var audits = await db.Audits.Where(x => x.ClubId == club).OrderByDescending(x => x.Id).Take(60).ToListAsync();
        return new(board, members.Where(x => x.Active).Select(Person.Of).ToList(), members.Where(x => !x.Active && !x.PendingApproval).Select(Person.Of).ToList(),
            members.Where(x => x.PendingApproval).Select(x => new Applicant(x.Id, x.Player.Display, x.Player.Email)).ToList(),
            audits.Select(x => $"{Zone.Local(x.At, admin.Club.Zone):MMM d HH:mm} · {x.Actor} · {x.Text}").ToList());
    }
    public Task Revoke(int club, string uid, int id) => Manage(club, uid, async a =>
    {
        var link = await db.Invites.SingleOrDefaultAsync(x => x.Id == id && x.ClubId == club) ?? throw new Rule("Invitation unavailable.");
        link.Revoked = true; Log(a, "Revoked invitation #" + link.Id);
    });
    public Task Membership(int club, string uid, int id, string command) => Manage(club, uid, async a =>
    {
        var member = await db.Members.Include(x => x.Player).SingleOrDefaultAsync(x => x.Id == id && x.ClubId == club && x.Id != a.Id) ?? throw new Rule("Member unavailable.");
        if (member.Owner || !a.Owner && (member.Admin || command is "Make admin" or "Make member"))
            throw new Rule("Only the owner can manage administrators.", 403);
        if (member.PendingApproval != (command is "Approve" or "Decline")) throw new Rule("Membership request changed.");
        switch (command)
        {
            case "Approve":
            case "Decline":
                member.PendingApproval = false;
                member.Active = command == "Approve";
                break;
            case "Remove":
                member.Active = false; member.Admin = false;
                var games = await Full.Where(g => g.ClubId == club && g.Start > Now && g.Status != Stage.Cancelled && g.Status != Stage.Completed && g.Entries.Any(e => e.MemberId == id && e.Status != Place.Cancelled)).ToListAsync();
                foreach (var game in games) Drop(game, game.Entries.Single(e => e.MemberId == id && !e.Guest), a);
                break;
            case "Restore": member.Active = true; break;
            case "Make admin" when member.Active: member.Admin = true; break;
            case "Make member": member.Admin = false; break;
            default: throw new Rule("Unknown membership operation.");
        }
        Log(a, $"{command} · {member.Player.Display}");
    });
    public async Task Organize(int id, string uid, string operation, int member, Presence attendance)
    {
        var club = await GroupOf(id);
        await Manage(club, uid, async a =>
        {
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (game.Status == Stage.Cancelled) throw new Rule("The game was cancelled.");
            if (game.Teams.Any(t => t.Score != null) && operation != "Attendance") throw new Rule("The result has already been recorded.");
            var entry = game.Entries.Find(x => x.PlayerKey == member && x.Status == Place.Confirmed);
            switch (operation)
            {
                case "Attendance" when entry != null && game.End <= Now && Enum.IsDefined(attendance):
                    if (attendance is Presence.NoShow or Presence.ExcusedAbsence && entry.Goals + entry.Assists > 0)
                        throw new Rule("Correct the player statistics first.");
                    entry.Attendance = attendance; break;
                case "Publish" when game.Teams.Count > 0 && game.Status != Stage.Draft:
                    if (game.DraftId != null && (game.Entries.Any(e => e.Status == Place.Confirmed && e.SquadId == null) || game.Teams.Any(t => t.CaptainId == null)))
                        throw new Rule("Finish the captain draft first.");
                    game.DraftId = null;
                    game.Published = true;
                    await Broadcast(game, "Teams published");
                    break;
                default: throw new Rule("Check your team settings, player and game time.");
            }
            Log(a, $"{game.Title} · {operation} {entry?.Member.Player.Display}");
        });
    }
}
