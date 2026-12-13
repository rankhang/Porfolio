# Architecture

## Boundaries

Orlando Viet Soccer is an independent ASP.NET Core MVC application targeting .NET 10. Razor renders the dashboard and details from strongly typed view models. Bootstrap 5 supplies the grid utilities, dropdowns and base form styles. The browser enhances ordinary forms with fetch and replaces the dashboard or details fragment after a committed change. Other open devices see the new state on refresh. No WebSocket connection is required.

Web/Data/Domain.cs defines the Identity and game model. EF migrations target SQL Server. Club membership is the resource authorization boundary. Users have global account profiles, and each active membership has a separate organizer flag. SystemAdmin uses an Identity role. The role has no special roster access. Controllers obtain the acting user ID from claims. League.Access checks the active group, membership and required privileges. Startup resolves the oldest matching Orlando Viet Soccer club by name under a SQL update lock and creates it if missing. The site scopes access and changes to this club ID. Signup and dashboard enrollment create inactive pending requests under the club lock. Approving a request activates a regular member. A filtered unique index and check constraint limit each club to one active admin owner. The operator assigns ownership once with grant-owner. Only that owner can change admin roles. Removed members must be restored explicitly.

Member-facing views use display names and optional avatar URLs. Private account fields stay out of roster DTOs. External image hosts can receive browser requests for user-supplied HTTPS image URLs. Host images on a controlled service if that is unacceptable. Match venue and address are event snapshots so changes to group defaults cannot change game history.

## Roster invariant

League.Locked opens a transaction and reads the club row by primary key with UPDLOCK and HOLDLOCK. Every roster-changing path, including group member removal, manual additions, promotions and capacity edits, takes this lock before inspecting player counts. It works across server processes. Different groups have independent lock keys. At this scale, serializing writes within a single group is a deliberate tradeoff for a consistent lock order.

A filtered unique index on match and member applies only to member registrations. Every guest request has a separate entry ID. Requests from the same host must have distinct active names in a game. Pending guests use no capacity. Approval allocates a new sequence and applies the ordinary queue rules. Removing a host cancels their pending, waiting and confirmed guests before filling any vacancies. Roster actions use negative entry IDs for guests and positive IDs for members. Each successful new or returning registration increments the match sequence within the transaction. A second unique index protects the sequence per game. Duplicate joins and duplicate cancellations have no effect. Cancelled entries are retained, and rejoining allocates a fresh sequence. Positions are computed from active waiting entries ordered by sequence. A confirmed cancellation clears the team assignment and promotes eligible waiting players in sequence. A capacity increase uses the same fill logic. Shrinks below the confirmed count are rejected. After the promotion cutoff the queue retains priority over newcomers and an organizer must promote a replacement. Registration closes independently of the cancellation and promotion cutoffs. The default latest cutoff is kickoff.

The application checks capacity inside the lock. SQL constraints protect uniqueness, valid times and positive capacities. Direct writes outside the application could bypass the aggregate capacity check. Keep write credentials private. Treat a lost connection as an uncertain result and refresh before retrying. Clients never queue offline mutations.

## Scheduling, operations and history

Scheduled and Open use an inclusive opening and exclusive closing instant. The server accepts draft, publish and update commands and checks the stored game under the group lock. Cancellation uses a separate organizer action. Drafts suppress notifications and weekly expansion. Match.State derives Live at kickoff and Completed at the scheduled end without a database write. Private drafts and cancelled games keep their state. Posting results is a separate operation. UTC DateTimeOffset values are converted using the configured zone. Invalid and ambiguous local wall times are rejected. Duplication shifts group-local times by complete weeks and copies neither players nor teams.

Entry stores current placement, optional squad, shared spot and a separate attendance enum. Admin changes and registration events produce club audit entries. Audit history preserves earlier transitions while profile counts reflect the current or last registration per game. Notices are persisted in the same transaction as the underlying action. Scheduled opening notices become visible at their UTC delivery time. The inbox shows the latest 100 delivered notices. A future email or push dispatcher can process an outbox alongside this in-app delivery mechanism.

The development seeder, mail pickup directory and account switch are isolated from production. The HTTP layer uses Identity cookies, antiforgery validation, sensitive POST rate limits, host filtering, output encoding, restrictive framing, a content security policy and Serilog. Rate limits apply per process. Scale-out should include a shared edge limiter. The hosted service must protect Data Protection keys, SQL access and mail credentials.

Orlando Viet Soccer runs in a web browser. Pages do not register a service worker. The legacy /sw.js URL only unregisters earlier installations and removes their NextKick fallback cache on the next worker update.

Home shows the next game, personal registration status and upcoming games. Organizer navigation uses the tab query parameter so each view has its own URL. Registration and group permissions remain server-side.

## Weekly games and roster tools

CalendarWorker extends active schedules hourly under the group lock. A cursor on the original match and a unique series/week key prevent duplicates. Each new date copies local wall times, and registration rules from the original. The horizon covers four weeks and earlier registration windows. Skipping a date keeps its row. Stopping clears the cursor. Existing copies keep their own settings. Every minute the worker considers games nearing their voting deadline or kickoff. It deduplicates in-app reminders by game, member and message under the club lock. The inbox filters obsolete prompts after votes, withdrawals and reconfirmation. The application must be running for these jobs.

MatchTools uses team size and total skill to choose a team with room. Unrated players and guests use 3. Moving a marker stores integer percentages and unpublishes the draft. PNG generation and Messenger copying run in the browser.

Forecast caches the downtown Orlando National Weather Service hourly grid for 15 minutes. The server selects the period containing the kickoff instant. No player data or venue addresses are sent. A missing forecast never blocks registration. The browser language preference uses local storage and the Vietnamese glossary in Web/wwwroot/js/language.js.

## Captain scope

Squad.CaptainId is a nullable group member ID scoped to one team in one match. Only an organizer can appoint a confirmed, active, non-guest member on that team. League.Tools checks the actor and the current target under the group lock. Move, Pair and Split allow a captain and require the captain and target to be confirmed on the same team before kickoff. The Teams page requests showFormations for active members so assigned sides, coordinates and shared spots are visible before publication. Other dashboard views continue to filter unpublished sides by role. The Teams page omits editing forms and disables markers for viewers. The server checks edit permissions independently. A pairing or coordinate change resets publication for the game. Membership removal, cancellation and transfers clear the appointment. Balancing reserves captain slots first.

## Shared spots

Entry.SharesWith stores the teammate’s signed player key on the dragged entry. The target supplies the visible marker coordinates. The dragged player keeps their own previous spot for separation. Pairing requires two distinct confirmed, unpaired teammates under the group lock. Transfers, cancellations and rebalancing clear affected links. Legacy position columns are retained for compatibility and ignored by the application.

## Alternating captain picks

DraftId is a nullable revision token scoped to a match. StartDraft puts the selected captains on the first two squads in ID order and clears prior lineups. All other confirmed entries have no squad. Picks counts successful selections independently of subsequent removals. Its parity determines the next squad. League.Pick verifies the submitted revision, actor, both captains and unassigned entry under the group lock, then assigns one player, advances Picks and changes DraftId in one transaction. A stale request fails even when the same captain gets another turn. Only captain picks and automatic balancing assign players to sides. The roster team endpoint accepts publication and attendance only. Squad.DefaultSide supplies Red and Blue for missing sides and preserves existing team identities. An organizer can switch to automatic balancing with the current draft revision. Stale requests fail under the group lock.

Room reads use active membership and return player names and team membership to group members. Unpublished formation coordinates, and ratings stay out of this view. Visible tabs check State every 2.5 seconds. A missing captain pauses picks. Replacement preserves the count. Publication requires both captains and an empty pool, and closes the draft.

## Game selection and automatic teams

The Teams action resolves the requested match within the selected club’s upcoming games. The game ID stays in formation links. The balance action loads only that match and its entries, checks organizer access and the draft revision, and creates or retains two sides ordered by squad ID. Replacing a configuration with more than two sides requires the current team count. Confirmed players are assigned in descending skill order, prioritizing the smaller side and then the lower skill total. Waiting and pending registrations stay outside the lineup. The transaction clears the selected match’s draft and returns its formations to unpublished status.

## Draft demo accounts

The draft room renders sample account controls in the refreshing picks panel. The development-only switch checks group access, current captain assignments, confirmed squad membership and the passwordless seeded account identity. The normal pick action still checks the captain and turn under the group lock. No account switching is enabled in production.

## Account creation and game polls

Identity signs new users in without marking their email verified. Registration lands on the approval status page. Approved players can follow local game links after sign-in. Password recovery sends a token to the registered address for password accounts and returns the same response for unknown addresses. Verified email is still required for system administrator grants.

A No vote uses Place.Declined on the member’s registration and consumes no capacity. Switching to No runs the cancellation and promotion rules under the club lock. Rejoining allocates a new queue sequence. Match.PlayersPerSide is optional and copied to weekly games. Capacity remains the authoritative limit so organizers can include substitutes. The two-day captain shortcut uses the club clock and leaves the draft start under organizer control.

## Match day

Matchday commands use League.Locked or Manage. Jersey and score belong to the per-game squad. Presets apply percentages directly to entries, so subsequent edits and exports use the same positions. The visible Teams page polls every six seconds, compares a hash of the projected formation and preserves collapsed fields. Ordinary members receive disabled markers.

New game forms set the voting deadline 12 hours before kickoff. Starting a captain draft sets Closed under the same lock as captain assignment. The deadline remains available for weekly copies. ReconfirmedAt records intent without changing attendance. Cancellation or rescheduling clears that confirmation. LateCancelledAt records a confirmed withdrawal within 24 hours of kickoff, once per game and player. Only the organizer and affected player can see this flag. The payment interface and self check-in action have been retired. Earlier payment fields and attendance records are preserved. Results are recorded against the two squad IDs with per-entry goals and assists keyed by signed player ID. Saving a result completes the match and freezes assignments. A member’s own confirmed entry stores one vote. Only aggregate counts and the viewer’s choice enter the view model. Leaderboards derive from scored games so corrections are reflected on reload.

## FAQ

Desk.Faq allows anonymous readers. Its static rules use native details and summary elements and the existing Vietnamese glossary. Authenticated requests use the dashboard for navigation. The FAQ contains no roster or account data.

## Game navigation

Home, Games and Teams share Board.Upcoming, which includes live games and excludes drafts. A Teams link to a finished or cancelled game redirects to details only when that game is visible to the current member. Invalid profile and settings submissions reload the authorized board to preserve navigation.

### Optional production bootstrap

Before community initialization, the production process can compare the configured database name to `InitializeEmptyDatabase`. A mismatch stops startup. A match runs EF migrations only when the connected database has no user tables. This option is off by default and requires an existing database. It grants no application roles.
