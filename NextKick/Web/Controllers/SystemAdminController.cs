namespace Web.Controllers;

[Authorize(Roles = Administration.Admin)]
public class SystemAdminController(Administration service) : Controller
{
    public async Task<IActionResult> Index() => View(await service.Snapshot());
    [HttpPost]
    public async Task<IActionResult> Edit(string operation, string? id, bool enable, string? news)
    {
        await service.Edit(User.FindFirstValue(ClaimTypes.NameIdentifier)!, operation, id, enable, news);
        TempData["Message"] = "Saved.";
        return RedirectToAction("Index");
    }
}
