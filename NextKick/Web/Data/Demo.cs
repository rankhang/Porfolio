namespace Web.Data;

public static class Demo
{
    public static bool Enabled(IWebHostEnvironment env, IConfiguration cfg) => env.IsDevelopment() && cfg.GetValue<bool>("Demo");
    public static bool IsSample(Player player) =>
        player.PasswordHash == null && player.Email == player.UserName &&
        System.Text.RegularExpressions.Regex.IsMatch(player.Email ?? "", @"\Asample(?:[0-9]|[1-3][0-9])@example\.invalid\z");

    public static async Task Seed(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<KickDb>();
        if (await db.Users.AnyAsync()) return;
        await using var tx = await db.Database.BeginTransactionAsync();
        var now = DateTimeOffset.UtcNow;
        var club = new Club { Name = "Orlando Viet Soccer", Venue = "Freedom Park", Description = "Bring a white shirt and a dark shirt so we can split teams quickly. Please arrive 15 minutes before kickoff." };
        string[] names = ["Alex Rivera", "Jordan Lee", "Marcus Cole", "Ana Cruz", "Ben Taylor", "Maya Patel", "Diego Silva", "Ari Stone", "Liam Reed", "Chloe King", "Mateo Ortiz", "Kai Jones", "Owen Park", "Ada Rossi", "Chris Woods", "Ali Bello", "Lee Miles", "Ryan Hall", "Sofia Moore", "Emil Khan", "Rui Costa", "Eli Green", "Sara Kim", "Theo Gray", "Luke Nair", "Jules Bell", "Tara Fox", "Pablo West", "Zoe Miles", "Leon Wilson", "Alma Diaz", "Jack Young", "Nico Long", "Lily Lin", "Bruno Perez", "Evan Scott", "Noah Ali", "Drew Ford", "Mia Jordan", "Ava Flores"];
        var all = names.Select((n, i) =>
        {
            var email = $"sample{i}@example.invalid";
            var p = new Player { UserName = email, NormalizedUserName = email.ToUpperInvariant(), Email = email, NormalizedEmail = email.ToUpperInvariant(), EmailConfirmed = true, First = n.Split(' ')[0], Last = n.Split(' ')[1], Display = n, SecurityStamp = Guid.NewGuid().ToString() };
            return new Member { Player = p, Club = club, Admin = i == 1 };
        }).ToList();
        db.Members.AddRange(all);
        await db.SaveChangesAsync();
        var local = Zone.Local(now, club.Zone);
        var sunday = local.Date.AddDays(7 - (int)local.DayOfWeek).AddHours(17);
        for (int i = -6; i <= 3; i++)
        {
            var start = Zone.Utc(i == 1 ? sunday.AddDays(3).AddHours(2) : sunday.AddDays(i > 1 ? (i - 1) * 7 : i * 7), club.Zone);
            if (i < 0 && start.AddHours(2) > now) continue;
            var g = new Match
            {
                Club = club,
                Title = i == 1 ? "Midweek Kickabout" : i == 2 ? "Sunday Scrimmage" : "Sunday Pickup",
                Venue = i == 1 ? "Renaissance Park" : i == 2 ? "Independence Park" : "Freedom Park",
                Address = i == 1 ? "1536 W Tyvola Rd, Charlotte, NC" : i == 2 ? "300 Hawthorne Ln, Charlotte, NC" : "1908 East Blvd, Charlotte, NC",
                Info = "Friendly pickup soccer for all skill levels.",
                Instructions = club.Description,
                Start = start,
                End = start.AddHours(2),
                Opens = i < 0 ? start.AddDays(-7) : i <= 1 ? now.AddDays(-5) : start.AddDays(-5),
                Closes = start.AddMinutes(-30),
                PromoteBy = start.AddHours(-2),
                Capacity = club.Capacity,
                Status = i < 0 ? Stage.Completed : Stage.Scheduled,
                Published = i <= 0
            };
            db.Matches.Add(g);
            if (i <= 0)
            {
                g.Teams = [Squad.DefaultSide(0, 14), Squad.DefaultSide(1, 14)];
            }
            int count = i < 0 ? 28 : i == 0 ? 26 : i == 1 ? 30 : 0;
            foreach (var m in all.Skip(i < 0 ? 0 : 1).Take(count))
            {
                var n = ++g.Sequence;
                g.Entries.Add(new()
                {
                    Member = m,
                    Number = n,
                    Status = n > 28 ? Place.Waitlisted : Place.Confirmed,
                    Attendance = i < 0 ? Presence.Attended : Presence.NotRecorded
                });
            }
            await db.SaveChangesAsync();
            if (i <= 0) foreach (var e in g.Entries) e.SquadId = g.Teams[(int)e.Number % 2].Id;
            if (i == 0 || i == 1) foreach (var m in all) db.Notices.Add(new() { Match = g, Member = m, Text = i == 0 ? "Registration is open" : "New game scheduled", At = now.AddHours(-1 - i * 24), Read = i != 0 });
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
}
