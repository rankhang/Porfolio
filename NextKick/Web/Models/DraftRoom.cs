namespace Web.Models;

public record DraftPlayer(Person Person, int? Team, bool Sample = false);
public record DraftRoom(int Id, int Club, string Title, Person Me, Guid? Turn, int Picks, List<Side> Sides, List<DraftPlayer> Players)
{
    public IEnumerable<Person> DemoCaptains => Sides.SelectMany(side => Players
        .Where(p => p.Sample && p.Team == side.Id && p.Person.Id == side.CaptainId)
        .Select(p => p.Person));
    public IEnumerable<DraftPlayer> Pool => Players.Where(p => p.Team == null);
    public Side Current => Sides[Picks % 2];
    public bool Paused => Sides.Any(s => s.CaptainId == null);
    public bool CanPick => Turn != null && !Paused && Current.CaptainId == Me.Id && Pool.Any();
    public string Revision => $"{Turn}-{Me.Id}-{Me.Admin}-" + string.Join("-", Players.Select(p => p.Person.Id)) + "-" + string.Join("-", Sides.Select(s => s.CaptainId));
}
