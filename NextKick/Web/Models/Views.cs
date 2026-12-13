using System.ComponentModel.DataAnnotations;
namespace Web.Models;

public record Person(int Id, string Name, bool Admin, string? Photo = null, bool Owner = false, bool Sample = false)
{
    public string Initials => string.Concat(Name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(w => char.ToUpper(w[0])));
    public static Person Of(Member m) => new(m.Id, m.Player.Display, m.Admin, m.Player.Photo, m.Owner, Demo.IsSample(m.Player));
}
public record Spot(Person Person, Place Status, Presence Attendance, int? Team, int Skill = 3, int? X = null, int? Y = null, bool Reconfirmed = false, bool LateCancellation = false, string? Host = null, int? HostId = null, int? SharesWith = null, int Goals = 0, int Assists = 0);
public record Side(int Id, string Name, string Color, int Limit, int? CaptainId = null, string? Jersey = null, int? Score = null);
public record Card(int Id, int Club, string Title, string? Info, string Venue, string? Address, string? Instructions, int Capacity,
    DateTime Start, DateTime End, DateTimeOffset Opens, Stage Status, List<Spot> Roster, int Member, bool Admin, bool Published, List<Side> Teams, bool CanCancel, string ZoneName)
{
    public int? PlayersPerSide { get; init; }
    public IEnumerable<Spot> Declined => Roster.Where(e => e.Status == Place.Declined);
    public DateTimeOffset Closes { get; init; }
    public bool FinalDay { get; init; }
    public bool Weekly { get; init; }
    public Guid? DraftVersion { get; init; }
    public string? MyJersey { get; init; }
    public int? MyVote { get; init; }
    public Dictionary<int,int> Votes { get; init; } = [];
    public IEnumerable<Spot> Participants => Confirmed.Where(p => p.Team != null && p.Attendance is Presence.Attended or Presence.NotRecorded);
    public bool ResultPosted => Status == Stage.Completed && Teams.Count == 2 && Teams.All(t => t.Score != null);
    public string Scoreline => string.Join(" – ", Teams.Select(t => t.Score));
    public bool HasFormation { get; init; }
    public bool Drafting { get; init; }
    public bool IsCaptain => Teams.Any(t => t.CaptainId == Member);
    public IEnumerable<Spot> Guests => Roster.Where(e => e.HostId == Member && e.Status != Place.Cancelled);
    public IEnumerable<Spot> Confirmed => Roster.Where(e => e.Status == Place.Confirmed);
    public IEnumerable<Spot> Waiting => Roster.Where(e => e.Status == Place.Waitlisted);
    public Spot? Mine => Roster.FirstOrDefault(e => e.Person.Id == Member);
    public int Free => Capacity - Confirmed.Count();
    public string Hours => Start.ToString("h:mm tt") + " – " + End.ToString("h:mm tt");
    public string Action => Mine?.Status switch
    {
        Place.Confirmed => CanCancel ? "Cancel my spot" : "Confirmed",
        Place.Waitlisted => CanCancel ? "Leave waiting list" : "Waitlisted",
        _ => Status switch { Stage.Open => Free > 0 && !Waiting.Any() ? "Join game" : "Join waiting list", Stage.Scheduled => "Registration not open", Stage.Cancelled => "Game cancelled", Stage.Completed => "Completed", _ => "Registration closed" }
    };
    public bool Joined => Mine?.Status is Place.Confirmed or Place.Waitlisted;
}
public record Alert(int Id, int Match, string Title, string Text, DateTime At, bool Read);
public record GroupLink(int Id, string Name);
public record Board(int Club, string Name, string? Logo, string Announcement, Person Me, DateTime Now, List<Card> Games, List<Alert> Alerts)
{
    public IEnumerable<Card> Upcoming => Games.Where(x => x.Status is Stage.Open or Stage.Scheduled or Stage.Closed or Stage.Live);
    public IEnumerable<Card> Past => Games.Where(x => x.Status == Stage.Completed || x.Status == Stage.Cancelled && x.End <= Now).Reverse();
    public int Attended => Games.Count(x => x.Mine?.Attendance == Presence.Attended);
}
public enum GameSave { Draft, Publish, Update }
public class FixtureForm
{
    public int? PlayersPerSide { get; set; }
    public bool Weekly { get; set; }
    public bool FromSeries { get; set; }


    public int Id { get; set; }
    public int ClubId { get; set; }
    [Required, StringLength(90)] public string Title { get; set; } = "Sunday Pickup";
    [StringLength(800)] public string? Info { get; set; }
    [Required, StringLength(130)] public string Venue { get; set; } = "";
    [StringLength(200)] public string? Address { get; set; }
    [StringLength(800)] public string? Instructions { get; set; }
    [Range(1, 500)] public int Capacity { get; set; }
    public DateTime Start { get; set; }
    public DateTime End { get; set; }
    public DateTime Opens { get; set; }
    public DateTime Closes { get; set; }
    public DateTime? CancelBy { get; set; }
    public DateTime? PromoteBy { get; set; }
    [Microsoft.AspNetCore.Mvc.ModelBinding.BindNever]
    public bool IsPublished { get; set; }
}
public class Bio
{
    [Required, StringLength(60)] public string First { get; set; } = "";
    [StringLength(60)] public string? Last { get; set; }
    [Required, StringLength(50)] public string Display { get; set; } = "";
    [Url, RegularExpression("https://.+"), StringLength(500)] public string? Photo { get; set; }
}
public class ClubForm
{
    public int Id { get; set; }
    [Required, StringLength(80)] public string Name { get; set; } = "";
    [StringLength(700)] public string? Announcement { get; set; }
    [Required, StringLength(130)] public string Venue { get; set; } = "";
    [Url, RegularExpression("https://.+"), StringLength(500)] public string? Logo { get; set; }
    [Range(1, 500)] public int Capacity { get; set; } = 28;
    [Range(10, 1440)] public int Minutes { get; set; } = 120;
    [Required] public string Zone { get; set; } = "America/New_York";
}
public record Applicant(int Id, string Name, string? Email);
public record AdminBoard(Board Board, List<Person> Members, List<Person> Blocked, List<Applicant> Requests, List<string> Audit);
public record Management(Card Game, List<Person> Members, bool Finished);
public record AccountInfo(string Id, string Name, string? Email, bool Disabled);
public record SystemView(bool AllowNewClubs, string? Announcement, List<AccountInfo> People, List<GroupLink> Active, List<GroupLink> Archived);

public record BalanceOption(int Game, Guid? Draft, int Teams, bool Replacing)
{
    public static BalanceOption For(Card g) => new(g.Id, g.DraftVersion, g.Teams.Count, g.Confirmed.Any(p => p.Team != null));
}
