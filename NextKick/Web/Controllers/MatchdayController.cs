namespace Web.Controllers;

[Authorize]
public class MatchdayController(League league) : Controller
{
    string Uid => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    async Task<IActionResult> Apply(Func<Task> change, string path, string message)
    {
        if (!ModelState.IsValid) return BadRequest();
        try { await change(); TempData["Message"] = message; }
        catch (Rule e) when (e.Code == 400) { TempData["Message"] = e.Message; }
        return LocalRedirect(path);
    }

    [HttpPost]
    public async Task<IActionResult> Layout(int id, int squad, string? shape, string? jersey, bool roster)
    {
        var club = await league.GroupOf(id);
        var path = roster ? $"/Ops/Roster/{id}" : $"/Desk/Teams?club={club}&game={id}";
        return await Apply(() => league.Layout(id, Uid, squad, shape, jersey), path + $"#side-{squad}", "Team updated.");
    }

    [HttpPost]
    public Task<IActionResult> Reconfirm(int id) =>
        Apply(() => league.Reconfirm(id, Uid), $"/Desk/Game/{id}", "Attendance reconfirmed.");

    [HttpPost]
    public Task<IActionResult> Result(int id, Dictionary<int,int> scores, Dictionary<int,int> goals, Dictionary<int,int> assists) =>
        Apply(() => league.Result(id, Uid, scores, goals, assists), $"/Ops/Roster/{id}#result", "Result saved.");

    [HttpPost]
    public Task<IActionResult> Vote(int id, int player) =>
        Apply(() => league.Vote(id, Uid, player), $"/Desk/Game/{id}#result", "Vote saved.");
}
