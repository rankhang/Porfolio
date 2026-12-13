namespace Web.Services;

public sealed class Community
{
    public const string Name = "Orlando Viet Soccer";
    public int Id { get; private set; }

    public async Task Initialize(KickDb db)
    {
        // Serialize first startup across instances, including when no club exists yet.
        await using var tx = await db.Database.BeginTransactionAsync();
        var club = await db.Clubs.FromSqlInterpolated(
            $"SELECT * FROM Clubs WITH (UPDLOCK,HOLDLOCK) WHERE Name={Name}")
            .OrderBy(c => c.Id).FirstOrDefaultAsync();
        if (club == null)
        {
            club = new Club { Name = Name, Venue = "Orlando" };
            db.Clubs.Add(club);
            await db.SaveChangesAsync();
        }
        await tx.CommitAsync();
        Id = club.Id;
    }
}

public partial class League
{
    public async Task Enroll(string uid)
    {
        var id = community?.Id ?? throw new InvalidOperationException("Community unavailable.");
        if (await db.Members.AnyAsync(m => m.ClubId == id && m.PlayerId == uid)) return;
        await Locked(id, async () =>
        {
            // An inactive row records removal. Only an organizer may restore it.
            if (await db.Clubs.AnyAsync(c => c.Id == id && c.Active) &&
                !await db.Members.AnyAsync(m => m.ClubId == id && m.PlayerId == uid))
                db.Members.Add(new Member { ClubId = id, PlayerId = uid, Active = false, PendingApproval = true });
        });
    }

    public async Task GrantOwner(string uid)
    {
        var id = community?.Id ?? throw new InvalidOperationException("Community unavailable.");
        await Locked(id, async () =>
        {
            if (await db.Members.AnyAsync(x => x.ClubId == id && x.Owner)) throw new Rule("This group already has an owner.");
            var member = await db.Members.SingleOrDefaultAsync(x => x.ClubId == id && x.PlayerId == uid && (x.Active || x.PendingApproval))
                ?? throw new Rule("Choose a registered account.");
            member.PendingApproval = false;
            member.Active = member.Owner = true;
            member.Admin = true;
            db.Audits.Add(new() { ClubId = id, Actor = "Site operator", Text = $"Assigned the group owner", At = Now });
        });
    }
}
