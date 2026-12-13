namespace Web.Controllers;

[Authorize]
public class DeskController(League league, KickDb db, SignInManager<Player> sign, IWebHostEnvironment env, IConfiguration config) : Controller
{
    string Uid => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    [AllowAnonymous]
    public async Task<IActionResult> Faq()
    {
        ViewData["Title"] = "FAQ";
        if (User.Identity?.IsAuthenticated == true)
            ViewData["Board"] = await league.Dashboard(Uid, null);
        return View();
    }

    async Task<IActionResult> Page(int? club, string view, int? game = null)
    {
        var board = await league.Dashboard(Uid, club);
        if (board == null)
        {
            ViewData["Pending"] = await db.Members.AnyAsync(m => m.PlayerId == Uid && m.PendingApproval);
            return View("Start");
        }
        ViewData["Board"] = board;
        ViewData["Page"] = view;
        if (game != null)
        {
            var card = board.Games.Find(g => g.Id == game) ?? throw new Rule("Game unavailable.", 404);
            return View(view, card);
        }
        return View(view, board);
    }
    [AllowAnonymous]
    public async Task<IActionResult> Index(int? club)
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            if (Demo.Enabled(env, config) && !Request.Cookies.ContainsKey("demo-seen") && await DemoLogin(false)) return RedirectToAction("Index");
            return View("Start");
        }
        return await Page(club, "Index");
    }
    async Task<bool> DemoLogin(bool admin)
    {
        if (!Demo.Enabled(env, config)) return false;
        if (User.Identity?.IsAuthenticated == true && !Demo.IsSample(await db.Users.SingleAsync(p => p.Id == Uid))) return false;
        var p = await db.Users.SingleOrDefaultAsync(x => x.Email == (admin ? "sample1@example.invalid" : "sample0@example.invalid") && x.PasswordHash == null);
        if (p == null) return false;
        Response.Cookies.Append("demo-seen", "1", new CookieOptions { HttpOnly = true, SameSite = SameSiteMode.Lax });
        await sign.SignInAsync(p, false);
        return true;
    }
    [HttpPost, AllowAnonymous]
    public async Task<IActionResult> Switch(bool admin) => await DemoLogin(admin) ? RedirectToAction("Index") : NotFound();

    [HttpPost]
    public async Task<IActionResult> DemoCaptain(int id, int captain)
    {
        if (!Demo.Enabled(env, config) || !Demo.IsSample(await db.Users.SingleAsync(p => p.Id == Uid))) return NotFound();
        var room = await league.Room(id, Uid);
        if (room.Turn == null || !room.DemoCaptains.Any(c => c.Id == captain)) return NotFound();
        var member = await db.Members.Include(m => m.Player)
            .SingleOrDefaultAsync(m => m.ClubId == room.Club && m.Id == captain && m.Active);
        if (member == null || !Demo.IsSample(member.Player)) return NotFound();
        await sign.SignInAsync(member.Player, false);
        return RedirectToAction("Room", "Draft", new { id });
    }
    public Task<IActionResult> Games(int? club) => Page(club, "Games");
    public async Task<IActionResult> Teams(int? club, int? game)
    {
        var board = await league.Dashboard(Uid, club, showFormations: true);
        if (board == null) return NotFound();
        var selected = game.HasValue ? board.Upcoming.FirstOrDefault(g => g.Id == game)
            : board.Upcoming.FirstOrDefault(g => g.IsCaptain) ?? board.Upcoming.FirstOrDefault();
        if (game.HasValue && selected == null)
        {
            if (!board.Games.Any(g => g.Id == game)) return NotFound();
            return RedirectToAction("Game", new { id = game.Value });
        }
        ViewData["Board"] = board;
        ViewData["Page"] = "Teams";
        ViewData["Selected"] = selected;
        return View(board);
    }
    public Task<IActionResult> Inbox(int? club) => Page(club, "Inbox");
    public async Task<IActionResult> Game(int id) => await Page(await league.GroupOf(id), "Game", id);
    [HttpPost]
    public async Task<IActionResult> Read(int club)
    {
        var me = await league.Access(club, Uid);
        await db.Notices.Where(n => n.MemberId == me.Id && n.At <= league.Now).ExecuteUpdateAsync(s => s.SetProperty(x => x.Read, true));
        return RedirectToAction("Inbox", new { club });
    }
    [HttpPost]
    public async Task<IActionResult> Register(int id, [Microsoft.AspNetCore.Mvc.ModelBinding.BindRequired] bool join, bool home, bool decline = false)
    {
        if (!ModelState.IsValid) return BadRequest();
        await league.Register(id, Uid, join, decline: decline);
        var club = await league.GroupOf(id);
        var board = (await league.Dashboard(Uid, club))!;
        var card = board.Games.Single(g => g.Id == id);
        var msg = card.Mine?.Status switch { Place.Declined => "You voted no.", Place.Confirmed => "Your spot is confirmed.", Place.Waitlisted => "You joined the waiting list.", _ => "Registration cancelled." };
        if (Request.Headers["X-NextKick"] == "1")
        {
            ViewData["Board"] = board;
            Response.Headers["X-Result"] = msg;
            Response.Headers["X-Unread"] = board.Alerts.Any(a => !a.Read) ? "1" : "0";
            return PartialView(home ? "_Dashboard" : "_Details", home ? (object)board : card);
        }
        TempData["Message"] = msg;
        return home ? RedirectToAction("Index", new { club }) : RedirectToAction("Game", new { id });
    }
    public IActionResult Invitation() => RedirectToAction("Index");
    public async Task<IActionResult> Profile(int? club)
    {
        ViewData["Board"] = await league.Dashboard(Uid, club);
        var p = await db.Users.SingleAsync(x => x.Id == Uid);
        return View(new Bio { First = p.First, Last = p.Last, Display = p.Display, Photo = p.Photo });
    }
    [HttpPost]
    public async Task<IActionResult> Profile(Bio model, int? club)
    {
        if (!ModelState.IsValid)
        {
            ViewData["Board"] = await league.Dashboard(Uid, club);
            return View(model);
        }
        var p = await db.Users.SingleAsync(x => x.Id == Uid);
        p.First = model.First; p.Last = model.Last ?? ""; p.Display = model.Display; p.Photo = model.Photo;
        await db.SaveChangesAsync();
        TempData["Message"] = "Profile updated.";
        return RedirectToAction("Profile", new { club });
    }
}
