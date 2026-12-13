namespace Web.Controllers;

[Authorize, ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class DraftController(League league) : Controller
{
    string Uid => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    public async Task<IActionResult> Room(int id)
    {
        var room = await league.Room(id, Uid);
        ViewData["Board"] = await league.Dashboard(Uid, room.Club);
        ViewData["Page"] = "Teams";
        ViewData["Title"] = "Captain draft";
        return View(room);
    }

    [HttpGet]
    public async Task<IActionResult> State(int id)
    {
        var room = await league.Room(id, Uid);
        if (Request.Headers["X-Draft-Version"] == room.Revision) return NoContent();
        return PartialView("_Picks", room);
    }

    [HttpPost]
    public async Task<IActionResult> Start(int id, int first, int second)
    {
        try { await league.StartDraft(id, Uid, first, second); }
        catch (Rule e) when (e.Code == 400)
        {
            TempData["Message"] = e.Message;
            return RedirectToAction("Roster", "Ops", new { id });
        }
        return RedirectToAction("Room", new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Pick(int id, Guid turn, int player)
    {
        if (!ModelState.IsValid) return BadRequest();
        try { await league.Pick(id, Uid, turn, player); }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return RedirectToAction("Room", new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Replace(int id, int side, int member)
    {
        try { await league.ReplaceCaptain(id, Uid, side, member); }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return RedirectToAction("Room", new { id });
    }
}
