namespace Web.Services;

public partial class League
{
    // Generate through the later of four weeks from today and the next registration window.
    async Task Extend(Match source, string zone)
    {
        if (source.Status == Stage.Draft || source.NextWeek <= 0) return;
        var start = Zone.Local(source.Start, zone);
        var today = Zone.Local(Now, zone);
        var horizon = today.AddDays(28);
        if (start.AddDays(28) > horizon) horizon = start.AddDays(28);
        if (source.Start - source.Opens > TimeSpan.FromDays(28)) horizon = today.Add(source.Start - source.Opens);
        var occupied = await db.Matches.Where(g => g.ClubId == source.ClubId && g.Title == source.Title)
            .Select(g => g.Start).ToListAsync();
        source.NextWeek = Math.Max(source.NextWeek, (int)Math.Floor((today - start).TotalDays / 7));
        while (start.AddDays(7 * source.NextWeek) <= horizon)
        {
            int week = source.NextWeek++;
            DateTimeOffset Shift(DateTimeOffset date) => Zone.Utc(Zone.Local(date, zone).AddDays(week * 7), zone);
            var kickoff = Shift(source.Start);
            if (kickoff <= Now || occupied.Contains(kickoff) ||
                await db.Matches.AnyAsync(g => g.SeriesId == source.Id && g.Week == week)) continue;
            var game = new Match
            {
                SeriesId = source.Id,
                Week = week,
                ClubId = source.ClubId,
                Title = source.Title,
                Info = source.Info,
                Instructions = source.Instructions,
                Venue = source.Venue,
                Address = source.Address,
                PlayersPerSide = source.PlayersPerSide,
                Capacity = source.Capacity,
                Status = Stage.Scheduled,
                Start = kickoff,
                End = Shift(source.End),
                Opens = Shift(source.Opens),
                Closes = Shift(source.Closes),
                CancelBy = source.CancelBy is { } a ? Shift(a) : null,
                PromoteBy = source.PromoteBy is { } b ? Shift(b) : null
            };
            db.Matches.Add(game);
            await Broadcast(game, "New weekly game", true);
            db.Audits.Add(new() { ClubId = source.ClubId, Actor = "Calendar", Text = $"{game.Title} · {Zone.Local(kickoff, zone):yyyy-MM-dd}", At = Now });
        }
    }

    public async Task Renew(int id)
    {
        var club = await GroupOf(id);
        await Locked(club, async () =>
        {
            var seed = await db.Matches.Include(g => g.Club).SingleAsync(g => g.Id == id);
            if (seed.Club.Active) await Extend(seed, seed.Club.Zone);
        });
    }

    public async Task CalendarAction(int id, string uid, bool stop)
    {
        var club = await GroupOf(id);
        await Manage(club, uid, async actor =>
        {
            var game = await db.Matches.SingleAsync(g => g.Id == id && g.ClubId == club);
            if (stop)
            {
                game.NextWeek = 0;
                Log(actor, $"Stopped weekly schedule · {game.Title}");
                return;
            }
            if (game.Start <= Now || game.Status is Stage.Completed or Stage.Draft or Stage.Cancelled) throw new Rule("This game cannot be skipped.");
            game.Status = Stage.Cancelled;
            db.Notices.RemoveRange(await db.Notices.Where(n => n.MatchId == id && (n.At > Now || n.Reminder)).ToListAsync());
            await Broadcast(game, "Game cancelled");
            Log(actor, $"Skipped {game.Title} · {game.Start:u}");
        });
    }

    // Only show actionable reminders, while retaining sent notices for deduplication.
    const string VotingReminder = "Voting closes within 24 hours. Are you playing?";
    const string ConfirmReminder = "Still playing? Confirm your plans before kickoff.";
    const string KickoffReminder = "Kickoff is within two hours";

    static bool CurrentReminder(Notice notice, Card? game)
    {
        if (!notice.Reminder) return true;
        if (game == null) return false;
        return notice.Text switch
        {
            VotingReminder => game.Status == Stage.Open && game.Mine == null,
            ConfirmReminder => game.FinalDay && game.Mine is { Status: Place.Confirmed, Reconfirmed: false },
            KickoffReminder => game.FinalDay && game.Mine?.Status == Place.Confirmed,
            _ => true
        };
    }

    async Task Reminders(int club)
    {
        var now = Now;
        var soon = now.AddDays(1);
        var games = await db.Matches.Where(g => g.ClubId == club && g.Start > now &&
            (g.Start <= soon || g.Opens <= now && g.Closes > now && g.Closes <= soon)
            && g.Status != Stage.Cancelled && g.Status != Stage.Draft && g.Status != Stage.Completed).ToListAsync();
        foreach (var game in games)
        {
            var vote = game.State(now) == Stage.Open && game.Closes <= soon;
            var kickoff = game.Start <= now.AddHours(2);
            var entries = await db.Entries.Where(e => e.MatchId == game.Id && !e.Guest)
                .ToDictionaryAsync(e => e.MemberId);
            var sent = await db.Notices.Where(n => n.MatchId == game.Id && n.Reminder)
                .Select(n => new { n.MemberId, n.Text }).ToListAsync();
            var seen = sent.Select(n => (n.MemberId, n.Text)).ToHashSet();
            var members = await db.Members.Where(m => m.ClubId == club && m.Active).Select(m => m.Id).ToListAsync();
            foreach (var member in members)
            {
                var entry = entries.GetValueOrDefault(member);
                string? message = entry switch
                {
                    null when vote => VotingReminder,
                    { Status: Place.Confirmed } when kickoff => KickoffReminder,
                    { Status: Place.Confirmed, ReconfirmedAt: null } when game.Start <= soon => ConfirmReminder,
                    _ => null
                };
                if (message != null && !seen.Contains((member, message)))
                    db.Notices.Add(new() { MatchId = game.Id, MemberId = member, At = now, Reminder = true, Text = message });
            }
        }
    }
    public Task SendReminders(int club) => Locked(club, () => Reminders(club));
}

public class CalendarWorker(IServiceScopeFactory scopes, ILogger<CalendarWorker> log, TimeProvider clock, Community community) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        var next = DateTimeOffset.MinValue;
        while (!token.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<KickDb>();
                var now = clock.GetUtcNow();
                if (now >= next)
                {
                    foreach (var id in await db.Matches.Where(g => g.NextWeek > 0 && g.Status != Stage.Draft && g.Club.Active && g.ClubId == community.Id).Select(g => g.Id).ToListAsync(token))
                    {
                        try
                        {
                            await using var task = scopes.CreateAsyncScope();
                            await task.ServiceProvider.GetRequiredService<League>().Renew(id);
                        }
                        catch (Exception e) { log.LogError(e, "Unable to advance weekly game {Game}", id); }
                    }
                    next = now.AddHours(1);
                }
                var clubs = await db.Matches.Where(g => g.Start > now && (g.Start <= now.AddDays(1) || g.Opens <= now && g.Closes > now && g.Closes <= now.AddDays(1)) && g.Club.Active && g.ClubId == community.Id).Select(g => g.ClubId).Distinct().ToListAsync(token);
                foreach (var club in clubs) await scope.ServiceProvider.GetRequiredService<League>().SendReminders(club);
            }
            catch (Exception e) when (!token.IsCancellationRequested) { log.LogError(e, "Calendar will retry"); }
            await Task.Delay(TimeSpan.FromMinutes(1), token);
        }
    }
}
