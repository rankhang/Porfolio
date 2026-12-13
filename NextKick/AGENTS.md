# Orlando Viet Soccer contributor guide

- Work within NextKick. The parent directory contains an independent Angular application.
- Use .NET 10, Razor, Bootstrap 5 and EF Core SQL Server. Keep mutation rules in Web/Services.
- Call League.Access for scoped reads. Acquire League.Locked before mutation checks, including admin overrides. Never trust a posted actor, count, team membership or group role.
- Use a new context per concurrent SQL test. Run dotnet test with NextKickTest set to a separate database ending in Tests. Do not substitute an in-memory provider for the concurrency tests.
- Review generated migrations, run dotnet ef migrations has-pending-model-changes --project Web, and run the browser smoke check on a fresh isolated Demo catalog. Verify mobile navigation and keyboard focus after UI changes.
- Keep credentials, keys, mail pickup files, build products and personal data out of source control. Never activate demo switching for real accounts or cache private content. Keep NextKick browser-only.
- Update README.md, ARCHITECTURE.md and ROADMAP.md when the workflows change. Do not deploy or alter live services without approval.
