using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace Web.Data;

public enum Position { Any, GK, CB, LB, RB, CDM, CM, CAM, LW, RW, ST }
public enum Stage { Draft, Scheduled, Open, Closed, Completed, Cancelled, Live }
public enum Place { Confirmed, Waitlisted, Cancelled, Pending, Declined }
public enum Presence { NotRecorded, Attended, NoShow, ExcusedAbsence }

public class Player : IdentityUser
{
    [MaxLength(60)] public string First { get; set; } = "";
    [MaxLength(60)] public string Last { get; set; } = "";
    [MaxLength(50)] public string Display { get; set; } = "Player";
    public string? Photo { get; set; }
    public Position Primary { get; set; }
    public Position Secondary { get; set; }
    public DateTimeOffset Created { get; set; } = DateTimeOffset.UtcNow;
}
public class Club
{
    public int Id { get; set; }
    [MaxLength(80)] public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string? Logo { get; set; }
    public string Venue { get; set; } = "";
    public string Zone { get; set; } = "America/New_York";
    public int Capacity { get; set; } = 28;
    public int Minutes { get; set; } = 120;
    public bool Active { get; set; } = true;
    public DateTimeOffset Created { get; set; } = DateTimeOffset.UtcNow;
}
public class Member
{
    public bool Owner { get; set; }
    public bool PendingApproval { get; set; }
    public int Skill { get; set; }

    public int Id { get; set; }
    public int ClubId { get; set; }
    public Club Club { get; set; } = null!;
    public string PlayerId { get; set; } = "";
    public Player Player { get; set; } = null!;
    public bool Admin { get; set; }
    public bool Active { get; set; } = true;
}
public class Invite
{
    public int Id { get; set; }
    public int ClubId { get; set; }
    public Club Club { get; set; } = null!;
    [MaxLength(64)] public string Digest { get; set; } = "";
    public DateTimeOffset Expires { get; set; }
    public bool Revoked { get; set; }
}
public class Match
{
    public Guid? DraftId { get; set; }
    public int Picks { get; set; }
    public int? PlayersPerSide { get; set; }
    public int CostCents { get; set; }
    public int NextWeek { get; set; }
    public int? SeriesId { get; set; }
    public int? Week { get; set; }

    public int Id { get; set; }
    public int ClubId { get; set; }
    public Club Club { get; set; } = null!;
    public string Title { get; set; } = "";
    public string? Info { get; set; }
    public string? Instructions { get; set; }
    public string Venue { get; set; } = "";
    public string? Address { get; set; }
    public int Capacity { get; set; }
    public DateTimeOffset Start { get; set; }
    public DateTimeOffset End { get; set; }
    public DateTimeOffset Opens { get; set; }
    public DateTimeOffset Closes { get; set; }
    public DateTimeOffset? CancelBy { get; set; }
    public DateTimeOffset? PromoteBy { get; set; }
    public Stage Status { get; set; }
    public long Sequence { get; set; }
    public bool Published { get; set; }
    public List<Entry> Entries { get; set; } = [];
    public List<Squad> Teams { get; set; } = [];
    public Stage State(DateTimeOffset now)
    {
        if (Status is Stage.Draft or Stage.Cancelled or Stage.Completed) return Status;
        if (now >= End) return Stage.Completed;
        if (now >= Start) return Stage.Live;
        if (DraftId != null || Status == Stage.Closed || now >= Closes) return Stage.Closed;
        return now < Opens ? Stage.Scheduled : Stage.Open;
    }
}
public class Squad
{
    public static Squad DefaultSide(int index, int limit, string? firstName = null) =>
        index == 0 || string.Equals(firstName?.Trim(), "Blue", StringComparison.OrdinalIgnoreCase)
            ? new() { Name = "Red", Color = "#dc2626", Limit = limit }
            : new() { Name = "Blue", Color = "#3563d6", Limit = limit };

    public int? Score { get; set; }
    [MaxLength(16)] public string? Jersey { get; set; }
    public int? CaptainId { get; set; }
    public int Id { get; set; }
    public int MatchId { get; set; }
    public string Name { get; set; } = "";
    public string Color { get; set; } = "";
    public int Limit { get; set; }
}
public class Entry
{
    public int Goals { get; set; }
    public int Assists { get; set; }
    public int? VoteFor { get; set; }
    public DateTimeOffset? ReconfirmedAt { get; set; }
    public DateTimeOffset? LateCancelledAt { get; set; }
    [MaxLength(45)] public string? GuestName { get; set; }
    public bool Guest { get; set; }
    public int PlayerKey => Guest ? -Id : MemberId;
    public int PaidCents { get; set; }
    public int? X { get; set; }
    public int? Y { get; set; }

    public int Id { get; set; }
    public int MatchId { get; set; }
    public int MemberId { get; set; }
    public Member Member { get; set; } = null!;
    public long Number { get; set; }
    public Place Status { get; set; }
    public Presence Attendance { get; set; }
    public int? SharesWith { get; set; }
    public int? SquadId { get; set; }
    public Squad? Squad { get; set; }
    public Position Position { get; set; }
}
public class Notice
{
    public int Id { get; set; }
    public int MemberId { get; set; }
    public Member Member { get; set; } = null!;
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public DateTimeOffset At { get; set; }
    public string Text { get; set; } = "";
    public bool Read { get; set; }
    public bool Reminder { get; set; }
    public bool Opening { get; set; }
}
public class Audit
{
    public int Id { get; set; }
    public int ClubId { get; set; }
    public Club Club { get; set; } = null!;
    public string Actor { get; set; } = "";
    public string Text { get; set; } = "";
    public DateTimeOffset At { get; set; } = DateTimeOffset.UtcNow;
}
public class KickDb(DbContextOptions<KickDb> options) : IdentityDbContext<Player>(options)
{
    public DbSet<SiteOptions> Settings => Set<SiteOptions>();
    public DbSet<Club> Clubs => Set<Club>();
    public DbSet<Member> Members => Set<Member>();
    public DbSet<Invite> Invites => Set<Invite>();
    public DbSet<Match> Matches => Set<Match>();
    public DbSet<Entry> Entries => Set<Entry>();
    public DbSet<Squad> Squads => Set<Squad>();
    public DbSet<Notice> Notices => Set<Notice>();
    public DbSet<Audit> Audits => Set<Audit>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Entity<SiteOptions>().HasData(new SiteOptions { Id = 1 });
        b.Entity<IdentityUserLogin<string>>().Property(x => x.LoginProvider).HasMaxLength(128);
        b.Entity<IdentityUserLogin<string>>().Property(x => x.ProviderKey).HasMaxLength(128);
        b.Entity<IdentityUserToken<string>>().Property(x => x.LoginProvider).HasMaxLength(128);
        b.Entity<IdentityUserToken<string>>().Property(x => x.Name).HasMaxLength(128);
        b.Entity<Member>().HasIndex(x => x.ClubId).IsUnique().HasFilter("[Owner] = 1");
        b.Entity<Member>().ToTable(t => t.HasCheckConstraint("ValidRole", "([Owner]=0 OR ([Admin]=1 AND [Active]=1)) AND ([PendingApproval]=0 OR ([Active]=0 AND [Admin]=0))"));
        b.Entity<Member>().HasIndex(x => new { x.ClubId, x.PlayerId }).IsUnique();
        b.Entity<Match>().HasOne<Match>().WithMany().HasForeignKey(x => x.SeriesId);
        b.Entity<Match>().HasIndex(x => new { x.SeriesId, x.Week }).IsUnique();
        b.Entity<Entry>().HasIndex(x => new { x.MatchId, x.MemberId }).IsUnique().HasFilter("[Guest] = 0");
        b.Entity<Entry>().HasIndex(x => new { x.MatchId, x.Number }).IsUnique();
        b.Entity<Entry>().HasOne(e => e.Squad).WithMany().HasForeignKey(x => x.SquadId);
        b.Entity<Invite>().HasIndex(x => x.Digest).IsUnique();
        b.Entity<Match>().HasIndex(x => new { x.ClubId, x.Start });
        b.Entity<Match>().ToTable(t => t.HasCheckConstraint("ValidMatch", "[Capacity] > 0 AND [Start] < [End] AND [Opens] < [Closes] AND [Closes] <= [Start]"));
        b.Entity<Notice>().HasIndex(x => new { x.MemberId, x.At });
        foreach (var t in b.Model.GetEntityTypes().Where(x => x.ClrType.Namespace == typeof(KickDb).Namespace))
            foreach (var fk in t.GetForeignKeys()) fk.DeleteBehavior = DeleteBehavior.Restrict;
    }
}

public class SiteOptions
{
    public int Id { get; set; }
    public bool AllowNewClubs { get; set; } = true;
    public string? Announcement { get; set; }
}
