using Web.Models;
using Web.Data;
using Web.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;

namespace Tests;

public class Registration
{
    static KickDb Db()
    {
        var cs = new SqlConnectionStringBuilder(Environment.GetEnvironmentVariable("NextKickTest") ?? throw new InvalidOperationException("Set NextKickTest to a test SQL Server connection."));
        if (!cs.InitialCatalog.EndsWith("Tests")) throw new InvalidOperationException("Use a database ending in Tests.");
        return new KickDb(new DbContextOptionsBuilder<KickDb>().UseSqlServer(cs.ConnectionString).Options);
    }
    static League Service(KickDb db) => new(db, TimeProvider.System);
    class Fixture
    {
        public Match Game = new()
        {
            Title = "Test",
            Venue = "Park",
            Club = new() { Name = "FC" },
            Capacity = 1,
            Start = DateTimeOffset.UtcNow.AddDays(2),
            End = DateTimeOffset.UtcNow.AddDays(2).AddHours(1),
            Opens = DateTimeOffset.UtcNow.AddDays(-1),
            Closes = DateTimeOffset.UtcNow.AddDays(1),
            Status = Stage.Open
        };
        public Member[] People = [];
        public string User(int i) => People[i].Player.Id;
        public async Task Change(int i, bool join = true)
        {
            await using var db = Db();
            await Service(db).Register(Game.Id, User(i), join);
        }
        public async Task<List<Entry>> List()
        {
            await using var db = Db();
            return await db.Entries.Where(x => x.MatchId == Game.Id).OrderBy(x => x.Number).ToListAsync();
        }
    }
    static async Task<Fixture> Make(Action<Match>? setup = null)
    {
        await using var db = Db();
        await db.Database.MigrateAsync();
        var f = new Fixture();
        setup?.Invoke(f.Game);
        f.People = Enumerable.Range(0, 5).Select(i => new Member { Player = new() { Display = $"Test {i}" }, Admin = i == 0, Club = f.Game.Club }).ToArray();
        db.Members.AddRange(f.People);
        db.Matches.Add(f.Game);
        await db.SaveChangesAsync();
        return f;
    }
    [Fact]
    public async Task OneCommunityPreservesRolesAndRemoval()
    {
        await using var db = Db();
        await db.Database.MigrateAsync();
        var site = new Community();
        await site.Initialize(db);
        var player = new Player { Display = "New player" };
        var organizer = new Player { Display = "Organizer" };
        db.Users.AddRange(player, organizer);
        await db.SaveChangesAsync();
        async Task Join()
        {
            await using var other = Db();
            await new League(other, TimeProvider.System, site).Enroll(player.Id);
        }
        await Task.WhenAll(Join(), Join());
        var league = new League(db, TimeProvider.System, site);
        var member = await db.Members.SingleAsync(x => x.ClubId == site.Id && x.PlayerId == player.Id);
        Assert.True(member.PendingApproval);
        Assert.Null(await league.Dashboard(player.Id, null));
        Assert.Null(await league.Dashboard(organizer.Id, null));
        if (!await db.Members.AnyAsync(m => m.ClubId == site.Id && m.Owner))
            await league.GrantOwner(organizer.Id);
        var owner = await db.Members.SingleAsync(m => m.ClubId == site.Id && m.Owner);
        await Assert.ThrowsAsync<Rule>(() => league.GrantOwner(player.Id));
        await league.Membership(site.Id, owner.PlayerId, member.Id, "Approve");
        Assert.False((await league.Dashboard(player.Id, null))!.Me.Admin);
        await league.Membership(site.Id, owner.PlayerId, member.Id, "Make admin");
        await Assert.ThrowsAsync<Rule>(() => league.Membership(site.Id, player.Id, owner.Id, "Remove"));
        await league.Membership(site.Id, owner.PlayerId, member.Id, "Make member");
        await league.Membership(site.Id, owner.PlayerId, member.Id, "Remove");
        await Join();
        Assert.Null(await league.Dashboard(player.Id, null));
        await Assert.ThrowsAsync<Rule>(() => league.Configure(new ClubForm(), organizer.Id));
        await Assert.ThrowsAsync<Rule>(() => league.Dashboard(player.Id, site.Id + 1));
    }

    [Fact]
    public async Task JoinDuplicateFullCancelAndRejoin()
    {
        var f = await Make();
        await f.Change(1); await f.Change(1); await f.Change(2); await f.Change(3);
        Assert.Equal(new[] { Place.Confirmed, Place.Waitlisted, Place.Waitlisted }, (await f.List()).Select(x => x.Status));
        await f.Change(2, false); await f.Change(2, true); await f.Change(1, false); await f.Change(1, false);
        var list = await f.List();
        Assert.Equal(Place.Cancelled, list[0].Status);
        Assert.Equal(f.People[3].Id, list.Single(x => x.Status == Place.Confirmed).MemberId);
        Assert.Equal(f.People[2].Id, list.Last().MemberId);
    }
    [Fact]
    public async Task LastSpot()
    {
        var f = await Make();
        await Task.WhenAll(f.Change(1), f.Change(2));
        Assert.Equal(new[] { Place.Confirmed, Place.Waitlisted }, (await f.List()).Select(x => x.Status));
    }
    [Fact]
    public async Task SimultaneousCancelAndJoin()
    {
        var f = await Make();
        await f.Change(1); await f.Change(2);
        await Task.WhenAll(f.Change(1, false), f.Change(3));
        Assert.Equal(f.People[2].Id, (await f.List()).Single(x => x.Status == Place.Confirmed).MemberId);
    }
    [Fact]
    public async Task LateRequiresOrganizer()
    {
        var f = await Make(g => g.PromoteBy = DateTimeOffset.UtcNow.AddHours(-1));
        await f.Change(1); await f.Change(2); await f.Change(1, false);
        Assert.DoesNotContain(await f.List(), x => x.Status == Place.Confirmed);
        await using var db = Db();
        await Service(db).Register(f.Game.Id, f.User(0), true, f.People[2].Id, true);
        Assert.Equal(Place.Confirmed, (await f.List()).Last().Status);
    }
    [Theory]
    [InlineData("early")]
    [InlineData("late")]
    [InlineData("cancelled")]
    [InlineData("completed")]
    public async Task Closed(string reason)
    {
        var f = await Make(g =>
        {
            if (reason == "early") g.Opens = DateTimeOffset.UtcNow.AddHours(1);
            if (reason == "late") g.Closes = DateTimeOffset.UtcNow.AddMinutes(-5);
            if (reason == "cancelled") g.Status = Stage.Cancelled;
            if (reason == "completed") g.Status = Stage.Completed;
        });
        await Assert.ThrowsAsync<Rule>(() => f.Change(1));
        Assert.Empty(await f.List());
    }
    [Fact]
    public async Task PrivateGroupsAndRoles()
    {
        var f = await Make(); var other = await Make();
        await using var db = Db();
        await Assert.ThrowsAsync<Rule>(() => Service(db).Register(f.Game.Id, other.User(0), true));
        await Assert.ThrowsAsync<Rule>(() => Service(db).Register(f.Game.Id, f.User(1), true, f.People[2].Id));
        await Assert.ThrowsAsync<Rule>(() => Service(db).Register(f.Game.Id, f.User(0), true, other.People[1].Id));
    }
    [Fact]
    public async Task ExpiredInvite()
    {
        var f = await Make();
        await using var db = Db();
        var token = await Service(db).Issue(f.Game.ClubId, f.User(0), 1);
        await db.Invites.Where(x => x.ClubId == f.Game.ClubId).ExecuteUpdateAsync(s => s.SetProperty(x => x.Expires, DateTimeOffset.UtcNow.AddHours(-1)));
        await Assert.ThrowsAsync<Rule>(() => Service(db).Accept(token, Guid.NewGuid().ToString()));
    }
    [Fact]
    public void Dst()
    {
        const string id = "America/New_York";
        Assert.Equal(22, Zone.Utc(new DateTime(2026, 1, 1, 17, 0, 0), id).Hour);
        Assert.Equal(21, Zone.Utc(new DateTime(2026, 7, 1, 17, 0, 0), id).Hour);
        Assert.Throws<Rule>(() => Zone.Utc(new DateTime(2026, 3, 8, 2, 30, 0), id));
        Assert.Throws<Rule>(() => Zone.Utc(new DateTime(2026, 11, 1, 1, 30, 0), id));
    }
    [Fact]
    public async Task CapacityAndExpansion()
    {
        var f = await Make(g => g.Capacity = 2);
        await f.Change(1); await f.Change(2); await f.Change(3);
        await using var db = Db();
        var league = Service(db);
        var form = await league.Form(f.Game.ClubId, f.Game.Id, f.User(0), false);
        form.Capacity = 1;
        await Assert.ThrowsAsync<Rule>(() => league.Save(form, f.User(0), GameSave.Update));
        await using var next = Db();
        form.Capacity = 3;
        await Service(next).Save(form, f.User(0), GameSave.Update);
        Assert.Equal(3, (await f.List()).Count(x => x.Status == Place.Confirmed));
    }
    [Fact]
    public async Task DeadlineBlocksPlayerButAllowsOrganizer()
    {
        var f = await Make(g => g.CancelBy = DateTimeOffset.UtcNow.AddMinutes(-1));
        await f.Change(1);
        await Assert.ThrowsAsync<Rule>(() => f.Change(1, false));
        await using var db = Db();
        await Service(db).Register(f.Game.Id, f.User(0), false, f.People[1].Id);
        Assert.Equal(Place.Cancelled, (await f.List()).Single().Status);
    }
    [Fact]
    public async Task OnlyNewGameFormsDefaultToTwelveHoursBeforeKickoff()
    {
        var f = await Make(g => g.Closes = g.Start.AddHours(-6));
        await using var db = Db();
        var league = Service(db);
        var create = await league.Form(f.Game.ClubId, 0, f.User(0), false);
        Assert.Equal(create.Start.AddHours(-12), create.Closes);
        var edit = await league.Form(f.Game.ClubId, f.Game.Id, f.User(0), false);
        Assert.Equal(edit.Start.AddHours(-6), edit.Closes);
    }

    [Fact]
    public async Task DuplicateHasIndependentRoster()
    {
        var f = await Make();
        await f.Change(1);
        await using var db = Db();
        var league = Service(db);
        var form = await league.Form(f.Game.ClubId, f.Game.Id, f.User(0), true);
        form.Title = "Next week";
        var copy = await league.Save(form, f.User(0), GameSave.Publish);
        Assert.NotEqual(copy, f.Game.Id);
        Assert.Empty(await db.Entries.Where(x => x.MatchId == copy).ToListAsync());
        Assert.Single(await f.List());
        Assert.Equal("Test", (await db.Matches.SingleAsync(x => x.Id == f.Game.Id)).Title);
    }
    [Fact]
    public async Task RemovingMemberFreesSpotAndRevokesAccess()
    {
        var f = await Make();
        await f.Change(1); await f.Change(2);
        await using var db = Db();
        await Service(db).Membership(f.Game.ClubId, f.User(0), f.People[1].Id, "Remove");
        await Assert.ThrowsAsync<Rule>(() => f.Change(1));
        Assert.Equal(f.People[2].Id, (await f.List()).Single(x => x.Status == Place.Confirmed).MemberId);
    }
    [Fact]
    public async Task RevokePreventsInviteAcceptance()
    {
        var f = await Make();
        await using var db = Db();
        var league = Service(db);
        var token = await league.Issue(f.Game.ClubId, f.User(0), 1);
        var id = await db.Invites.Where(x => x.ClubId == f.Game.ClubId).Select(x => x.Id).SingleAsync();
        await league.Revoke(f.Game.ClubId, f.User(0), id);
        await Assert.ThrowsAsync<Rule>(() => league.Accept(token, f.User(2)));
    }
    [Fact]
    public void GameStateFollowsScheduleWithoutChangingPrivateOrCancelledGames()
    {
        var g = new Fixture().Game;
        Assert.Equal(Stage.Scheduled, g.State(g.Opens.AddSeconds(-1)));
        Assert.Equal(Stage.Open, g.State(g.Opens));
        Assert.Equal(Stage.Closed, g.State(g.Closes));
        Assert.Equal(Stage.Live, g.State(g.Start));
        Assert.Equal(Stage.Completed, g.State(g.End));
        g.Status = Stage.Draft;
        Assert.Equal(Stage.Draft, g.State(g.End));
        g.Status = Stage.Cancelled;
        Assert.Equal(Stage.Cancelled, g.State(g.Start));
    }

    [Fact]
    public async Task WeeklyDraftIsPrivateUntilPublishedAndCannotBeHiddenAgain()
    {
        var f = await Make();
        await using var db = Db();
        var league = Service(db);
        var club = f.Game.ClubId;
        var organizer = f.User(0);
        var form = await league.Form(club, 0, organizer, false);
        form.Weekly = true;
        var id = await league.Save(form, organizer, GameSave.Draft);
        await league.Renew(id);
        Assert.False(await db.Matches.AnyAsync(g => g.SeriesId == id));
        Assert.False(await db.Notices.AnyAsync(n => n.MatchId == id));
        Assert.DoesNotContain((await league.Dashboard(f.User(1),club))!.Games, g => g.Id == id);
        form = await league.Form(club, id, organizer, false);
        Assert.True(form.Weekly);
        await league.Save(form, organizer, GameSave.Publish);
        Assert.Equal(4, await db.Matches.CountAsync(g => g.SeriesId == id));
        Assert.True(await db.Notices.AnyAsync(n => n.MatchId == id && n.MemberId == f.People[1].Id));
        await Assert.ThrowsAsync<Rule>(() => league.Save(form, organizer, GameSave.Draft));
        await Assert.ThrowsAsync<Rule>(() => league.Save(form, organizer, GameSave.Publish));
        await Assert.ThrowsAsync<Rule>(() => league.CalendarAction(id, f.User(1), false));
        await league.CalendarAction(id, organizer, false);
        Assert.Equal(Stage.Cancelled, (await db.Matches.FindAsync(id))!.Status);
        await Assert.ThrowsAsync<Rule>(() => league.Save(form, organizer, GameSave.Update));
    }

    [Fact]
    public async Task DraftStaysPrivate()
    {
        var f = await Make(g => g.Status = Stage.Draft);
        await using var db = Db();
        var league = Service(db);
        var board = await league.Dashboard(f.User(2), f.Game.ClubId);
        Assert.Empty(board!.Games);
        await Assert.ThrowsAsync<Rule>(() => f.Change(2));
    }
    [Fact]
    public async Task TeamLimitsAndPublication()
    {
        var f = await Make(g => g.Capacity = 2);
        await f.Change(1); await f.Change(2);
        async Task Write(string op)
        {
            await using var ctx = Db();
            await Service(ctx).Organize(f.Game.Id, f.User(0), op, f.People[1].Id, Presence.NotRecorded);
        }
        await Assert.ThrowsAsync<Rule>(() => Write("Add team"));
        await Assert.ThrowsAsync<Rule>(() => Write("Assign"));
        await using var db = Db();
        await Service(db).Tools(f.Game.Id, f.User(0), "Balance");
        Assert.All(await db.Squads.Where(t => t.MatchId == f.Game.Id).ToListAsync(), t => Assert.Equal(1, t.Limit));
        async Task<Card> Card() => (await Service(db).Dashboard(f.User(1), f.Game.ClubId))!.Games.Single();
        Assert.Empty((await Card()).Teams);
        var viewer = f.User(2);
        var player = f.People[1].Id;
        await Service(db).Tools(f.Game.Id, f.User(0), "Move", player, x: 33, y: 45);
        foreach (var published in new[] { false, true })
        {
            if (published) await Write("Publish");
            var card = (await Service(db).Dashboard(viewer, f.Game.ClubId, showFormations: true))!.Games.Single();
            Assert.Equal(published, card.Published);
            Assert.True(card.HasFormation);
            Assert.Equal(2, card.Teams.Count);
            Assert.Equal(33, card.Confirmed.Single(e => e.Person.Id == player).X);
            foreach (var action in new[] { "Move", "Pair", "Split" })
            {
                await using var ctx = Db();
                var error = await Assert.ThrowsAsync<Rule>(() => Service(ctx).Tools(f.Game.Id, viewer, action, player, x: 11, y: 22, partner: f.People[2].Id));
                Assert.Equal(403, error.Code);
            }
        }
        Assert.Equal(2, (await Card()).Teams.Count);
    }
    [Fact]
    public async Task GuestApprovalAndMemberRace()
    {
        var f = await Make(g => g.Capacity = 2);
        await f.Change(1);
        await using (var db = Db()) await Service(db).Guest(f.Game.Id, f.User(1), "Request", "Taylor");
        Assert.Contains(await f.List(), e => e.Status == Place.Pending);
        async Task Approve(int i)
        {
            await using var db = Db();
            await Service(db).Guest(f.Game.Id, f.User(i), "Approve", guestId: (await f.List()).Single(e => e.Guest).Id);
        }
        await Assert.ThrowsAsync<Rule>(() => Approve(1));
        await Task.WhenAll(Approve(0), f.Change(2));
        var list = await f.List();
        Assert.Equal(2, list.Count(e => e.Status == Place.Confirmed));
        Assert.Single(list, e => e.Status == Place.Waitlisted);
        await f.Change(1, false);
        list = await f.List();
        Assert.Equal(Place.Cancelled, list.Single(e => e.Guest).Status);
        Assert.Equal(f.People[2].Id, list.Single(e => e.Status == Place.Confirmed).MemberId);
    }
    [Fact]
    public async Task WeeklySkipAndStopAreDurable()
    {
        var f = await Make();
        await using var db = Db();
        var service = Service(db);
        var form = await service.Form(f.Game.ClubId, f.Game.Id, f.User(0), false);
        form.Weekly = true; form.PlayersPerSide = 9;
        await service.Save(form, f.User(0), GameSave.Update);
        var future = await db.Matches.Where(g => g.SeriesId == f.Game.Id).OrderBy(g => g.Start).ToListAsync();
        Assert.Equal(4, future.Count);
        Assert.All(future, m => Assert.Equal(9, m.PlayersPerSide));
        await service.CalendarAction(future[0].Id, f.User(0), false);
        await service.Renew(f.Game.Id);
        Assert.Equal(4, await db.Matches.CountAsync(g => g.SeriesId == f.Game.Id));
        Assert.Equal(Stage.Cancelled, future[0].Status);
        await service.CalendarAction(f.Game.Id, f.User(0), true);
        Assert.Equal(0, await db.Matches.Where(g => g.Id == f.Game.Id).Select(g => g.NextWeek).SingleAsync());
    }
    [Fact]
    public async Task RemindersArePrivateAndIdempotent()
    {
        var f = await Make(g => { g.Start = DateTimeOffset.UtcNow.AddHours(1); g.Closes = g.Start; });
        await f.Change(1); await f.Change(2);
        await using var db = Db();
        var league = Service(db);
        await league.SendReminders(f.Game.ClubId);
        await league.SendReminders(f.Game.ClubId);
        var messages = await db.Notices.Where(n => n.MatchId == f.Game.Id && n.Reminder).ToListAsync();
        Assert.Equal(4, messages.Count);
        Assert.Equal(f.People[1].Id, Assert.Single(messages, n => n.Text.Contains("Kickoff")).MemberId);
        Assert.DoesNotContain(messages, n => n.MemberId == f.People[2].Id);
        Assert.Equal(3, messages.Count(n => n.Text.StartsWith("Voting")));
    }
    [Fact]
    public async Task EvenTeamsCoordinatesAndPrivacy()
    {
        var f = await Make(g => g.Capacity = 4);
        for (int i = 1; i <= 4; i++) await f.Change(i);
        await using var db = Db();
        var league = Service(db);
        var admin = f.User(0); var id = f.Game.Id; var first = f.People[1].Id;
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, admin, "Cost"));
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, admin, "Payment", first));
        await league.Tools(id, admin, "Skill", first, skill: 5);
        await league.Tools(id, admin, "Balance");
        var card = (await league.Dashboard(admin, f.Game.ClubId))!.Games.Single();
        Assert.Equal(new[] { ("Red", "#dc2626"), ("Blue", "#3563d6") }, card.Teams.Select(t => (t.Name, t.Color)));
        Assert.Equal(2, card.Teams.Count);
        Assert.All(card.Teams, t => Assert.Equal(2, card.Confirmed.Count(s => s.Team == t.Id)));
        await league.Tools(id, admin, "Move", first, x: 20, y: 50);
        Assert.Equal(20, (await db.Entries.SingleAsync(e => e.MatchId == id && e.MemberId == first)).X);
        var other = (await league.Dashboard(f.User(2), f.Game.ClubId))!.Games.Single();
        Assert.All(other.Confirmed, s => { Assert.Equal(3, s.Skill); Assert.Null(s.Team); });
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(2), "Skill", first, skill: 2));
    }
    [Fact]
    public void WeatherUsesActualKickoffHour()
    {
        using var doc = System.Text.Json.JsonDocument.Parse("""[{"startTime":"2026-12-12T16:00:00-05:00","endTime":"2026-12-12T17:00:00-05:00","temperature":76,"probabilityOfPrecipitation":{"value":20}}]""");
        var start = DateTimeOffset.Parse("2026-12-12T21:00:00Z");
        Assert.Equal(new Outlook(76, 20), Forecast.Read(doc.RootElement, start));
        Assert.Null(Forecast.Read(doc.RootElement, start.AddHours(1)));
    }
    [Fact]
    public async Task CaptainOnlyEditsOwnDraft()
    {
        var f = await Make(g => g.Capacity = 4);
        for (int i = 1; i <= 4; i++) await f.Change(i);
        await using var db = Db();
        var league = Service(db);
        var admin = f.User(0); var id = f.Game.Id;
        var captain = f.People[1].Id;
        await league.Tools(id, admin, "Balance");
        var entries = await f.List();
        var team = entries.Single(e => e.MemberId == captain).SquadId!.Value;
        var mate = entries.Single(e => e.MemberId != captain && e.SquadId == team).MemberId;
        var rival = entries.First(e => e.SquadId != team).MemberId;
        await Assert.ThrowsAsync<Rule>(() => league.Captain(id, admin, team, rival));
        await Assert.ThrowsAsync<Rule>(() => league.Captain(id, f.User(1), team, captain));
        await league.Captain(id, admin, team, captain);
        await league.Tools(id, f.User(1), "Move", mate, x: 31, y: 43);
        await league.Tools(id, f.User(1), "Pair", mate, partner: captain);
        var card = (await league.Dashboard(f.User(1), f.Game.ClubId))!.Games.Single();
        Assert.True(card.IsCaptain);
        Assert.Equal(team, Assert.Single(card.Teams).Id);
        Assert.Equal(31, card.Confirmed.Single(e => e.Person.Id == mate).X);
        Assert.Equal(captain, card.Confirmed.Single(e => e.Person.Id == mate).SharesWith);
        var view = (await league.Dashboard(f.User(2), f.Game.ClubId, showFormations: true))!.Games.Single();
        Assert.Equal(2, view.Teams.Count);
        Assert.Equal(captain, view.Confirmed.Single(e => e.Person.Id == mate).SharesWith);
        Assert.Null(card.Confirmed.Single(e => e.Person.Id == rival).Team);
        Assert.Empty((await league.Dashboard(f.User(2), f.Game.ClubId))!.Games.Single().Teams);
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(1), "Move", rival));
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(1), "Pair", rival, partner: captain));
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(1), "Balance"));
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, admin, "Pair", captain, partner: mate));
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, admin, "Move", mate, x: 70, y: 50));
        await league.Tools(id, f.User(1), "Split", mate, partner: captain);
        Assert.Null((await f.List()).Single(e => e.MemberId == mate).SharesWith);
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(1), "Pair", mate, partner: rival));
        await league.Captain(id, admin, team, mate);
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(1), "Move", captain));
        await league.Captain(id, admin, team, null);
        Assert.Null((await db.Squads.FindAsync(team))!.CaptainId);
    }

    [Fact]
    public async Task CaptainStaysOnRebalanceAndLosesAccessWhenLeaving()
    {
        var f = await Make(g => g.Capacity = 4);
        for (int i = 1; i <= 4; i++) await f.Change(i);
        await using var db = Db();
        var league = Service(db);
        var admin = f.User(0); var id = f.Game.Id; var captain = f.People[1].Id;
        await league.Tools(id, admin, "Balance");
        var team = (await f.List()).First().SquadId!.Value;
        await league.Captain(id, admin, team, captain);
        await league.Tools(id, admin, "Balance");
        Assert.Equal(team, (await f.List()).First().SquadId);
        var sub = (await f.List()).Single(e => e.SquadId == team && e.MemberId != captain);
        await league.Tools(id, admin, "Pair", sub.PlayerKey, partner: captain);
        await f.Change(1, false);
        Assert.Null((await f.List()).Single(e => e.Id == sub.Id).SharesWith);
        await using var fresh = Db();
        Assert.Null((await fresh.Squads.FindAsync(team))!.CaptainId);
        var mate = (await f.List()).Single(e => e.SquadId == team).MemberId;
        await Assert.ThrowsAsync<Rule>(() => Service(fresh).Tools(id, f.User(1), "Move", mate));
    }

    [Fact]
    public async Task MultipleGuestsHaveIndependentSpots()
    {
        var f = await Make(g => g.Capacity = 3);
        await f.Change(1);
        await using var db = Db();
        var league = Service(db);
        var id = f.Game.Id;
        var host = f.User(1);
        var admin = f.User(0);
        await league.Guest(id, host, "Request", "An\r\n Bao \nChi");
        await league.Guest(id, host, "Request", "Minh");
        await Assert.ThrowsAsync<Rule>(() => league.Guest(id, host, "Request", "an"));
        var guests = (await f.List()).Where(e => e.Guest).ToList();
        Assert.Equal(4, guests.Count);
        Assert.Equal(4, guests.Select(e => e.PlayerKey).Distinct().Count());
        await Assert.ThrowsAsync<Rule>(() => league.Guest(id, f.User(2), "Withdraw", guestId: guests[0].Id));
        foreach (var g in guests.Take(3)) await league.Guest(id, admin, "Approve", guestId: g.Id);
        var card = (await league.Dashboard(host, f.Game.ClubId))!.Games.Single();
        Assert.Equal(Place.Waitlisted, card.Guests.Single(e => e.Person.Id == guests[2].PlayerKey).Status);
        await league.Guest(id, host, "Withdraw", guestId: guests[0].Id);
        Assert.Equal(Place.Confirmed, (await f.List()).Single(e => e.Id == guests[2].Id).Status);
        await league.Register(id, admin, false, guests[2].PlayerKey);
        Assert.Equal(Place.Confirmed, (await f.List()).Single(e => e.Id == guests[1].Id).Status);
        await league.Register(id, host, false);
        Assert.All(await f.List(), e => Assert.Equal(Place.Cancelled, e.Status));
    }

    [Fact]
    public async Task DraftSerializesPicksAndRejectsStaleTurns()
    {
        var f = await Make(g => g.Capacity = 6);
        for (int i = 0; i < 5; i++) await f.Change(i);
        var id = f.Game.Id;
        int Key(int i) => f.People[i].Id;
        await using var db = Db();
        var league = Service(db);
        await Assert.ThrowsAsync<Rule>(() => league.StartDraft(id, f.User(1), Key(1), Key(2)));
        await Assert.ThrowsAsync<Rule>(() => league.StartDraft(id, f.User(0), Key(1), Key(1)));
        await league.StartDraft(id, f.User(0), Key(1), Key(2));
        var start = await league.Room(id, f.User(1));
        Assert.Equal(new[] { ("Red", "#dc2626"), ("Blue", "#3563d6") }, start.Sides.Select(t => (t.Name, t.Color)));
        Assert.Equal(3, start.Pool.Count());
        Assert.True(start.CanPick);
        await Assert.ThrowsAsync<Rule>(() => league.Tools(id, f.User(0), "Balance"));
        async Task<bool> Try(int actor, Guid turn, int player)
        {
            await using var ctx = Db();
            try { await Service(ctx).Pick(id, f.User(actor), turn, Key(player)); return true; }
            catch (Rule) { return false; }
        }
        var token = start.Turn!.Value;
        Assert.False(await Try(0, token, 3));
        Assert.False(await Try(2, token, 3));
        Assert.False(await Try(1, token, 2));
        var race = await Task.WhenAll(Try(1, token, 3), Try(1, token, 4));
        Assert.Single(race, ok => ok);
        var second = await league.Room(id, f.User(2));
        Assert.True(second.CanPick);
        Assert.False(await Try(1, second.Turn!.Value, 0));
        Assert.False(await Try(2, second.Turn.Value, race[0] ? 3 : 4));
        Assert.True(await Try(2, second.Turn.Value, 0));
        var last = await league.Room(id, f.User(1));
        Assert.False(await Try(1, token, race[0] ? 4 : 3));
        Assert.True(await Try(1, last.Turn!.Value, race[0] ? 4 : 3));
        var done = await league.Room(id, f.User(2));
        Assert.False(done.CanPick);
        Assert.Empty(done.Pool);
        Assert.Equal(3, done.Picks);
    }

    [Fact]
    public async Task DraftClosesVotingAndCaptainReplacementPreservesTurn()
    {
        var f = await Make(g => g.Capacity = 4);
        for (int i = 1; i <= 3; i++) await f.Change(i);
        await using var db = Db();
        var league = Service(db);
        var id = f.Game.Id;
        await league.StartDraft(id, f.User(0), f.People[1].Id, f.People[2].Id);
        var start = await league.Room(id, f.User(1));
        await league.Pick(id, f.User(1), start.Turn!.Value, f.People[3].Id);
        await Assert.ThrowsAsync<Rule>(() => f.Change(4));
        var second = await league.Room(id, f.User(2));
        Assert.Empty(second.Pool);
        Assert.False(second.CanPick);
        await f.Change(1, false);
        await using var fresh = Db();
        var service = Service(fresh);
        Assert.True((await service.Room(id, f.User(2))).Paused);
        await service.ReplaceCaptain(id, f.User(0), start.Current.Id, f.People[3].Id);
        Assert.False((await service.Room(id, f.User(2))).Paused);
    }

    [Fact]
    public async Task BalancingOneGamePreservesOtherGamesPicksAndFormation()
    {
        var f = await Make(g => g.Capacity = 5);
        for (int i = 0; i < 5; i++) await f.Change(i);
        await using var db = Db();
        var service = Service(db);
        var admin = f.User(0);
        var first = f.Game.Id;
        var other = new Match
        {
            ClubId = f.Game.ClubId, Title = f.Game.Title, Venue = f.Game.Venue,
            Start = f.Game.Start.AddDays(7), End = f.Game.End.AddDays(7),
            Opens = f.Game.Opens, Closes = f.Game.Closes, Capacity = 4, Status = Stage.Open
        };
        db.Matches.Add(other);
        await db.SaveChangesAsync();
        for (int i = 0; i < 5; i++) await service.Register(other.Id, f.User(i), true);
        int Key(int i) => f.People[i].Id;
        await service.StartDraft(first, admin, Key(1), Key(2));
        var a = await service.Room(first, f.User(1));
        await service.Pick(first, f.User(1), a.Turn!.Value, Key(3));
        await service.Tools(first, f.User(1), "Move", Key(3), x: 17, y: 48);
        var saved = await service.Room(first, f.User(2));
        await service.StartDraft(other.Id, admin, Key(2), Key(1));
        var b = await service.Room(other.Id, f.User(2));
        await service.Pick(other.Id, f.User(2), b.Turn!.Value, Key(3));
        await Assert.ThrowsAsync<Rule>(() => service.Tools(other.Id, admin, "Balance", draft: b.Turn));
        var current = await service.Room(other.Id, admin);
        await Assert.ThrowsAsync<Rule>(() => service.Tools(other.Id, f.User(2), "Balance", draft: current.Turn));
        await service.Tools(other.Id, admin, "Balance", draft: current.Turn, teamCount: 2);
        await Assert.ThrowsAsync<Rule>(() => service.Pick(other.Id, f.User(1), current.Turn!.Value, Key(0)));
        var board = (await service.Dashboard(admin, f.Game.ClubId))!;
        var balanced = board.Games.Single(g => g.Id == other.Id);
        Assert.False(balanced.Drafting);
        Assert.False(balanced.Published);
        Assert.Equal(2, balanced.Teams.Count);
        Assert.All(balanced.Teams, t => Assert.Equal(2, balanced.Confirmed.Count(p => p.Team == t.Id)));
        Assert.Null(Assert.Single(balanced.Waiting).Team);
        Assert.All(balanced.Confirmed, p => Assert.Null(p.X));
        var untouched = board.Games.Single(g => g.Id == first);
        Assert.Equal(saved.Turn, untouched.DraftVersion);
        Assert.Equal(17, untouched.Confirmed.Single(p => p.Person.Id == Key(3)).X);
        Assert.Equal(2, untouched.Confirmed.Count(p => p.Team == null));
        Assert.True((await service.Room(first, f.User(2))).CanPick);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(3)]
    public async Task AutoBalanceAlwaysCreatesTwoEvenSides(int teamCount)
    {
        var f = await Make(g => g.Capacity = 5);
        for (int i = 0; i < 5; i++) await f.Change(i);
        await using var db = Db();
        var service = Service(db);
        var id = f.Game.Id;
        var admin = f.User(0);
        // Simulate a legacy game with manually created teams.
        var legacy = Enumerable.Range(0, teamCount).Select(i => new Squad
            { MatchId = id, Name = $"Team {i}", Color = "#334455", Limit = 1 }).ToList();
        db.Squads.AddRange(legacy);
        var entry = await db.Entries.SingleAsync(e => e.MatchId == id && e.MemberId == f.People[1].Id);
        entry.Squad = legacy.Last();
        await db.SaveChangesAsync();
        await service.Tools(id, admin, "Balance", teamCount: teamCount);
        var game = (await service.Dashboard(admin, f.Game.ClubId))!.Games.Single();
        Assert.Equal(2, game.Teams.Count);
        Assert.Equal(new[] { 2, 3 }, game.Teams.Select(t => game.Confirmed.Count(p => p.Team == t.Id)).Order().ToArray());
    }

    [Fact]
    public async Task DraftAfterBalancingRetainsBothCaptainsOnTheirOriginalTeams()
    {
        var f = await Make(g => g.Capacity = 4);
        for (int i = 1; i <= 4; i++) await f.Change(i);
        var id = f.Game.Id;
        var admin = f.User(0);
        await using var db = Db();
        var service = Service(db);
        await service.Tools(id, admin, "Balance");
        var players = await f.List();
        var captains = players.GroupBy(p => p.SquadId).OrderBy(g => g.Key).Select(g => g.First().MemberId).ToList();
        await using var fresh = Db();
        await Service(fresh).StartDraft(id, admin, captains[0], captains[1]);
        var draft = await service.Room(id, admin);
        Assert.Equal(2, draft.Pool.Count());
        Assert.All(draft.Sides, side => Assert.Contains(draft.Players,
            p => p.Team == side.Id && p.Person.Id == side.CaptainId));
    }

    [Fact]
    public async Task PollNoNeverUsesASpotAndChangingVoteRespectsTheQueue()
    {
        var f = await Make();
        async Task No(int i)
        {
            await using var db = Db();
            await Service(db).Register(f.Game.Id, f.User(i), false, decline: true);
        }
        await No(1);
        await No(1);
        Assert.Equal(Place.Declined, Assert.Single(await f.List()).Status);
        await f.Change(2);
        await f.Change(1);
        Assert.Equal(Place.Waitlisted, (await f.List()).Last().Status);
        await No(2);
        await using var db = Db();
        var game = (await Service(db).Dashboard(f.User(0), f.Game.ClubId))!.Games.Single();
        Assert.Equal(f.People[1].Id, Assert.Single(game.Confirmed).Person.Id);
        Assert.Equal(f.People[2].Id, Assert.Single(game.Declined).Person.Id);
        Assert.Empty(game.Waiting);
        Assert.Equal(0, game.Free);
    }
    [Fact]
    public async Task AdminMayReviewMembersButOnlyOwnerCanChangeAdminRoles()
    {
        var f = await Make();
        await using var db = Db();
        var league = Service(db);
        var club = f.Game.ClubId;
        var owner = f.User(0);
        var admin = f.User(1);
        var target = f.People[2].Id;
        (await league.Access(club, owner)).Owner = true;
        var applicant = await league.Access(club, f.User(2));
        applicant.Active = false;
        applicant.PendingApproval = true;
        await db.SaveChangesAsync();
        await league.Membership(club, owner, f.People[1].Id, "Make admin");
        await league.Membership(club, admin, target, "Approve");
        await Assert.ThrowsAsync<Rule>(() => league.Membership(club, admin, target, "Make admin"));
        await league.Membership(club, owner, target, "Make admin");
        await Assert.ThrowsAsync<Rule>(() => league.Membership(club, admin, target, "Make member"));
        await Assert.ThrowsAsync<Rule>(() => league.Membership(club, admin, target, "Remove"));
        await Assert.ThrowsAsync<Rule>(() => league.Membership(club, admin, f.People[0].Id, "Make member"));
        await league.Membership(club, owner, target, "Make member");
        await league.Membership(club, admin, target, "Remove");
        await Assert.ThrowsAsync<Rule>(() => league.Access(club, f.User(2)));
    }

    [Fact]
    public async Task ReconfirmationDoesNotRecordAttendanceAndLateWithdrawalIsPrivate()
    {
        var f = await Make();
        await f.Change(1);
        await f.Change(2);
        await using var db = Db();
        var league = Service(db);
        var id = f.Game.Id;
        await Assert.ThrowsAsync<Rule>(() => league.Reconfirm(id, f.User(1)));
        var game = await db.Matches.SingleAsync(g => g.Id == id);
        game.Start = league.Now.AddMinutes(10);
        game.End = game.Start.AddHours(2);
        game.Closes = league.Now.AddMinutes(5);
        await db.SaveChangesAsync();
        await Assert.ThrowsAsync<Rule>(() => league.Reconfirm(id, f.User(2)));
        await league.Reconfirm(id, f.User(1));
        await league.Reconfirm(id, f.User(1));
        var registered = (await f.List())[0];
        Assert.NotNull(registered.ReconfirmedAt);
        Assert.Equal(Presence.NotRecorded, registered.Attendance);
        await league.Register(id, f.User(1), false, decline:true);
        var cancelled = (await f.List())[0];
        Assert.Null(cancelled.ReconfirmedAt);
        Assert.NotNull(cancelled.LateCancelledAt);
        Assert.Equal(Place.Confirmed,(await f.List())[1].Status);
        async Task<Spot> Read(int who) => (await league.Dashboard(f.User(who), f.Game.ClubId))!.Games.Single().Declined.Single();
        Assert.True((await Read(0)).LateCancellation);
        Assert.True((await Read(1)).LateCancellation);
        Assert.False((await Read(2)).LateCancellation);
    }

    [Fact]
    public async Task RemindersRespectVotesAndReconfirmation()
    {
        var f = await Make(g => {
            g.Start = DateTimeOffset.UtcNow.AddHours(18);
            g.Closes = g.Start.AddHours(-5);
            g.Capacity = 2;
        });
        await f.Change(1);
        await f.Change(2);
        await using var db = Db();
        var league = Service(db);
        await league.Register(f.Game.Id, f.User(3), false, decline:true);
        await league.Reconfirm(f.Game.Id, f.User(1));
        await league.SendReminders(f.Game.ClubId);
        await league.SendReminders(f.Game.ClubId);
        var notices = await db.Notices.Where(n => n.MatchId==f.Game.Id && n.Reminder).ToListAsync();
        Assert.Equal(3, notices.Count);
        Assert.Equal(f.People[2].Id, Assert.Single(notices, n => n.Text.StartsWith("Still")).MemberId);
        Assert.DoesNotContain(notices, n => n.MemberId == f.People[1].Id || n.MemberId == f.People[3].Id);
        await league.Reconfirm(f.Game.Id, f.User(2));
        Assert.DoesNotContain((await league.Dashboard(f.User(2),f.Game.ClubId))!.Alerts, a => a.Text.StartsWith("Still"));
        await league.Register(f.Game.Id, f.User(0), false, f.People[1].Id);
        await league.Register(f.Game.Id, f.User(0), false, f.People[2].Id, reportedLate:true);
        var roster = await f.List();
        Assert.Null(roster.Single(e=>e.MemberId==f.People[1].Id).LateCancelledAt);
        Assert.NotNull(roster.Single(e=>e.MemberId==f.People[2].Id).LateCancelledAt);
    }

    [Fact]
    public async Task PresetsRespectTeamRolesFieldSizeAndSharedSpots()
    {
        var f = await Make(g => { g.Capacity = 4; g.PlayersPerSide = 9; });
        for (int i = 1; i <= 4; i++) await f.Change(i);
        await using var db = Db();
        var league = Service(db);
        var id = f.Game.Id;
        await league.Tools(id, f.User(0), "Balance");
        var entries = await f.List();
        var captain = f.People[1].Id;
        var side = entries.Single(e => e.PlayerKey == captain).SquadId!.Value;
        var other = entries.First(e => e.SquadId != side).SquadId!.Value;
        await league.Captain(id, f.User(0), side, captain);
        await Assert.ThrowsAsync<Rule>(() => league.Layout(id, f.User(1), other, "3-3-2", null));
        await Assert.ThrowsAsync<Rule>(() => league.Layout(id, f.User(1), side, "4-3-3", null));
        await Assert.ThrowsAsync<Rule>(() => league.Layout(id, f.User(1), side, null, "White"));
        await league.Layout(id, f.User(0), side, null, "White");
        await Assert.ThrowsAsync<Rule>(() => league.Layout(id, f.User(0), other, null, "White"));
        await league.Layout(id, f.User(1), side, "3-3-2", null);
        Assert.All((await f.List()).Where(e => e.SquadId == side), e => Assert.InRange(e.X!.Value, 1, 99));
        Assert.Equal("White", (await league.Dashboard(f.User(1), f.Game.ClubId))!.Games.Single().MyJersey);
        var mate = entries.Single(e => e.SquadId == side && e.PlayerKey != captain);
        await league.Tools(id, f.User(1), "Pair", mate.PlayerKey, partner: captain);
        await league.Layout(id, f.User(1), side, "3-2-3", null);
        Assert.Equal(captain,(await f.List()).Single(e => e.PlayerKey == mate.PlayerKey).SharesWith);
    }

    [Fact]
    public async Task ScoresAndVotingAreLimitedToTheGameAndOneBallot()
    {
        var f = await Make(g => g.Capacity = 4);
        for (int i = 1; i <= 4; i++) await f.Change(i);
        await using var db = Db();
        var league = Service(db);
        var id = f.Game.Id;
        await league.Tools(id, f.User(0), "Balance");
        var game = await league.Full.SingleAsync(g => g.Id == id);
        var scores = game.Teams.ToDictionary(t => t.Id, t => 2);
        var first = f.People[1].Id;
        await Assert.ThrowsAsync<Rule>(() => league.Result(id, f.User(0), scores, [], []));
        game.Start = league.Now.AddHours(-4);
        game.End = league.Now.AddHours(-2);
        game.Closes = game.Start.AddMinutes(-20);
        await db.SaveChangesAsync();
        await Assert.ThrowsAsync<Rule>(() => league.Result(id, f.User(1), scores, [], []));
        await Assert.ThrowsAsync<Rule>(() => league.Result(id, f.User(0), scores, new() { [first]=3 }, []));
        await league.Result(id, f.User(0), scores, new() { [first]=1 }, new() { [first]=1 });
        await Assert.ThrowsAsync<Rule>(() => league.Vote(id, f.User(0), first));
        await Assert.ThrowsAsync<Rule>(() => league.Vote(id, f.User(1), first));
        await Assert.ThrowsAsync<Rule>(() => league.Vote(id, f.User(1), -999999));
        await league.Vote(id, f.User(1), f.People[2].Id);
        await league.Vote(id, f.User(1), f.People[3].Id);
        var card = (await league.Dashboard(f.User(2), f.Game.ClubId))!.Games.Single();
        Assert.True(card.ResultPosted);
        Assert.Equal(1, card.Confirmed.Single(p => p.Person.Id == first).Goals);
        Assert.Null(card.MyVote);
        Assert.Equal(1, Assert.Single(card.Votes).Value);
        Assert.Equal(f.People[3].Id, Assert.Single(card.Votes).Key);
    }
}
