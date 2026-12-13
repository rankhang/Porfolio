# Orlando Viet Soccer

A pickup soccer website for Orlando’s Vietnamese soccer community. Players can open a shared game link, join in one tap, check their queue number and cancel. Organizers can duplicate games, publish teams and record attendance.

[Desktop screenshot](docs/dashboard.png) · [Phone screenshot](docs/mobile.png) · [Architecture](ARCHITECTURE.md) · [Phase results and limitations](ROADMAP.md)

## Game day

- Select **VI** or **EN** in the header to switch the main group screens. This preference stays in the browser. User content, some account screens and server messages can remain in English.
- Open **Game details** for the Orlando kickoff forecast and a message to copy into Messenger. The link uses the current website address and requires group access. A local demo link only works on the preview device.
- Join a game, then use **Bring guests** while registration is open. Enter one name per line and use **Add more guests** for later requests. Use distinct names for your guests. You can withdraw one guest individually. Cancelling your own spot cancels all of them. The organizer approves requests under **Admin → Games → Roster**. Guests need a confirmed host and enter the same queue as members.
- Check the bell for promotion notices and reminders within two hours of kickoff. Refresh an open page to see new notices. These stay inside the website.
- In **Create game**, use **Save as draft** for a private organizer copy or **Publish game** to notify members. Find saved drafts under **Admin → Games → Game drafts**. Weekly games are generated only after publication. Use **Save changes** to edit a published game.
- Games automatically show Scheduled before signups open, Open during voting, Closed after the deadline or when the captain draft starts, Live during play and Completed at the scheduled end. Organizers can post results afterward.
- In **Create game**, check **Repeat weekly** and set signup times. Each date has a separate roster. Use **Cancel game** to cancel one game. **Stop weekly schedule** on the original game leaves already created dates intact.
- In **Roster**, use **Advanced settings** for optional private skill ratings. Under **Team selection**, choose **Captain draft** or **Auto balance**. Both create Red and Blue automatically for a new game. Drag players on the field or focus one and use the arrow keys. Publish to notify members. Use **Save lineup image** to download a PNG for each team.

## Voting and attendance

New games default to a voting deadline 12 hours before kickoff. Change **Voting deadline** on the game form as needed. Voting closes at the deadline or when the captain draft starts. Existing games keep their saved deadlines. Confirmed players can still cancel under the separate cancellation rules.

- During the final 24 hours of open voting, members who have not responded receive a bell notification. In the 24 hours before kickoff, confirmed members can select **Yes, I’m still in** on Home or Game details. An unanswered reminder never costs a player their spot. Within two hours of kickoff the worker sends a kickoff reminder instead.
- Organizers can see replies on the roster. A confirmed member withdrawing in the final 24 hours counts as one late cancellation for that game. For a withdrawal reported directly, use **Late cancellation** on the roster. Ordinary organizer removals, guests and waitlist withdrawals do not count.
- After the game, record attendance from the roster. See totals in **Admin → Members → Late cancellations and no-shows**. Players can review their own history on Profile.

## Player FAQ

Open **FAQ & game rules** from Games, Game details or the account menu. The public `/Desk/Faq` page also works before membership approval. Use the topic links to jump to a section, then select a question to expand the answer. The VI and EN controls switch languages.

## Choosing teams for a game

Use **Teams → Choose game** to switch between dates. Members can view both formations and substitute pairs as players are assigned, including during the draft. **View only** means the player markers are locked. Captains can adjust their own side and organizers can adjust both sides before kickoff. The game details and draft links open that specific game. Each date has its own signups, captain turns, assignments, pairings, formation and publication state.

Organizers can choose **Balance into 2 teams** from game details, Teams, the roster or an active draft. It uses confirmed players and guests, keeps captains on the first two sides and balances headcount and skill. It leaves waitlisted players out. Confirming a replacement ends the selected draft, clears pairings and field coordinates, and removes any extra sides beyond the first two for that game. Review the result and press **Publish teams**. If more players join after balancing, balance again or start a captain draft to include them before publishing.

## Taking turns to pick teams

In **Admin → Games → Roster**, choose two confirmed members for **First pick** and **Second pick**, then select **Start draft**. This resets existing assignments for the game. The two captains start on separate teams. Everyone else joins one shared list, including confirmed guests. Waitlisted players enter the list when promoted.

Open **Teams → Open captain draft** or follow the link in game details. Both captains can keep the room open. One player is selected per turn, starting with the first captain. The list refreshes every few seconds. Starting the draft closes voting immediately. A waiting player promoted into a vacancy joins the draft pool. An organizer can replace a departing captain without resetting the turn. Once everyone has a team, arrange formations and use **Review and publish** to end the draft. In the development preview, the draft buttons follow that game’s assigned sample captains. Use the account menu to return to the organizer or member view.

## Team captains

1. In **Admin → Games → Roster**, choose **Balance into 2 teams**. Choose a confirmed member under **Team captain** and select **Save captain**. Each team can have one captain for that game. Select **No captain** to revoke access.
2. The captain receives an inbox notice. Before kickoff, open **Teams**, drag players or use arrow keys to arrange the formation. Drag one teammate onto another, tap two names, or activate two markers with Enter to share a spot. Move the pair together or tap it to separate them. **Separate** also works from the list. Both players retain individual attendance records. Captains can arrange their own team, including approved guests. Organizers can edit both sides.
3. Changes return the game’s teams to draft. An organizer reviews and selects **Publish teams** in **Roster**. Rebalancing keeps captains on their teams but resets the formation. Removing a captain’s spot ends their assignment.

## Match day

Apply the VotingAndAttendance migration before starting this version. Existing members retain their access. New registrations appear under **Admin → Members** for approval or decline.

- In **Teams**, expand the formation controls. Presets include the keeper and match the selected field size. Applying a preset rearranges the field, preserves existing substitute pairs and pairs excess players with available teammates. Captains can change only their own side. Organizers can choose different shirt colors for each team. Confirmed players see their assigned color on the game card. Visible Teams tabs check for changes every six seconds and pause during edits.
- After a game with two populated teams ends, open **Roster → Final score**. Optionally record goals and assists before posting. Posting marks the game completed and opens Man of the Match voting on the game page. Each assigned member gets one editable vote for another participant, including guests. No-shows and excused absences are excluded. Tied leaders share the award. Votes remain open.
- **Games** and **Profile** show player statistics for posted results. Counts include assigned players unless marked absent. Guest contributions appear in the game result only.

## Local setup

Use the .NET 10 SDK, SQL Server 2022 or later (Developer Edition for development), and a modern browser. No Node build is needed. Run all commands from this folder. The SDK, database and browser are separate from the Angular portfolio.

1. Start SQL Server and create a development database named NextKickDemo. A migration account needs DDL access. For an isolated local instance it can create the database during migration. Use a separate catalog for tests.
2. Configure the SQL Server connection in user secrets. The following example uses integrated authentication with a local instance. On Linux, substitute an actual local SQL Server connection via a secret variable. Only trust a self-signed server certificate in development.
3. Restore the pinned EF CLI and packages, then apply migrations.

```sh
dotnet tool restore
dotnet restore
dotnet user-secrets set --project Web "ConnectionStrings:Default" "Server=localhost;Database=NextKickDemo;Integrated Security=True;TrustServerCertificate=True"
export ASPNETCORE_ENVIRONMENT=Development
dotnet ef database update --project Web
dotnet run --project Web --launch-profile http -- --Demo=true
```

Open http://localhost:5055/. The HTTPS profile listens on https://localhost:7035/ after configuring a trusted developer certificate. For an environment variable instead of user secrets use ConnectionStrings__Default. For schema changes use `dotnet ef migrations add ChangeName --project Web` and review the generated SQL before applying.

### Demo and real accounts

Demo sign-in requires all three conditions below.

- The host environment is Development.
- Demo is explicitly enabled.
- The database name ends in Demo. Seed data is created only when there are no users.

The first visit to the root signs into a sample member account. Open the avatar menu and select **Try organizer view** or **Try member view**. These are fictional users without passwords. Never use the demo database for real people. To start a regular local installation, target a different empty database, migrate it and omit the Demo flag.

Use **Create an account** with a display name, email address and password of at least six characters. Choose a long, unique password for better protection. Signup signs you in and requests membership in Orlando Viet Soccer. An admin or owner must approve the request before you can view games and rosters. No confirmation email is sent. Confirm the identity of applicants independently before approval. The site does not check location or ethnicity.

The next game stays at the top of Home through the final whistle. At kickoff, Teams switches to a read-only formation view. Vote Yes or No there or on the game page. A No vote uses no spot. Once full, new players can join the waiting list. Organizers can choose 9v9 or 11v11 to suggest 18 or 22 spots, adjust the limit for substitutes or use a custom setup. Copy the game link for Messenger from Game details. In the two days before kickoff, organizers can jump directly to captain selection when at least two members are confirmed and teams are unassigned. Team setup remains available from the roster earlier.

Password reset links go to the account email. Without Mail settings in Development, the local outbox is the nextkick-USERNAME/mail subfolder of the operating system’s temporary directory. Open the latest .eml with an email reader. Keep its confirmation and reset links private. Production requires Mail__Host, Mail__Port (default 587), Mail__User, Mail__Password and Mail__From with STARTTLS. Configure a trusted AllowedHosts value to prevent forged email link hosts.

To remove a friend, open **Admin → Members**, search by display name and select **Remove from group**. Removal cancels upcoming registrations and waiting positions. Eligible players move up before the promotion cutoff. **Restore** returns group access without restoring old places or organizer rights.

On a new installation, the app creates Orlando Viet Soccer at startup. After the intended owner registers, verify their immutable AspNetUsers.Id with them through a trusted channel and run `dotnet Web.dll grant-owner USER_ID` from the published app folder. The command accepts an active or pending account and refuses to replace an existing owner. Existing organizer roles are preserved. Only the owner can promote or demote admins in **Admin → Members**. In the demo, Jordan Lee is the owner. Organizers can share the registration URL from **Admin → Members → Share signup link**. Share a game from **Game details → Share game**. New players can reopen shared game links after approval. On the game form, change the kickoff time to move the end time and cutoff together. Expand the signup rules to adjust deadlines. Before kickoff, select **Cancel game** and confirm to notify the group. To manage late replacements open **Roster** and choose Promote for a waiting player. Publish teams again after changes.

To bootstrap a system administrator, verify the intended confirmed user's immutable AspNetUsers.Id through your trusted database console. From the published app folder, with the correct environment and database configured, run `dotnet Web.dll grant-admin USER_ID` once. Sign out and back in. This role permits account suspension, group archiving and site settings. Organizer privileges are managed separately.

### Testing

Use an isolated SQL Server database whose name ends in Tests. The suite applies migrations and adds new fixtures without deleting existing records. Supply the connection string from your local secret store.

```sh
export NextKickTest="$TEST_SQL_CONNECTION"
dotnet test
dotnet ef migrations has-pending-model-changes --project Web
dotnet publish Web -c Release -o /tmp/nextkick-publish
```

Keep publish output outside the source tree when possible. The optional browser smoke check runs against a fresh, dedicated demo at port 5055 with the local outbox, from the same OS account as the web server. It creates a user and duplicate game. It assumes the seeded club ID is 1. Use Python 3 with Playwright and Chromium installed.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 checks/smoke.py
python3 checks/guests.py
python3 checks/captains.py
python3 checks/balance.py
python3 checks/matchday.py
python3 checks/demo_captains.py
python3 checks/draft.py
python3 checks/publishing.py
python3 checks/faq.py
python3 checks/roster.py
python3 checks/navigation.py
```

### Browser access

Open the website or a shared game link in a desktop or phone browser. No installation is required. Joining and cancelling require an internet connection. If the connection drops, refresh to verify your place.

## Azure deployment guide

No Azure resources are created by this repository.

1. Prepare a Linux App Service with the .NET 10 runtime and a separate Azure SQL database. Enforce HTTPS, restrict database networking, enable backups and configure a managed identity. Create a contained database user for it with only the runtime data permissions required. Keep schema upgrades on a separate privileged connection.
2. Set ASPNETCORE_ENVIRONMENT to Production, Demo to false and AllowedHosts to the exact hostname(s), separated by semicolons. Configure ConnectionStrings__Default for Azure SQL with encryption, certificate validation and Active Directory Managed Identity authentication. Put mail credentials in Key Vault references. Ensure the front end forwards the original HTTPS scheme through a trusted proxy. Do not trust arbitrary forwarded headers.
3. Persist ASP.NET Core Data Protection keys in a protected shared store compatible with the chosen hosting plan. Protect them at rest. Verify session continuity across restarts and deployment slots. Configure log retention and avoid recording account-token URLs.
4. Run tests. Generate a reviewed migration script with `dotnet ef migrations script --idempotent --project Web -o /tmp/nextkick.sql` from a configured development workstation. Back up the destination and run it with the migration identity against staging first. The application does not auto-migrate at startup.
5. Publish to a clean output directory, deploy its contents to a staging slot using the approved deployment pipeline and start with `dotnet Web.dll`. Verify mail delivery, cookie security, authorization, concurrent registration, desktop and phone browsers and database restore procedures. Bootstrap the intended system administrator. Approve the production migration and slot swap separately.

### Assets

The soccer photo is [Unsplash image 1518604666860-9ed391f76460](https://images.unsplash.com/photo-1518604666860-9ed391f76460) under the Unsplash license. Manrope, Bootstrap, Bootstrap Icons and the Identity validation libraries are served locally with their licenses in Web/wwwroot.

### First launch on shared Windows hosting

For a new dedicated SQL Server database, set the production environment variable `InitializeEmptyDatabase` to the exact database name if you cannot run the migration script separately. Start one instance with schema creation privileges. Check the migration history and the sign-in page, then remove the variable and use a least-privilege login where supported. Apply future migrations separately. If initialization fails partway through, inspect the migration history before resuming from a reviewed script.
