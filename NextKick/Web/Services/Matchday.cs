namespace Web.Services;

public partial class League
{
    public static readonly Dictionary<string, string> Jerseys = new()
    {
        ["White"]="#ffffff", ["Black"]="#19242b", ["Red"]="#c82837", ["Blue"]="#2254ce",
        ["Green"]="#00855b", ["Yellow"]="#ffdb32", ["Orange"]="#ed7217", ["Purple"]="#713bc4", ["Pink"]="#e95e9c"
    };
    public static readonly Dictionary<string, int[]> Shapes = new()
    {
        ["4-3-3"]=[1,4,3,3], ["4-4-2"]=[1,4,4,2], ["3-5-2"]=[1,3,5,2],
        ["3-3-2"]=[1,3,3,2], ["3-2-3"]=[1,3,2,3], ["4-3-1"]=[1,4,3,1]
    };

    public async Task Layout(int id, string uid, int squad, string? shape, string? jersey)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var actor = await Access(club, uid);
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            CheckFormationTime(game);
            var side = game.Teams.SingleOrDefault(t => t.Id == squad) ?? throw new Rule("Unknown team.");
            var players = game.Entries.Where(e => e.Status == Place.Confirmed && e.SquadId == squad).OrderBy(e => e.Number).ToList();
            if (!actor.Admin && (side.CaptainId != actor.Id || !players.Any(p => p.PlayerKey == actor.Id)))
                throw new Rule("Only the captain or an organizer can arrange this team.", 403);
            if (jersey != null)
            {
                if (!actor.Admin) throw new Rule("Only organizers can change jerseys.", 403);
                if (!Jerseys.TryGetValue(jersey, out var color)) throw new Rule("Choose a jersey color.");
                if (game.Teams.Any(t => t.Id != squad && t.Jersey == jersey)) throw new Rule("Choose a different color from the other team.");
                side.Jersey = jersey;
                side.Color = color;
            }
            if (shape != null)
            {
                if (!Shapes.TryGetValue(shape, out var rows) || game.PlayersPerSide is int size && rows.Sum() != size)
                    throw new Rule("Choose a formation for this field.");
                var spots = players.Where(e => e.SharesWith == null).ToList();
                if (spots.Count == 0) throw new Rule("Assign players first.");
                var count = rows.Sum();
                // Preserve existing pairs. Only unpaired players may fill or share remaining spots.
                var paired = players.Where(e => e.SharesWith != null).Select(e => e.SharesWith).ToHashSet();
                if (spots.Count > count) spots = spots.OrderByDescending(p => paired.Contains(p.PlayerKey)).ToList();
                var available = spots.Take(count).Where(p => !paired.Contains(p.PlayerKey)).Reverse().ToList();
                if (spots.Count - count > available.Count || paired.Count > count)
                    throw new Rule("Too many players for this formation.");
                for (int i = count; i < spots.Count; i++) spots[i].SharesWith = available[i-count].PlayerKey;
                int index = 0;
                for (int r = 0; r < rows.Length; r++)
                {
                    int across = Math.Min(rows[r], spots.Count - index);
                    for (int col = 0; col < across; col++)
                    {
                        var marker = spots[index++];
                        marker.X = (2 * col + 1) * 50 / across;
                        marker.Y = 89 - r * 78 / (rows.Length - 1);
                    }
                }
                game.Published = false;
            }
            if (shape == null && jersey == null) throw new Rule("Select a formation or color.");
            Log(actor, $"{game.Title} · {side.Name} · {shape ?? jersey}");
        });
    }

    public async Task Reconfirm(int id, string uid)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var actor = await Access(club, uid);
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (game.Status is Stage.Cancelled or Stage.Completed or Stage.Draft || Now < game.Start.AddDays(-1) || Now >= game.Start)
                throw new Rule("Confirm your plans in the 24 hours before kickoff.");
            var self = game.Entries.SingleOrDefault(e => e.PlayerKey == actor.Id && e.Status == Place.Confirmed)
                ?? throw new Rule("Only confirmed players can reconfirm.", 403);
            if (self.ReconfirmedAt != null) return;
            self.ReconfirmedAt = Now;
            Log(actor, $"{game.Title} · Reconfirmed");
        });
    }

    public async Task Result(int id, string uid, Dictionary<int,int> scores, Dictionary<int,int> goals, Dictionary<int,int> assists)
    {
        var club = await GroupOf(id);
        await Manage(club, uid, async actor =>
        {
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (game.End > Now || game.Status is Stage.Cancelled or Stage.Draft || game.Teams.Count != 2)
                throw new Rule("Record results after a two-team game ends.");
            var players = game.Entries.Where(e => e.Status == Place.Confirmed && e.SquadId != null).ToList();
            if (scores.Count != 2 || game.Teams.Any(t => !scores.ContainsKey(t.Id) || !players.Any(p => p.SquadId == t.Id))
                || scores.Values.Concat(goals.Values).Concat(assists.Values).Any(n => n is < 0 or > 99)
                || goals.Keys.Concat(assists.Keys).Any(key => !players.Any(p => p.PlayerKey == key)))
                throw new Rule("Check the teams, scores and player totals.");
            foreach (var p in players)
            {
                p.Goals = goals.GetValueOrDefault(p.PlayerKey);
                p.Assists = assists.GetValueOrDefault(p.PlayerKey);
                if (p.Goals + p.Assists > scores[p.SquadId!.Value] ||
                    p.Goals + p.Assists > 0 && p.Attendance is Presence.NoShow or Presence.ExcusedAbsence)
                    throw new Rule("Check the player totals and attendance.");
            }
            var first = game.Teams.All(t => t.Score == null);
            foreach (var t in game.Teams)
            {
                var side = players.Where(p => p.SquadId == t.Id);
                t.Score = scores[t.Id];
                if (side.Sum(p => p.Goals) > t.Score || side.Sum(p => p.Assists) > t.Score)
                    throw new Rule("Goals and assists cannot exceed the team score.");
            }
            game.Status = Stage.Completed;
            game.Published = true;
            game.DraftId = null;
            if (first) await Broadcast(game, "Final score posted. Vote for Man of the Match.");
            Log(actor, $"{game.Title} · Final score · {string.Join(" – ", DraftSides(game).Select(t => t.Score))}");
        });
    }

    public async Task Vote(int id, string uid, int player)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var actor = await Access(club, uid);
            var game = await Full.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (game.End > Now || game.Status != Stage.Completed || !game.Teams.Any(t => t.Score != null))
                throw new Rule("Voting opens after the result is posted.");
            var eligible = game.Entries.Where(e => e.Status == Place.Confirmed && e.SquadId != null
                && e.Attendance is Presence.Attended or Presence.NotRecorded).ToList();
            var voter = eligible.SingleOrDefault(e => e.PlayerKey == actor.Id) ?? throw new Rule("Only participants can vote.", 403);
            if (player == actor.Id || !eligible.Any(e => e.PlayerKey == player)) throw new Rule("Choose another participant.");
            voter.VoteFor = player;
        });
    }
}
