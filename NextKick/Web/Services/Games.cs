namespace Web.Services;

public partial class League
{
    public async Task<Board?> Dashboard(string uid, int? club, bool showFormations = false)
    {
        if (community != null)
        {
            if (club.HasValue && club != community.Id) throw new Rule("Group unavailable.", 404);
            var active = await db.Members.Where(m => m.PlayerId == uid && m.ClubId == community.Id)
                .Select(m => (bool?)(m.Active && m.Club.Active)).SingleOrDefaultAsync();
            if (active == null)
            {
                await Enroll(uid);
                active = await db.Members.AnyAsync(m => m.PlayerId == uid && m.ClubId == community.Id && m.Active && m.Club.Active);
            }
            if (active == false && club == null) return null;
            club = community.Id;
        }
        if (club == null) return null;
        var me = await Access(club.Value, uid);
        var c = me.Club;
        DateTime Local(DateTimeOffset t) => Zone.Local(t, c.Zone);
        var games = await Full.AsNoTracking().Where(g => g.ClubId == c.Id && (me.Admin || g.Status != Stage.Draft)).OrderBy(g => g.Start).ToListAsync();
        var cards = games.Select(g =>
        {
            var teams = g.Teams.Where(t => g.Published || me.Admin || t.CaptainId == me.Id ||
                showFormations && g.Entries.Any(e => e.Status == Place.Confirmed && e.SquadId == t.Id))
                .OrderBy(t => t.Id).Select(t => new Side(t.Id, t.Name, t.Color, t.Limit, t.CaptainId, t.Jersey, t.Score)).ToList();
            bool Visible(Entry e) => e.SquadId != null && teams.Any(t => t.Id == e.SquadId);
            var roster = g.Entries.OrderBy(e => e.Number).Where(e => (e.Status != Place.Pending || me.Admin || e.MemberId == me.Id) && (e.Status != Place.Cancelled || !e.Guest && e.MemberId == me.Id || me.Admin && e.LateCancelledAt != null))
                .Select(e => new Spot(e.Guest ? new Person(e.PlayerKey, e.GuestName! + " (Guest)", false) : Person.Of(e.Member), e.Status, e.Attendance, Visible(e) ? e.SquadId : null, 
                    me.Admin && !e.Guest && e.Member.Skill > 0 ? e.Member.Skill : 3, Visible(e) ? e.X : null, Visible(e) ? e.Y : null, (me.Admin || me.Id == e.MemberId) && e.ReconfirmedAt != null, (me.Admin || me.Id == e.MemberId) && e.LateCancelledAt != null, e.Guest ? e.Member.Player.Display : null, e.Guest ? e.MemberId : null, Visible(e) ? e.SharesWith : null, e.Goals, e.Assists)).ToList();
            var self = g.Entries.FirstOrDefault(e => e.PlayerKey == me.Id && e.Status == Place.Confirmed);
            var eligible = g.Entries.Where(e => e.Status == Place.Confirmed && e.SquadId != null &&
                e.Attendance is Presence.Attended or Presence.NotRecorded).Select(e => e.PlayerKey).ToHashSet();
            var canCancel = Now < g.Start && g.Status is not (Stage.Cancelled or Stage.Completed) &&
                (g.CancelBy == null || Now < g.CancelBy || roster.Any(x => x.Person.Id == me.Id && x.Status == Place.Waitlisted));
            return new Card(g.Id, c.Id, g.Title, g.Info, g.Venue, g.Address, g.Instructions, g.Capacity, Local(g.Start), Local(g.End), g.Opens,
                g.State(Now), roster, me.Id, me.Admin, g.Published, teams, canCancel, c.Zone)
            { MyJersey = g.Teams.FirstOrDefault(t => t.Id == self?.SquadId)?.Jersey, MyVote = self?.VoteFor,
                Votes = g.Entries.Where(e => eligible.Contains(e.PlayerKey) && e.VoteFor is int v && eligible.Contains(v))
                    .GroupBy(e => e.VoteFor!.Value).ToDictionary(group => group.Key, group => group.Count()),
                HasFormation = g.Entries.Any(e => e.Status == Place.Confirmed && e.SquadId != null),
                PlayersPerSide = g.PlayersPerSide, Closes = g.Closes, FinalDay = g.Start > Now && g.Start <= Now.AddDays(1) && g.Status is Stage.Open or Stage.Closed or Stage.Scheduled, Weekly = g.NextWeek > 0, DraftVersion = me.Admin ? g.DraftId : null, Drafting = g.DraftId != null && g.Start > Now && g.Status is Stage.Open or Stage.Scheduled or Stage.Closed };
        }).ToList();
        var notices = await db.Notices.Where(x => x.MemberId == me.Id && x.At <= Now && x.Match.Status != Stage.Draft).Include(x => x.Match).OrderByDescending(x => x.At).Take(100).ToListAsync();
        var byGame = cards.ToDictionary(g => g.Id);
        var news = await db.Settings.Select(x => x.Announcement).SingleOrDefaultAsync();
        return new(c.Id, c.Name, c.Logo, string.Join(" ", new[] { news, c.Description }).Trim(), Person.Of(me), Local(Now), cards,
            notices.Where(x => CurrentReminder(x, byGame.GetValueOrDefault(x.MatchId))).Select(x => new Alert(x.Id, x.MatchId, x.Match.Title, x.Text, Local(x.At), x.Read)).ToList());
    }
    public async Task<FixtureForm> Form(int club, int id, string uid, bool duplicate)
    {
        var c = (await Access(club, uid, true)).Club;
        var now = Zone.Local(Now, c.Zone);
        if (id == 0)
        {
            var start = now.Date.AddDays(7).AddHours(17);
            return new() { ClubId = club, Venue = c.Venue, Capacity = c.Capacity, Start = start, End = start.AddMinutes(c.Minutes), Opens = now.AddMinutes(-1), Closes = start.AddHours(-12) };
        }
        var g = await db.Matches.SingleOrDefaultAsync(x => x.Id == id && x.ClubId == club) ?? throw new Rule("Unknown match.", 404);
        var days = duplicate ? Math.Max(1, (int)Math.Floor((now - Zone.Local(g.Start, c.Zone)).TotalDays / 7) + 1) * 7 : 0;
        DateTime Shift(DateTimeOffset t) => Zone.Local(t, c.Zone).AddDays(days);
        return new()
        {
            ClubId = club,
            Id = duplicate ? 0 : id,
            Title = g.Title,
            Info = g.Info,
            Instructions = g.Instructions,
            Venue = g.Venue,
            Address = g.Address,
            PlayersPerSide = g.PlayersPerSide,
            Capacity = g.Capacity,
            FromSeries = !duplicate && g.SeriesId != null,
            Weekly = !duplicate && g.NextWeek > 0,
            Start = Shift(g.Start),
            End = Shift(g.End),
            Opens = Shift(g.Opens),
            Closes = Shift(g.Closes),
            CancelBy = g.CancelBy is { } a ? Shift(a) : null,
            PromoteBy = g.PromoteBy is { } b ? Shift(b) : null,
            IsPublished = !duplicate && g.Status != Stage.Draft
        };
    }
    public async Task<int> Save(FixtureForm f, string uid, GameSave intent)
    {
        Match game = new() { ClubId = f.ClubId };
        await Manage(f.ClubId, uid, async actor =>
        {
            if (f.Id != 0) game = await Full.SingleOrDefaultAsync(x => x.Id == f.Id && x.ClubId == f.ClubId) ?? throw new Rule("Unknown game.", 404);
            else db.Matches.Add(game);
            DateTimeOffset Utc(DateTime t) => Zone.Utc(t, actor.Club.Zone);
            if (f.Start >= f.End || f.Opens >= f.Closes || f.Closes > f.Start || f.PromoteBy > f.Start || f.CancelBy > f.Start || f.Start.Year < 2000)
                throw new Rule("Check game times and deadlines. Registration must close by kickoff.");
            if (f.PlayersPerSide is not (null or 9 or 11)) throw new Rule("Choose 9v9, 11v11 or custom.");
            game.PlayersPerSide = f.PlayersPerSide;
            if (f.Capacity < 1 || f.Capacity < game.Entries.Count(x => x.Status == Place.Confirmed)) throw new Rule("Remove confirmed players before lowering capacity.");
            var fresh = game.Id == 0 || game.Status == Stage.Draft;
            if (!fresh && game.State(Now) is Stage.Completed or Stage.Cancelled)
                throw new Rule("Duplicate an archived game to create a new one.");
            if (!Enum.IsDefined(intent) || fresh == (intent == GameSave.Update))
                throw new Rule("This game has changed. Refresh before saving.");
            var status = intent switch
            {
                GameSave.Draft => Stage.Draft,
                GameSave.Publish => Stage.Scheduled,
                _ => game.DraftId != null ? Stage.Closed : game.Status
            };
            if (status != Stage.Draft && Utc(f.End) <= Now) throw new Rule("Choose an end time in the future.");
            var rescheduled = game.Start != Utc(f.Start);
            var resetReminder = rescheduled;
            var resetVoting = game.Closes != Utc(f.Closes) || game.Opens != Utc(f.Opens) || status == Stage.Closed;
            if (rescheduled)
                foreach (var player in game.Entries) player.ReconfirmedAt = null;
            game.Title = f.Title; game.Venue = f.Venue; game.Info = f.Info; game.Address = f.Address; game.Instructions = f.Instructions;
            game.Capacity = f.Capacity; game.Status = status; game.Start = Utc(f.Start); game.End = Utc(f.End); game.Opens = Utc(f.Opens); game.Closes = Utc(f.Closes);
            game.CancelBy = f.CancelBy is { } a ? Utc(a) : null;
            game.PromoteBy = f.PromoteBy is { } b ? Utc(b) : null;
            if (f.Weekly && (game.SeriesId != null || f.Start - f.Opens > TimeSpan.FromDays(90) || f.Start.Year > 9997))
                throw new Rule("Use an original game with signups within 90 days of kickoff.");
            game.NextWeek = f.Weekly ? Math.Max(1, game.NextWeek) : 0;
            Fill(game, actor);
            if (game.Id != 0) db.Notices.RemoveRange(await db.Notices.Where(x => x.MatchId == game.Id && ((x.Opening && x.At > Now) || (resetReminder && x.Reminder) || (resetVoting && x.Reminder && x.Text == VotingReminder))).ToListAsync());
            if (game.Status != Stage.Draft) await Broadcast(game, fresh ? "New game scheduled" : "Game details updated", true);
            Log(actor, $"{game.Title} · {game.State(Now)}");
            if (f.Weekly && status != Stage.Draft)
            {
                await db.SaveChangesAsync();
                await Extend(game, actor.Club.Zone);
            }
        });
        return game.Id;
    }
}
