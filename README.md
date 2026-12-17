# BALL KNOWLEDGE

Prove you know ball. A competitive multi-sport platform: auctions, drafts, debates, trivia,
GOAT rankings and predictions. **Football and basketball are live**; NFL, tennis, baseball, F1,
cricket, hockey and boxing/MMA are listed as coming soon.
React + TypeScript + Tailwind on the front end, Firebase (Auth, Firestore, Cloud Functions) behind it.

## Game modes

| Mode | Route | How it's played today |
| --- | --- | --- |
| **Auction Mode** (flagship): Classic, Blind, Speed, Draft Auction, Legends | `/games/auction` | vs 1–5 AI managers, then a Squad Battle |
| Draft Battle: snake draft, themed pools, no duplicates | `/games/draft` | vs AI bots or pass-and-play with friends |
| Debate Arena: timed 1v1, rubric-judged | `/arena` | **online, server-verified, ranked** |
| Guess the Player | `/games/knowledge` | vs AI bots |
| Career Challenge: build a squad under a constraint | `/games/challenge` | vs the AI scout's best answer |
| GOAT Rankings: community top-10s, challenge a ranking to a debate | `/games/goat` | **online, server-aggregated** |
| Prediction League: matches and season futures, picks lock on time | `/games/predictions` | **online, server-checked locks** |
| Cross-Sport Challenge: football, basketball, NFL, tennis, random | `/games/cross-sport` | vs AI bot, gives a specialization |
| Hall of Fame | `/hall-of-fame` | live leaders of every ladder |

**Squad Battle score** = 40% player quality + 20% positional balance + 15% chemistry (shared club, weaker for
shared nation) + 15% tactical fit (weakest unit) + 10% budget efficiency (auctions only).

**Ladders**: one Elo rating per sport *and* per mode (`ladders.football.auction`, `ladders.basketball.debate`, …).
Your overall rating is the average of the ladders you've played. Profile level comes from XP and never replaces a ladder.

Player ratings and "BK values" are our own game ratings, not official ones. No official logos or photos are used.

## Public demo (GitHub Pages)

`npm run deploy:pages` builds the site and publishes it to the `gh-pages` branch, which GitHub Pages serves.
With no Firebase project configured, the public site runs as a **browser-only demo** (`src/services/demo.ts`):
no account needed, every mode vs AI bots works, GOAT ballots and predictions work locally, and progress is saved
in that browser. Online debates and shared leaderboards need the real server (see below). On `localhost` the app
uses the emulators instead.

## Adding a sport

A sport is one config file (`src/sports/football.ts`, `basketball.ts`): positions, formations, roster size,
auction budget, athletes, draft pools, career challenges, debate topics, trivia, GOAT lists and prediction events.
Add it to `src/sports/index.ts` and every mode picks it up.

## Run it locally

You need **Node.js 22** (https://nodejs.org) and **Java 25+** (https://adoptium.net, for the Firebase emulators).

```bash
npm install
npm --prefix functions install
npm run dev:all          # Firebase emulators + website at http://localhost:5173
```

In a second terminal, once the emulators say "All emulators ready":

```bash
npm run seed             # adds 10 sample players so the leaderboard isn't empty
```

- Emulator UI (see accounts, Firestore data, function logs): http://127.0.0.1:4000
- Emulator data is wiped when you stop them. Nothing here touches a real Google project.

### Testing an online debate on your own

Create a room in the Arena, then run the bot. It joins from a "second device" as your opponent, and a bot judge joins too:

```bash
npm run bot -- ROOMCODE
```

To test with real people on the same Wi-Fi, run `npm run dev -- --host` and open the Network URL on their phones.

### Tests

```bash
npm test                 # 40 unit tests: ratings, debate, trivia, plus full bot-only auctions in every format,
                         # drafts and every career challenge, for both sports
npm run test:e2e         # 44 checks against the running emulators: ranked debate, per-sport ladders, practice XP,
                         # predictions, GOAT ballots and cheat attempts
```

## How it fits together

```
Browser (React)  ── reads ──▶  Firestore  ◀── writes ──  Cloud Functions (trusted referee)
       └────────── calls createRoom / submitArgument / submitCard / finalizeRoom ──┘
```

**The browser never writes results.** `firestore.rules` lets players read rooms and profiles but not write
them (the one exception is your own favourite club). Every room action is a Cloud Function that checks:

| Check | Where |
| --- | --- |
| Only the player whose turn it is can submit, and only for that turn | `submitArgument` |
| Late arguments (past the clock + 15s grace) are replaced with "(Time expired)" | `submitArgument` |
| A stalled turn can be skipped by anyone in the room once time is up | `skipTurn` |
| Debaters can't judge their own match; one scorecard per judge; scores 0–10 | `submitCard` |
| Only the host closes judging; a match can't be scored twice | `finalizeRoom` |
| Verdict + Elo are computed on the server and written to both players | `finalizeRoom` |
| Usernames are unique; no email or personal data in public profiles | `createProfile` |
| Debate Elo moves only that sport's debate ladder | `finalizeRoom` |
| Practice vs bots: history + capped XP, rate-limited, never moves a ladder | `recordPractice` |
| Predictions: valid option, score matches winner, refused after lock | `submitPrediction` |
| GOAT ballots: 3–10 unique names from the list; ranking recomputed on the server | `submitGoatBallot` |
| GOAT challenge rooms must name two entries on that list | `createRoom` |

The rating and debate logic (`src/services/ratings.ts`, `debate.ts`, `rooms.ts`) is shared: the functions
build bundles it, so the server and the UI can't disagree about the rules.

### Data

| Path | Contents | Written by |
| --- | --- | --- |
| `users/{uid}` | username, club, `ladders.{sport}.{mode}`, games per ladder, overall, XP, W/L | functions (club: owner) |
| `users/{uid}/history/{id}` | match records | functions |
| `usernames/{name}` | uniqueness reservation | functions |
| `rooms/{code}` | topic, players, judges, stage, verdict | functions |
| `rooms/{code}/arguments/{stage_side}` | each argument | functions |
| `rooms/{code}/cards/{judgeUid}` | private scorecards | functions (never readable) |
| `predictions/{eventId}` (+ `/picks/{uid}`) | public pick counts (+ your private pick) | functions |
| `goat/{listId}` (+ `/ballots/{uid}`) | community ranking (+ your ballot) | functions |

### What's verified vs practice

- **Debates: fully server-verified**, ranked or unranked.
- **GOAT rankings and prediction picks: server-checked.**
- **Everything vs AI bots is practice** (auction, draft, knowledge, career challenge, cross-sport). It runs in the
  browser, so the server can't verify it: it saves to history and earns a little XP (capped per day), but never
  moves a ladder. Auction, draft and knowledge ladders go live once those modes run online on the server.
- Prediction events marked **Demo** are made up; settling real ones needs a results feed.
- Rivalry, friend activity and tournaments on Home are still **sample data** (marked "Sample").

## Connecting a real Firebase project

Do these yourself in the Firebase console (https://console.firebase.google.com):

1. **Create a project.** Analytics is optional; you can turn it off.
2. **Authentication → Sign-in method → enable Email/Password.**
3. **Firestore Database → Create database** (production mode; pick a region near you, e.g. `europe-west2`).
4. **Upgrade to the Blaze plan.** Cloud Functions require it. It's pay-as-you-go with a free monthly
   allowance that a class-sized game won't come close to, but it needs a billing account.
   **Set a budget alert** (e.g. $1) in Google Cloud Billing so there are no surprises.
5. **Project settings → Your apps → Add a web app**, then copy its config into a new `.env.local`
   (template: `.env.example`).
6. Then, from this folder:

   ```bash
   npx firebase login
   npx firebase use --add          # pick your project
   npm run deploy                  # uploads firestore.rules + Cloud Functions
   ```

7. **Hosting on Vercel:** import the GitHub repo, add the same `VITE_FIREBASE_*` variables in the
   Vercel project settings, and add your Vercel domain under **Authentication → Settings →
   Authorized domains**. `vercel.json` already makes room links like `/arena/room/ABC234` work.

## Next steps (blueprint)

- Password reset, plus blocking and reporting that a moderator can act on
- Friend lists and private leagues (the Friends tab is ready for it)
- Online multiplayer auctions and drafts run by Cloud Functions (same pattern as debate rooms), which makes
  the auction, draft and knowledge ladders ranked
- Head-to-head squad challenges judged by the community
- Prediction settlement from a results feed + private prediction leagues
- An AI debate opponent (needs an AI model API; `npm run bot` is a scripted test opponent)
- Ranked Knowledge Duels with server-side answers
- Tournaments backed by rooms
- Season soft reset (a scheduled function using `softReset`)
