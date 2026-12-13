namespace Web.Controllers;

[Authorize]
public class MatchController(League league) : Controller
{
    string Uid => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    [HttpGet]
    public async Task<IActionResult> Weather(int id, [FromServices] Forecast weather)
    {
        var club = await league.GroupOf(id);
        var board = await league.Dashboard(Uid, club);
        var game = board?.Games.SingleOrDefault(x => x.Id == id);
        if (game == null) return NotFound();
        var start = Zone.Utc(game.Start, game.ZoneName);
        if (start < league.Now || start > league.Now.AddDays(7)) return Json(new { later = start > league.Now });
        return Json(new { forecast = await weather.At(start) });
    }
    [HttpPost]
    public async Task<IActionResult> Guest(int id, string command, string? name, int? guestId)
    {
        try
        {
            await league.Guest(id, Uid, command, name, guestId);
            TempData["Message"] = command == "Request" ? "Request sent to the organizer." : "Guest updated.";
        }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return command is "Approve" or "Decline" ? RedirectToAction("Roster", "Ops", new { id }) : RedirectToAction("Game", "Desk", new { id });
    }
    [HttpPost]
    public async Task<IActionResult> Update(int id, string command, int player, int? skill, int? x, int? y, int? partner, Guid? draft, int? teamCount)
    {
        if (!ModelState.IsValid || command is "Payment" or "Cost" || command == "Move" && (x == null || y == null)) return BadRequest();
        try
        {
            await league.Tools(id, Uid, command, player, skill ?? 0, x ?? 0, y ?? 0, partner, draft, teamCount);
            if (command is "Move" or "Pair" or "Split") return Ok();
            TempData["Message"] = command == "Balance" ? "Two teams ready. Review before publishing." : "Saved.";
        }
        catch (Rule e) when (e.Code == 400)
        {
            if (command is "Move" or "Pair" or "Split") return BadRequest(e.Message);
            TempData["Message"] = e.Message;
        }
        return RedirectToAction("Roster", "Ops", new { id }, command == "Skill" ? "skills" : command == "Balance" ? "team-state" : "formation");
    }
    [HttpPost]
    public async Task<IActionResult> Captain(int id, int squad, int? member)
    {
        if (!ModelState.IsValid || !Request.Form.ContainsKey("member")) return BadRequest();
        try
        {
            await league.Captain(id, Uid, squad, member);
            TempData["Message"] = "Captain updated.";
        }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return RedirectToAction("Roster", "Ops", new { id }, $"side-{squad}");
    }

    [HttpPost]
    public async Task<IActionResult> Schedule(int id, string command)
    {
        if (command is not ("Skip" or "Stop")) return BadRequest();
        await league.CalendarAction(id, Uid, command == "Stop");
        TempData["Message"] = command == "Stop" ? "Weekly scheduling stopped. Existing games are unchanged." : "This game was cancelled.";
        return RedirectToAction("Index", "Ops", new { club = await league.GroupOf(id) });
    }
}
