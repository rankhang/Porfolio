using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
namespace Web.Services;

public static class Zone
{
    public static DateTimeOffset Utc(DateTime local, string id)
    {
        var zone = TimeZoneInfo.FindSystemTimeZoneById(id);
        local = DateTime.SpecifyKind(local, DateTimeKind.Unspecified);
        if (zone.IsInvalidTime(local) || zone.IsAmbiguousTime(local)) throw new Rule("Choose a time outside the daylight saving transition.");
        return TimeZoneInfo.ConvertTimeToUtc(local, zone);
    }
    public static DateTime Local(DateTimeOffset stamp, string id) => TimeZoneInfo.ConvertTime(stamp, TimeZoneInfo.FindSystemTimeZoneById(id)).DateTime;
}
public partial class League(KickDb db, TimeProvider clock, Community? community = null)
{
    public DateTimeOffset Now => clock.GetUtcNow();
    public async Task<Member> Access(int club, string uid, bool admin = false) =>
        community != null && club != community.Id ? throw new Rule("Group unavailable.", 404) :
        await db.Members.Include(x => x.Club).Include(x => x.Player).SingleOrDefaultAsync(x => x.ClubId == club && x.PlayerId == uid && x.Active && x.Club.Active && (!admin || x.Admin))
        ?? throw new Rule("You need access to this group.", 403);
    public async Task<int> GroupOf(int game) => await db.Matches.Where(x => x.Id == game).Select(x => (int?)x.ClubId).SingleOrDefaultAsync() ?? throw new Rule("Game unavailable.", 404);
    // SQL Server holds the update lock until commit. Always take it before reading a roster.
    public async Task Locked(int club, Func<Task> change)
    {
        if (community != null && club != community.Id) throw new Rule("Group unavailable.", 404);
        await using var tx = await db.Database.BeginTransactionAsync();
        if (await db.Clubs.FromSqlInterpolated($"SELECT * FROM Clubs WITH (UPDLOCK,HOLDLOCK) WHERE Id={club}").AsNoTracking().SingleOrDefaultAsync() is null) throw new Rule("Group unavailable.", 404);
        await change();
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
    public Task Manage(int club, string uid, Func<Member, Task> operation) => Locked(club, async () => await operation(await Access(club, uid, true)));
    public IQueryable<Match> Full => db.Matches.Include(x => x.Entries).ThenInclude(x => x.Member).ThenInclude(x => x.Player).Include(x => x.Teams).AsSplitQuery();
    public void Log(Member actor, string text) => db.Audits.Add(new() { ClubId = actor.ClubId, Actor = actor.Player.Display, Text = text, At = Now });
    void Tell(Match game, int member, string text, bool opening = false) => db.Notices.Add(new()
    {
        Match = game,
        MemberId = member,
        Text = text,
        At = opening ? game.Opens : Now,
        Opening = opening
    });
    async Task Broadcast(Match game, string text, bool schedule = false)
    {
        var ids = await db.Members.Where(x => x.ClubId == game.ClubId && x.Active).Select(x => x.Id).ToListAsync();
        foreach (var id in ids)
        {
            Tell(game, id, text);
            if (schedule && game.State(Now) == Stage.Scheduled) Tell(game, id, "Registration is open", true);
        }
    }
    static IEnumerable<Entry> Queue(Match game) => game.Entries.Where(x => x.Status == Place.Waitlisted && x.Member.Active).OrderBy(x => x.Number);
    static int Spots(Match game) => game.Capacity - game.Entries.Count(x => x.Status == Place.Confirmed);
    void Fill(Match game, Member actor)
    {
        if (game.Status is Stage.Draft or Stage.Completed or Stage.Cancelled || Now >= (game.PromoteBy ?? game.Start) || Now >= game.Start) return;
        foreach (var e in Queue(game).Take(Spots(game)).ToList()) Promote(game, e, actor);
    }
    void Promote(Match game, Entry entry, Member actor)
    {
        entry.Status = Place.Confirmed;
        Tell(game, entry.MemberId, entry.Guest ? $"Your guest is confirmed · {entry.GuestName}" : "You’re off the waiting list and confirmed");
        Log(actor, $"{game.Title} · Promoted {entry.Member.Player.Display}");
    }
    void Drop(Match game, Entry e, Member actor)
    {
        Detach(game, e);
        foreach (var side in game.Teams.Where(t => t.CaptainId == e.PlayerKey)) side.CaptainId = null;
        foreach (var guest in game.Entries.Where(x => x.Guest && x.MemberId == e.PlayerKey && x.Status != Place.Cancelled))
        {
            Detach(game, guest);
            guest.Status = Place.Cancelled; guest.SquadId = null; guest.X = guest.Y = null;
        }
        e.X = e.Y = null;
        e.ReconfirmedAt = null;
        e.Attendance = Presence.NotRecorded;
        e.Status = Place.Cancelled;
        e.SquadId = null;
        Tell(game, e.MemberId, e.Guest ? $"Guest cancelled · {e.GuestName}" : "Registration cancelled");
        Log(actor, $"{game.Title} · Cancelled {e.GuestName ?? e.Member.Player.Display}");
        Fill(game, actor);
    }
    public async Task Register(int gameId, string uid, bool join, int? target = null, bool promote = false, bool decline = false, bool reportedLate = false)
    {
        var club = await GroupOf(gameId);
        await Locked(club, async () =>
        {
            var actor = await Access(club, uid, target != null || promote);
            var game = await Full.SingleAsync(x => x.Id == gameId && x.ClubId == club);
            var status = game.State(Now);
            var e = game.Entries.SingleOrDefault(x => x.PlayerKey == (target ?? actor.Id));
            var member = target == null ? actor : e?.Member;
            if (member == null && target > 0)
                member = await db.Members.Include(x => x.Player).SingleOrDefaultAsync(x => x.ClubId == club && x.Id == target);
            if (member == null || !member.Active) throw new Rule("Inactive membership.", 403);
            if (status is Stage.Cancelled or Stage.Completed or Stage.Draft || Now >= game.Start) throw new Rule("This game is unavailable.");
            if (target < 0 && join && !promote) throw new Rule("Approve the request instead.");
            if (reportedLate && (target == null || join || promote || decline || e is not { Guest: false, Status: Place.Confirmed } || game.Start > Now.AddDays(1)))
                throw new Rule("Only confirmed members can cancel late within 24 hours of kickoff.");
            if (promote)
            {
                if (e?.Status != Place.Waitlisted || Spots(game) < 1) throw new Rule("A waiting player and a free spot are required.");
                Promote(game, e, actor);
                return;
            }
            void Withdraw(Entry spot)
            {
                if ((target == null || reportedLate) && spot.Status == Place.Confirmed)
                {
                    if (target == null && Now >= game.CancelBy) throw new Rule("Contact your organizer for a late cancellation.");
                    if (game.Start <= Now.AddDays(1))
                    {
                        spot.LateCancelledAt = Now;
                        Log(actor, $"{game.Title} · Late cancellation · {spot.Member.Player.Display}");
                    }
                }
                Drop(game, spot, actor);
            }
            if (decline)
            {
                if (join || target != null) throw new Rule("Choose one response.");
                if (e?.Status == Place.Declined) return;
                if (e?.Status is Place.Confirmed or Place.Waitlisted) Withdraw(e);
                else if (status != Stage.Open) throw new Rule("Voting is closed.");
                if (e == null)
                {
                    e = new Entry { Member = actor, MemberId = actor.Id, Number = ++game.Sequence };
                    game.Entries.Add(e);
                }
                e.Status = Place.Declined;
                Log(actor, $"{game.Title} · Voted no");
                return;
            }
            if (!join)
            {
                if (e == null || e.Status == Place.Cancelled) return;
                Withdraw(e);
                return;
            }
            if (e != null && e.Status is not (Place.Cancelled or Place.Declined)) return;
            if (status != Stage.Open) throw new Rule("Registration is not open.");
            Fill(game, actor);
            var available = Spots(game) > 0 && !Queue(game).Any();
            if (e == null)
            {
                e = new Entry { Member = member, MemberId = member.Id };
                game.Entries.Add(e);
            }
            e.Number = ++game.Sequence;
            e.Status = available ? Place.Confirmed : Place.Waitlisted;
            Tell(game, member.Id, available ? "You’re confirmed" : "You joined the waiting list");
            Log(actor, $"{game.Title} · {member.Player.Display} {e.Status}");
        });
    }
    static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    public async Task<string> Issue(int club, string uid, int days)
    {
        if (days is < 1 or > 90) throw new Rule("Choose 1 to 90 days.");
        var token = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        await Manage(club, uid, a =>
        {
            db.Invites.Add(new() { ClubId = club, Digest = Hash(token), Expires = Now.AddDays(days) });
            Log(a, "Created an invitation");
            return Task.CompletedTask;
        });
        return token;
    }
    public async Task<int> Accept(string token, string uid)
    {
        if (string.IsNullOrEmpty(token)) throw new Rule("Missing invitation.");
        var hash = Hash(token);
        var club = await db.Invites.Where(x => x.Digest == hash).Select(x => x.ClubId).SingleOrDefaultAsync();
        if (club == 0) throw new Rule("Invalid invitation.");
        await Locked(club, async () =>
        {
            if (!await db.Invites.AnyAsync(x => x.Digest == hash && !x.Revoked && x.Expires > Now && x.Club.Active)) throw new Rule("This invitation has expired or been revoked.");
            var m = await db.Members.SingleOrDefaultAsync(x => x.ClubId == club && x.PlayerId == uid);
            if (m == null) db.Members.Add(new() { ClubId = club, PlayerId = uid });
            else if (!m.Active) throw new Rule("Contact your organizer to restore membership.", 403);
        });
        return club;
    }
}
