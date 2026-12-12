# Portfolio and CryptoPurrency

This Angular 21 LTS portfolio includes a simulated crypto exchange at `/game`.
Players can choose a starting balance, advance a simulated market, trade
fractional coins and transfer holdings between wallets.

## Local development

Use Node.js 24 and npm with the committed lockfile. Chrome or Chromium is required for Karma.

```sh
npm ci
npm start
```

Open http://localhost:4200/. The application uses the Firebase project configured
in `src/environments`. Use a dedicated development project for manual testing.
The automated checks below use test data.

## Game architecture

Standalone components use the routes in `src/app/app.routes.ts`. Opening
`/game` loads the game routes and login screen. The protected `/game/home`
route loads the trading screen and chart library after authentication.

The game lives in `src/app/crypto-trading-game`. Angular creates one
`GameStore` for each visit to the game screen. The screen reads the
`state()` signal backed by `view$`. Child dialogs call store methods, and leaving
the screen stops its RxJS timer.

- `GameRepository` loads and saves the session and handles cash transfers and
  wallet purchases. `TradingService` handles trades and moving coin holdings.
- `SimulationService` advances the clock, updates wallet prices and records
  daily closes and monthly averages regardless of the visible chart.
- `chartSeries` produces chart data from the selected coin and period.
  Daily charts show the latest 24 hourly quotes. Week and month charts use
  completed days. The annual chart shows completed months.
- Portfolio totals are derived from wallet holdings. The store reuses wallet
  objects so open dialogs keep their selection. Consumers that need a
  historical snapshot should copy the data before the next tick.

Older game records can contain three extra daily values. The loader takes
the first 365 values to preserve the closing price at index 364 used by the
original simulation. The next save writes the normalized history.

## Verification

```sh
npm run build:ci
npm run test:ci
bash tests/firestore-ci.sh
```

GitHub Actions runs these checks on pushes and pull requests. The production
build checks that the portfolio excludes the game and that login excludes
the trading screen and charts. The emulator script requires Java 21, curl
and sha256sum. It verifies the download and stops the emulator on exit.

Set `CHROME_BIN` to the Chromium executable if Karma cannot find Chrome.
The browser tests cover component rendering, session restoration, accounting,
date rollover and order failures.

### Firestore integration test

To run the integration test manually, start the official Firestore emulator with Java in a separate terminal. The
example uses emulator 1.19.8 and Java 21. Run from the repository root.

```sh
curl -fsSL https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar -o /tmp/firestore-emulator.jar
java -jar /tmp/firestore-emulator.jar --host 127.0.0.1 --port 8580 --project_id demo-portfolio --rules firestore.rules
```

Run `npm run test:firestore` in the other terminal. The test connects to that
loopback address with a mock identity. Permission denials are expected for
the cross-account checks and the invalid batch. The process exits with a
nonzero status if a check fails.

## Game data and deployment

- Each trade updates holdings, exchange cash, the player's order counter and
  history in one Firestore transaction. A partial sale reduces the cost basis
  in proportion to the quantity sold. A complete sale frees a wallet slot.
- New orders use generated document IDs and per-player numbers. Existing
  transactions remain readable. Existing account balances and historical
  investment errors are not recalculated.
- Firestore rules restrict game records to their owner. The signed-out
  leaderboard reads `UsersScore` publicly. Review existing records and player
  consent before deployment since this includes player names and join dates.
  Scores and simulated balances are client-calculated. Competitive use would
  require trusted server-side validation.
- Storage rules limit profile pictures to their owner and accept JPEG, PNG,
  WebP and GIF images up to 5 MiB. Treat download URLs as shareable links.
- The old unguarded game setup form at `/resume` has been removed.
  The legacy friends collection remains inaccessible under the default rules.

Test rules in an isolated Firebase project before deploying. The build and
test commands do not deploy the application or change live Firebase rules.
