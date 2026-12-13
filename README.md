# Chess Club

A small chess site for a private group: anyone with the room code can sit down and
play, and one account (yours) has a coach that suggests a move. Nobody else's
browser ever receives a suggestion, because the gate is on the server.

No dependencies. No accounts. No paid services. Node 18+ is all it needs.

## Run it

```bash
cd chess-buddies
node server.js
```

It prints three things:

```
local:   http://localhost:8080
network: http://192.168.1.24:8080    <- same Wi-Fi, phones can open this
-->  falcon-tiger-42  <--            <- your coach key, see below
```

Open the local URL, sign up with a name and a password, hit **Create a room**. Send
the code (or the `copy link` URL) to a friend. They open the site on their own
phone or laptop, pick a name and password, type the code, and the board starts.

To switch the coach on for your own account the first time, open the
`/?key=...` link the server prints, sign up as `Sonic28_11` and paste the key in
the box that appears. See **Accounts** below.

## Play over the internet

Friends on mobile data need a public address. Two options, both free, neither
needs a card.

### A. Render's free web service (always reachable, no card, no GitHub needed)

Free, 512 MB, sign up with an email address or Google. No payment details, and no
GitHub account: Render deploys from a linked repo, a **public Git repository URL**,
or a prebuilt Docker image.

Free services accept WebSockets, and a service spins down only after 15 minutes
with no incoming HTTP request or WebSocket message, so an open board keeps it awake
(the browser sends a heartbeat every 25 seconds). A cold start takes about a minute.

1. Put this folder in a public repo. Without GitHub, use GitLab: gitlab.com ->
   Register with an email -> New project -> Create blank project -> Public ->
   "+" -> Upload file -> drag this folder in -> Commit. Copy the project URL.
2. render.com -> sign up with Email or Google -> **New +** -> **Web Service** ->
   **Public Git Repository** -> paste the repo URL -> Connect.
3. Language **Node**. Build command: leave it empty (there are no dependencies).
   Start command: `node server.js`. Instance type: **Free**.
4. Environment -> add `OWNER_KEY` with a phrase you choose. This matters here: a
   free service has no persistent disk, so `data/` is wiped whenever it redeploys,
   restarts or spins down, and a generated key would change with it. With your own
   `OWNER_KEY`, re-opening `/?key=YOUR-PHRASE` on your phone puts the coach back.
5. Create it, wait for `https://something.onrender.com`, open it, and send friends
   `https://something.onrender.com/#CODE`.

The catch: rooms and accounts do not survive a restart or a long idle period.
Everyone signs in again with the same name and password (accounts are re-created on
first sign-in), and you re-open the `/?key=` link once. If you keep a tab open the
heartbeat holds the service awake for the whole session.

### B. Railway's free plan (rooms survive restarts)

$0/month, no card, 1 vCPU / 0.5 GB RAM, and 0.5 GB of volume storage. Mount the
volume at `/app/data` and set `DATA_DIR=/app/data`, and rooms, sessions and the
coach flag all survive restarts and redeploys. Apps sleep when idle and wake on
request.

### C. A tunnel from your own laptop (no account at all)

Hugging Face Spaces used to be the easy no-account option for this, but Docker and
Gradio Spaces now require a paid plan, so it is out. Northflank wants a card,
Railway wants GitHub, Replit has no free always-on server.

```bash
cloudflared tunnel --url http://localhost:8080
```

It prints a temporary `https://....trycloudflare.com` address to share. Anyone
with the URL can open the site; they still need the room code to play. The URL
dies when you stop the process and a new one is issued next time, and the laptop
has to stay awake. In exchange the room data lives on your own disk.

Either way the app speaks WebSockets for live moves and falls back to
long-polling if a host or network blocks them, so a game still plays, just with a
fraction of a second of delay.

## Accounts

Everyone has a name and a password, and the first sign-in with a name creates it.

- **Your account is `Sonic28_11`.** That name is reserved: creating it needs the
  recovery key once, so nobody can grab it first. Type the name, pick a password
  you'll remember, paste the recovery key into the box that appears, and you're in.
  After that it's just name + password, and the browser keeps you signed in with a
  cookie for about a year.
- **Friends** open the site, type any name and any password of their own, and they
  have an account. No email, no confirmation.
- Signing in again with the same name and password on another device gives the same
  account. A wrong password is refused, whatever name it's paired with.
- **The recovery key** (`data/config.json`, also printed on first start) does two
  things: it lets you create or reclaim the `Sonic28_11` account, and pasting it
  while signing in on any other device switches the coach on for that session, so a
  forgotten password can't lock you out of the joke.

## The coach (the owner account only)

The server decides who gets a suggestion, from its own records:

- a session whose account is the owner account (`Sonic28_11`), or
- a session that typed the recovery key on purpose.

Nothing on the client can change that. The hint endpoint answers `403` for everyone
else, and the room state they receive has no hint field at all.

How it feels on your device:

- Press **H** (or press and hold your own name card on a phone) to turn the coach on
  and off. A small "coach on" toast confirms it, and nothing else changes.
- When it is your turn, the piece it likes glows softly with a thin arrow, and one
  muted line under the board reads the move: `✦ Nf3 · +0.3`, `✦ Qxf7# · mate in 1`.
  It follows whichever colour you are.
- It disappears on your opponent's turn, when a game ends, and when you turn it off.

What it can't hide: anyone looking over your shoulder, and anyone who has the
recovery key or reads `public/app.js`. A curious friend can see that a coach
feature exists in the source; they still get a `403` and no move. Treat the
recovery key like a password.

### If you forget your password

Open `/?key=YOUR-RECOVERY-KEY` on the device, sign in with any account (or make a
new one), and the coach switches on for that session. To get the `Sonic28_11` name
itself back on a fresh server, delete its entry from `data/accounts.json` and sign
in again with the key.

## How it plays

- Server-side rules: every move is checked with a full chess engine (castling,
  en passant, promotion, check, checkmate, stalemate, threefold, fifty-move,
  insufficient material). A tampered client can't make an illegal move.
- Click a piece, then click its destination. Promotion asks which piece.
- Resign takes two taps. After a game ends either player can hit **rematch**, and
  when both do the colours swap.
- A third person who opens the code watches as a spectator and cannot move.
- "Table talk" is a plain chat for the room.
- When a game ends the board overlay says what happened in English, then drops an
  Egyptian Arabic line under it: praise when the owner account wins (a cheekier
  pool for a mate inside 16 moves, a patient one past 70), self-deprecating lines
  when the owner loses or draws, and friendly ones for everyone else. The rematch
  button sits right under the line. The lines live in `public/lines.js`; edit that
  file to change them, nothing else needs to know.

## Configuration

| Variable    | Default        | What it does                                  |
| ----------- | -------------- | --------------------------------------------- |
| `PORT`      | `8080`         | Port to listen on                             |
| `HOST`      | `0.0.0.0`      | Interface to bind                             |
| `DATA_DIR`  | `./data`       | Where rooms, sessions and the key are stored  |
| `OWNER_KEY` | generated      | The recovery key. Set your own phrase instead of a random one |
| `OWNER_NAME`| `Sonic28_11`   | The account that gets the coach               |

## Files

```
server.js              HTTP + WebSocket server, rooms, rules, the coach gate
lib/chess.js           chess.js 1.4.0 (BSD-2-Clause), vendored so nothing to install
lib/engine.js          alpha-beta search with piece-square tables
lib/hint-worker.js     runs the engine off the main thread
public/index.html      the two screens
public/app.js          board rendering, moves, sockets, the coach UI
public/lines.js        the end-of-game lines (edit these freely)
public/style.css       everything visual
test/api-test.mjs      server tests: accounts, the coach gate, rules, restart (no deps)
test/ui-test.mjs       two-browser test, needs puppeteer-core installed separately
test/black-test.mjs    owner plays black: the coach follows his colour, not white
test/lines-test.mjs    the celebration lines: pools, no repeats, no mention of help
```

`npm test` runs the server tests (no dependencies). The two browser tests need
puppeteer-core and a local Chrome:

```bash
npm i puppeteer-core
CHROME=/usr/bin/google-chrome node test/ui-test.mjs
CHROME=/usr/bin/google-chrome node test/black-test.mjs
```

## Known limits

- No clocks, no draw offers, no undo, no move history beyond the list.
- Rooms live in one process. Two instances behind a load balancer would not see
  each other's rooms.
- The engine searches about a second per suggestion, so it plays like a decent
  club player, not a grandmaster.
