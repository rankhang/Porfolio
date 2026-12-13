namespace Web.Services;

public partial class League
{
    public async Task Guest(int id, string uid, string action, string? name = null, int? guestId = null)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var decision = action is "Approve" or "Decline";
            var actor = await Access(club, uid, decision);
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (game.Start <= Now || game.Status is Stage.Cancelled or Stage.Completed or Stage.Draft) throw new Rule("Game unavailable.");
            if (action == "Request")
            {
                if (game.State(Now) != Stage.Open) throw new Rule("Registration is closed.");
                if (!game.Entries.Any(e => e.PlayerKey == actor.Id && e.Status == Place.Confirmed))
                    throw new Rule("A confirmed player must host the guest.");
                var names = (name ?? "").Split('\n', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
                if (names.Length == 0 || names.Any(n => n.Length > 45))
                    throw new Rule("Enter one guest per line, up to 45 characters each.");
                var existing = game.Entries.Where(e => e.Guest && e.MemberId == actor.Id && e.Status != Place.Cancelled)
                    .Select(e => e.GuestName).ToHashSet(StringComparer.OrdinalIgnoreCase);
                if (names.Any(n => !existing.Add(n)))
                    throw new Rule("Use a different name for each guest, including earlier requests.");
                foreach (var guestName in names)
                    game.Entries.Add(new Entry { Member = actor, MemberId = actor.Id, Guest = true,
                        GuestName = guestName, Number = ++game.Sequence, Status = Place.Pending });
                foreach (var admin in await db.Members.Where(m => m.Active && m.Admin && m.ClubId == club).ToListAsync())
                    Tell(game, admin.Id, "Guest approval requested");
                Log(actor, $"{game.Title} · Requested {names.Length} guest spots");
                return;
            }

            var guest = game.Entries.Find(e => e.Guest && e.Id == guestId && (decision || e.MemberId == actor.Id))
                ?? throw new Rule("Guest unavailable.");
            if (action == "Withdraw")
            {
                if (guest.Status == Place.Cancelled) return;
                if (guest.Status == Place.Confirmed && Now >= game.CancelBy) throw new Rule("Contact the organizer for a late cancellation.");
                Drop(game, guest, actor);
                return;
            }
            if (!decision || guest.Status != Place.Pending ||
                !game.Entries.Any(e => e.PlayerKey == guest.MemberId && e.Status == Place.Confirmed && e.Member.Active))
                throw new Rule("Check the guest name or request status.");
            if (action == "Decline")
            {
                guest.Status = Place.Cancelled;
                Tell(game, guest.MemberId, $"Guest request declined · {guest.GuestName}");
            }
            else
            {
                if (game.State(Now) != Stage.Open) throw new Rule("Registration is closed.");
                Fill(game, actor);
                guest.Number = ++game.Sequence;
                guest.Status = Spots(game) > 0 && !Queue(game).Any() ? Place.Confirmed : Place.Waitlisted;
                var message = guest.Status == Place.Confirmed ? "Your guest is confirmed" : "Your guest joined the waiting list";
                Tell(game, guest.MemberId, $"{message} · {guest.GuestName}");
            }
            Log(actor, $"{game.Title} · {action} {guest.GuestName} for {guest.Member.Player.Display}");
        });
    }

    public async Task Captain(int id, string uid, int squad, int? member)
    {
        var club = await GroupOf(id);
        await Manage(club, uid, async actor =>
        {
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (game.DraftId != null) throw new Rule("Use the captain draft.");
            var team = game.Teams.Find(t => t.Id == squad) ?? throw new Rule("Invalid team.");
            CheckFormationTime(game);
            if (member != null && !game.Entries.Any(e => e.MemberId == member && !e.Guest && e.Member.Active
                && e.Status == Place.Confirmed && e.SquadId == squad))
                throw new Rule("Choose a confirmed member of this team.");
            if (team.CaptainId == member) return;
            if (team.CaptainId is int previous) Tell(game, previous, "Captain assignment ended");
            team.CaptainId = member;
            if (member is int captain) Tell(game, captain, "You’re captain. Open Teams to set your formation.");
            Log(actor, $"{game.Title} · {team.Name} · Captain {member?.ToString() ?? "cleared"}");
        });
    }

    void CheckFormationTime(Match game)
    {
        if (game.Start <= Now || game.Status is Stage.Completed or Stage.Cancelled or Stage.Draft)
            throw new Rule("Formation editing is closed.");
    }

    // Only the player dropped onto a teammate stores the link. Keep their old
    // coordinates so splitting the pair restores their previous spot.
    static void Detach(Match game, Entry player)
    {
        player.SharesWith = null;
        foreach (var other in game.Entries.Where(r => r.SharesWith == player.PlayerKey))
        {
            other.SharesWith = null;
            other.X = player.X;
            other.Y = player.Y;
        }
    }

    public async Task Tools(int id, string uid, string action, int player = 0, int skill = 0, int x = 0, int y = 0, int? partner = null, Guid? draft = null, int? teamCount = null)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var formation = action is "Move" or "Pair" or "Split";
            var actor = await Access(club, uid, !formation);
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            var e = game.Entries.Find(r => r.PlayerKey == player);
            if (formation)
            {
                CheckFormationTime(game);
                if (e is not { Status: Place.Confirmed, SquadId: int teamId }) throw new Rule("Choose a team player.");
                if (!actor.Admin && !(game.Teams.Any(t => t.Id == teamId && t.CaptainId == actor.Id)
                    && game.Entries.Any(c => c.PlayerKey == actor.Id && c.Status == Place.Confirmed && c.SquadId == teamId)))
                    throw new Rule("Only the team captain or an organizer can edit this formation.", 403);
            }
            switch (action)
            {
                case "Skill" when e is { Guest: false } && skill is >= 1 and <= 5:
                    e.Member.Skill = skill; break;
                case "Pair" when e != null && partner != player:
                    var target = game.Entries.Find(r => r.PlayerKey == partner && r.SquadId == e.SquadId && r.Status == Place.Confirmed);
                    if (target == null || target.SharesWith != null || e.SharesWith != null ||
                        game.Entries.Any(r => r.SharesWith == player || r.SharesWith == target.PlayerKey))
                        throw new Rule("Choose two unpaired teammates.");
                    e.SharesWith = target.PlayerKey;
                    game.Published = false;
                    break;
                case "Split" when e != null && partner != null && e.SharesWith == partner:
                    e.SharesWith = null;
                    game.Published = false;
                    break;
                case "Move" when e is { SharesWith: null } && x is >= 0 and <= 100 && y is >= 0 and <= 100:
                    e.X = x; e.Y = y; game.Published = false; break;
                case "Balance":
                    CheckFormationTime(game);
                    if (game.DraftId != draft || (teamCount != null || game.Teams.Count > 2) && teamCount != game.Teams.Count)
                        throw new Rule("Team setup changed. Review the current game and try again.");
                    Balance(game);
                    break;
                default: throw new Rule("Check player or game settings.");
            }
            Log(actor, $"{game.Title} · {action} {e?.GuestName ?? e?.Member.Player.Display}");
        });
    }

    void Balance(Match game)
    {
        var players = game.Entries.Where(e => e.Status == Place.Confirmed).ToList();
        if (players.Count < 2) throw new Rule("Confirm at least two players first.");

        // Keep the first two team identities for this game, including their captains.
        var sides = DraftSides(game);
        foreach (var extra in sides.Skip(2)) db.Squads.Remove(extra);
        sides = sides.Take(2).ToList();
        while (sides.Count < 2)
            sides.Add(Squad.DefaultSide(sides.Count, (game.Capacity + 1) / 2, sides.FirstOrDefault()?.Name));
        foreach (var side in sides)
        {
            if (side.Id == 0) game.Teams.Add(side);
            side.Limit = Math.Max(side.Limit, (game.Capacity + 1) / 2);
        }

        static int Rating(Entry e) => e.Guest || e.Member.Skill == 0 ? 3 : e.Member.Skill;
        var teams = sides.Select(t => new { Side = t, Members = new List<Entry>() }).ToList();
        foreach (var team in teams)
        {
            var captain = players.Find(p => p.PlayerKey == team.Side.CaptainId);
            if (captain == null) continue;
            team.Members.Add(captain);
            players.Remove(captain);
        }
        foreach (var player in players.OrderByDescending(Rating).ThenBy(e => e.Number))
            teams.OrderBy(t => t.Members.Count).ThenBy(t => t.Members.Sum(Rating)).First().Members.Add(player);

        foreach (var team in teams)
        {
            foreach (var player in team.Members)
            {
                player.SharesWith = player.X = player.Y = null;
                player.Squad = team.Side;
            }
        }
        game.DraftId = null;
        game.Picks = 0;
        game.Published = false;
    }
}
