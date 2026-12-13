namespace Web.Controllers;

[Authorize]
public class ClubController(League league) : Controller
{
    string Uid => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    public async Task<IActionResult> Create(int id = 0)
    {
        if (id == 0) return RedirectToAction("Index", "Desk");
        var c = (await league.Access(id, Uid, true)).Club;
        ViewData["Page"] = "Admin";
        ViewData["Board"] = await league.Dashboard(Uid, id);
        return View(new ClubForm { Id = id, Name = c.Name, Logo = c.Logo, Announcement = c.Description, Venue = c.Venue, Capacity = c.Capacity, Minutes = c.Minutes, Zone = c.Zone });
    }
    [HttpPost]
    public async Task<IActionResult> Create(ClubForm model)
    {
        if (model.Id <= 0) return Forbid();
        if (ModelState.IsValid)
        {
            try
            {
                var club = await league.Configure(model, Uid);
                TempData["Message"] = "Group saved.";
                return RedirectToAction("Index", "Ops", new { club });
            }
            catch (Rule e) when (e.Code == 400) { ModelState.AddModelError("", e.Message); }
        }
        await league.Access(model.Id, Uid, true);
        ViewData["Page"] = "Admin";
        ViewData["Board"] = await league.Dashboard(Uid, model.Id);
        return View(model);
    }
}
