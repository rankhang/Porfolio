namespace Web.Services;

public partial class League
{
    static List<Squad> DraftSides(Match game) => game.Teams.OrderBy(t => t.Id).ToList();

    public async Task StartDraft(int id, string uid, int first, int second)
    {
        var club = await GroupOf(id);
        await Manage(club, uid, async actor =>
        {
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            CheckFormationTime(game);
            if (game.DraftId != null || game.Teams.Count > 2) throw new Rule("Choose a game with at most two teams and no active draft.");
            var leaders = new[] { first, second };
            var candidates = game.Entries.Where(e => !e.Guest && e.Member.Active && e.Status == Place.Confirmed).ToList();
            if (first == second || leaders.Any(key => candidates.All(e => e.MemberId != key)))
                throw new Rule("Choose two different confirmed members.");
            while (game.Teams.Count < 2)
                game.Teams.Add(Squad.DefaultSide(game.Teams.Count, game.Capacity, game.Teams.FirstOrDefault()?.Name));
            await db.SaveChangesAsync();
            var sides = DraftSides(game);
            foreach (var e in game.Entries)
            {
                e.Squad = null;
                e.SquadId = e.X = e.Y = e.SharesWith = null;
            }
            for (int i = 0; i < 2; i++)
            {
                var side = sides[i];
                side.CaptainId = leaders[i];
                side.Limit = Math.Max(side.Limit, (game.Capacity + 1) / 2);
                var captain = candidates.Single(e => e.MemberId == leaders[i]);
                captain.Squad = side;
                captain.SquadId = side.Id;
                Tell(game, leaders[i], i == 0 ? "You pick first. Open the captain draft." : "You pick second. Open the captain draft.");
            }
            game.Published = false;
            // Close the poll in the same transaction as the first turn.
            game.Status = Stage.Closed;
            db.Notices.RemoveRange(await db.Notices.Where(n => n.MatchId == id &&
                (n.Reminder && n.Text == VotingReminder || n.Opening && n.At > Now)).ToListAsync());
            game.Picks = 0;
            game.DraftId = Guid.NewGuid();
            Log(actor, $"{game.Title} · Started captain draft");
        });
    }

    public async Task Pick(int id, string uid, Guid turn, int player)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var actor = await Access(club, uid);
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            CheckFormationTime(game);
            if (game.DraftId != turn) throw new Rule("The draft changed. Check the current turn.");
            var sides = DraftSides(game);
            if (sides.Count != 2 || sides.Any(t => !game.Entries.Any(e => e.PlayerKey == t.CaptainId &&
                e.SquadId == t.Id && e.Status == Place.Confirmed && e.Member.Active)))
                throw new Rule("Waiting for an organizer to replace a captain.");
            var current = sides[game.Picks % 2];
            if (current.CaptainId != actor.Id) throw new Rule("Wait for your turn.");
            var pick = game.Entries.SingleOrDefault(e => e.PlayerKey == player && e.Member.Active &&
                e.Status == Place.Confirmed && e.SquadId == null) ?? throw new Rule("That player is unavailable.");
            pick.SquadId = current.Id;
            current.Limit = Math.Max(current.Limit, game.Entries.Count(e => e.SquadId == current.Id));
            game.Picks++;
            game.DraftId = Guid.NewGuid();
            Log(actor, $"{game.Title} · Pick {game.Picks} · {current.Name} · {pick.GuestName ?? pick.Member.Player.Display}");
            if (game.Entries.Any(e => e.Status == Place.Confirmed && e.SquadId == null))
                Tell(game, sides[game.Picks % 2].CaptainId!.Value, "Your turn to pick");
            else
                foreach (var side in sides) Tell(game, side.CaptainId!.Value, "All players picked. Arrange your formation.");
        });
    }

    public async Task ReplaceCaptain(int id, string uid, int side, int member)
    {
        var club = await GroupOf(id);
        await Manage(club, uid, async actor =>
        {
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            CheckFormationTime(game);
            var team = game.Teams.Find(t => t.Id == side && t.CaptainId == null);
            var next = game.Entries.Find(e => e.PlayerKey == member && !e.Guest && e.Member.Active &&
                e.Status == Place.Confirmed && (e.SquadId == side || e.SquadId == null));
            if (game.DraftId == null || team == null || next == null) throw new Rule("Choose an eligible replacement captain.");
            team.CaptainId = member;
            next.SquadId = side;
            game.DraftId = Guid.NewGuid();
            Tell(game, member, "Open the captain draft");
            Log(actor, $"{game.Title} · New captain · {next.Member.Player.Display}");
        });
    }

    public async Task<DraftRoom> Room(int id, string uid)
    {
        var club = await GroupOf(id);
        var me = await Access(club, uid);
        var game = await Full.AsNoTracking().AsSingleQuery().SingleAsync(g => g.Id == id && g.ClubId == club);
        if (game.Status == Stage.Draft && !me.Admin) throw new Rule("Game unavailable.", 404);
        var open = game.DraftId != null && game.Start > Now && game.Status is Stage.Open or Stage.Scheduled or Stage.Closed;
        var players = game.Entries.Where(e => e.Status == Place.Confirmed).OrderBy(e => e.Number)
            .Select(e => new DraftPlayer(e.Guest ? new Person(e.PlayerKey, e.GuestName! + " (Guest)", false) : Person.Of(e.Member), e.SquadId, !e.Guest && e.Member.Active && Demo.IsSample(e.Member.Player))).ToList();
        var sides = DraftSides(game).Select(t => new Side(t.Id, t.Name, t.Color, t.Limit, t.CaptainId)).ToList();
        return new DraftRoom(id, club, game.Title, Person.Of(me), open ? game.DraftId : null, game.Picks, sides, players);
    }
}
