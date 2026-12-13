namespace Web.Controllers;

[Authorize]
public class OpsController(League league) : Controller
{
    string Uid => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    void Shell(Board board) { ViewData["Board"] = board; ViewData["Page"] = "Admin"; }
    public async Task<IActionResult> Index(int club, string tab = "games")
    {
        var summary = await league.Summary(club, Uid); Shell(summary.Board);
        ViewData["Tab"] = tab is "members" or "audit" ? tab : "games";
        return View(summary);
    }
    public async Task<IActionResult> Edit(int club, int id = 0, bool duplicate = false)
    {
        var form = await league.Form(club, id, Uid, duplicate);
        // The route contains the source game. Do not let it override the new ID in the hidden input.
        if (duplicate) ModelState.Remove("id");
        Shell((await league.Dashboard(Uid, club))!);
        return View(form);
    }
    [HttpPost]
    public async Task<IActionResult> Edit([FromForm] FixtureForm form, [FromForm] string intent)
    {
        if (intent is not ("Draft" or "Publish" or "Update")) return BadRequest();
        var action = Enum.Parse<GameSave>(intent);
        if (ModelState.IsValid)
        {
            try
            {
                var id = await league.Save(form, Uid, action);
                TempData["Message"] = action switch
                {
                    GameSave.Draft => "Draft saved.",
                    GameSave.Publish => "Game published.",
                    _ => "Changes saved."
                };
                if (action == GameSave.Draft) return RedirectToAction("Index", new { club = form.ClubId });
                return RedirectToAction("Game", "Desk", new { id });
            }
            catch (Rule e) when (e.Code == 400) { ModelState.AddModelError("", e.Message); }
        }
        var current = await league.Form(form.ClubId, form.Id, Uid, false);
        form.IsPublished = current.IsPublished;
        form.FromSeries = current.FromSeries;
        Shell((await league.Dashboard(Uid, form.ClubId))!);
        return View(form);
    }
    [HttpPost]
    public async Task<IActionResult> Member(int club, int id, string command)
    {
        await league.Membership(club, Uid, id, command);
        TempData["Message"] = command switch
        {
            "Remove" => "Member removed from this group.",
            "Restore" => "Group access restored. The member can register again.",
            _ => "Membership updated."
        };
        return RedirectToAction("Index", "Ops", new { club, tab = "members" });
    }
    public async Task<IActionResult> Roster(int id)
    {
        var club = await league.GroupOf(id);
        var data = await league.Summary(club, Uid); Shell(data.Board);
        var game = data.Board.Games.Single(x => x.Id == id);
        return View(new Management(game, data.Members, game.End <= data.Board.Now));
    }
    [HttpPost]
    public async Task<IActionResult> Change(int id, int member, string command)
    {
        if (command is not ("Add" or "Remove" or "Promote" or "Late")) return BadRequest();
        try
        {
            await league.Register(id, Uid, command is "Add" or "Promote", member, command == "Promote", reportedLate: command == "Late");
            TempData["Message"] = "Roster updated.";
        }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return RedirectToAction("Roster", new { id });
    }
    [HttpPost]
    public async Task<IActionResult> Team(int id, string operation, int member, Presence attendance)
    {
        if (!ModelState.IsValid || operation is not ("Attendance" or "Publish")) return BadRequest();
        try
        {
            await league.Organize(id, Uid, operation, member, attendance);
            TempData["Message"] = "Changes saved.";
        }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return RedirectToAction("Roster", "Ops", new { id }, operation == "Publish" ? "team-state" : "player" + member);
    }
}
