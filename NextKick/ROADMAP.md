# Orlando Viet Soccer implementation record

Group administrators can search by display name, confirm a removal and restore group access. The internal solution name remains NextKick.

## Phase 1 · Foundation

- Added NextKick.slnx, Web/Web.csproj, Web/Program.cs, Web/Data, Web/Migrations, Web/Areas/Identity and the shared Razor layout. The Angular app and Firebase configuration are unchanged.
- Chose a single MVC service, private group memberships and SQL Server with UTC instants. The .NET 10 build succeeded. The initial migration was applied to a real SQL Server 2022 development instance. Registration, verification and login were exercised in the subsequent browser check.
- A read-only host and Docker disk limits required a native, isolated SQL Server process in this workspace. Production hosting and real email delivery remain separate.

## Phase 2 · Core MVP

- Added Web/Services/League.cs, Games.cs, Web/Controllers/DeskController.cs, ClubController.cs, game forms, dashboard and invitation views. The roster lock is transaction-owned and scoped to the group.
- Build passed. The first 11 xUnit cases passed after matching Identity key lengths in the test context. Browser checks confirmed a 26-to-27 join, cancellation back to 26, third position on an already full roster, and persistence after refresh. A duplication check found the route ID was reused by the form. The fix clears the source ID, and a regression test verifies the original game is unchanged.
- Other devices refresh for updates. Consider SignalR if groups need a live shared view.

## Phase 3 · Administration

- Added OpsController, Operations.cs, Administration.cs, SystemAdminController, organizer and system settings pages, an inbox, notices and audit history. Settings have a separate migration. Admin and ordinary registrations use one code path.
- Build and database tests passed. Browser verification covered creating an invitation, accepting it as a newly verified member, denying that member access to the organizer hub, and duplicating a game. Tests cover expired and revoked links, capacity changes and member removal.
- System administrator bootstrap and suspension require a staging operational check. Add pagination for larger organizations and richer audit filtering as usage grows.

## Phase 4 · Enhancements

- Added team assignment, publishing, attendance and profile history in Web/Views/Ops/Roster.cshtml and Web/Views/Desk. The responsive website includes theme controls and phone navigation. Installation and offline features were retired at the owner's request.
- Build passed. SQL tests verify team capacity and publication privacy. Browser checks covered assignment, publishing, password reset, responsive widths and browser-only access.
- Roster management now offers captain drafts and automatic balancing. Both create Red and Blue for new games. Organizers can manage players, adjust private skill ratings under Advanced settings and publish formations. External notifications and Google sign-in remain future work.

## Phase 5 · Readiness checks

- Tests/Registration.cs, checks/smoke.py, README.md, AGENTS.md and ARCHITECTURE.md capture verification and operational guidance. Debug build succeeded with zero warnings or errors. Release publish succeeded locally. EF reported no pending model changes. All 18 xUnit cases and the Chromium smoke check passed.
- This is a tested local MVP. No cloud deployment, real-world SMTP delivery, production load test, independent security audit, assistive technology audit, or physical phone testing has been performed.
- Before real use, review deployment secrets and trusted proxy settings, stage the database migration, test backups and account recovery, verify branding and invitation links on real phones, and isolate demo data. Scale dashboard queries beyond a single group's history if larger leagues adopt the app.

## Simpler navigation

Home prioritizes the next game and keeps recent games collapsed. The Admin page separates Games, Members, Invites and Activity. Optional game details and deadlines expand on demand.

## Group game tools

Weekly games, manual Messenger sharing, guest approvals, in-app reminders, balanced team drafts, interactive formations, PNG downloads, Orlando weather, Vietnamese group controls and expense tracking are available in the browser. Apply the WeeklyGames migration before starting the updated app.

All 23 SQL-backed test suite cases passed and EF found no pending model changes. Chromium checks covered the existing account and registration flow plus guest approval, recurring dates, payments, keyboard and pointer editing, publishing, image downloads, copied messages and Vietnamese layouts at 320, 390, 768 and 1024 pixels. Further work includes translating remaining account and validation messages and testing on physical devices.

## Team captains

Apply the TeamCaptains migration to add the optional captain field. Organizers appoint captains on the roster and retain publication and reassignment rights. Captains edit their own side from Teams. All 25 automated tests passed, including permission, reassignment, draft privacy, cancellation and balancing checks. The Chromium smoke and captain flows passed on an isolated demo, including keyboard editing, reload persistence and responsive navigation.

## Multiple guests

The MultipleGuests migration replaces the single-guest index while retaining existing records. Hosts can submit several names together or add more later. Each request has separate approval, queue, assignment and payment records. The old index cannot be restored while multiple guest rows exist for one host in the same game.

## Shared formation spots

Apply the SharedSpots migration. Players no longer pick soccer positions. Captains and organizers can pair two teammates through drag and drop, touch or keyboard, move the shared marker and separate them again. The lineup image includes both names. Team balancing now uses player count and skill. Rebalancing resets pairs. Existing player records and prior registration data are retained.

## Captain draft

Apply the CaptainDraft migration. Organizers can start a two-team draft from a roster and replace missing captains. The shared room shows the pool and picks on both teams. All 28 tests passed, including simultaneous picks, wrong turns, late arrivals and captain replacement. Browser checks exercised two sessions through eight alternating picks, live updates, keyboard operation, mobile widths and publication.

## Per-game team setup

Teams now shows one selected game at a time. Organizers can automatically split confirmed players into two sides, including switching away from an active captain draft after confirmation. No schema change is needed. All 32 SQL-backed tests passed. Browser checks covered game selection, automatic balancing, switching modes, cancelling and retrying, and preserving another game’s substitute pair.

## Demo captain selection

Demo draft controls now track the selected captains for each game. Run checks/demo_captains.py after checks/smoke.py on an isolated demo to verify the Marcus Cole and Lee Miles turns in English and Vietnamese. This replaces the demo lineups for game 7.

## Game polls and signup

Home and game details now offer Yes and No voting with a capped roster and waiting list. Field size presets support 9v9 and 11v11, with adjustable spots for substitutes. Organizers see a shortcut to choose captains near kickoff. Signup now takes three fields and signs players in immediately. Apply the GameFormat migration before starting the updated site.

## One Orlando community

Registration now takes players directly into Orlando Viet Soccer. A permanent signup link replaces private invitations. Group creation and switching are disabled. Existing roles and removals remain in effect. A site operator can assign the first organizer by account ID.

## Read-only formations

Members can open both fields on Teams during a draft and after publication. Captains edit only their own side. Organizers retain control of both teams and publication.

## Membership and match day

- Phase 1 adds protected ownership, owner-managed admins and approval of new players. This supersedes automatic access at signup.
- Phase 3 adds formation presets, shirt colors and automatic updates on Teams.
- Phase 4 adds player check-in and explicit outstanding balances and credits.
- Phase 5 adds final scores, goals, assists, win records and Man of the Match voting. Browser coverage is in checks/matchday.py, run on an isolated demo after smoke.py and captains.py.

## Phase 2 replaces phase 4

New games default to a 12-hour voting cutoff. Voting closes on the editable deadline or when the draft starts. In-app reminders cover voting, attendance confirmation and kickoff. Reconfirmation is optional and separate from attendance. Organizers can review late withdrawals and no-shows. Payment tools and player check-in are removed. Existing data is retained. Apply VotingAndAttendance before starting this version.

## Player FAQ

Added a bilingual rules page covering registration, deadlines, guests, team selection, attendance and results. Run checks/faq.py on a disposable demo for navigation, access, keyboard and translation checks.

## Game publishing

Replaced manual status selection with draft, publish and update actions. Organizers can cancel individual dates before kickoff. Added browser checks for draft privacy, weekly publication and cancellation in checks/publishing.py.

## Game navigation

Added checks/navigation.py for keyboard navigation, validation errors, language and theme changes, mobile widths and the switch to read-only formations at kickoff. Run it last because it creates a live game.

### Shared hosting

Added opt-in schema initialization for a dedicated empty production database. Verify the first HTTPS request, database migration history and owner access before inviting players.
