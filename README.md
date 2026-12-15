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

**If you want accounts to stick, the free instance is not enough.** A free web
service has an ephemeral filesystem: everything under `data/` is wiped on every
deploy, restart and idle spin-down, and free instances cannot attach a disk. The
fix is three settings on a paid instance: attach a disk mounted at `/var/data`,
add the environment variable `DATA_DIR=/var/data`, and deploy. Nothing in the
code changes; `DATA_DIR` is already where it writes. A disk also means one
instance only and a few seconds of downtime per deploy, which is fine for a
private table.

The catch without a disk: rooms and accounts do not survive a restart or a long idle period.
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
- **Accounts are saved on the server**, not in the browser: `data/accounts.json`
  holds the name, a scrypt hash and a salt for each one, and `data/sessions.json`
  keeps the signed-in sessions, so a reload, a closed laptop or a server restart
  does not sign anyone out. Friends and challenges live in the same folder, which
  means they are only as permanent as the disk under it. See **Play over the
  internet** for what that means on a free host.
- **The recovery key** (`data/config.json`, also printed on first start) does two
  things: it lets you create or reclaim the `Sonic28_11` account, and pasting it
  while signing in on any other device switches the coach on for that session, so a
  forgotten password can't lock you out of the joke.

## Friends and challenges

Signing in is worth it because the app remembers who your friends are.

- **Adding someone.** Under **Friends** on the home card, hit *+ add someone* and
  type a name (two letters is enough to search). The list only shows accounts
  that exist, so there is nothing to guess: pick the name, hit *add*. They get a
  request the next time their screen polls, and once they accept you are friends
  on both accounts.
- **Challenging.** Every friend row has a **challenge** button. It uses the
  colour and the time control already picked on the home card, so *white, 5 min*
  on your card means you get white and five minutes. They see a bar over
  whatever screen they are on - `Islam challenges you · 5 min` - with **play**
  and **not now**. Play makes the room and seats both players; the sender's own
  screen walks into the same board on its next poll, with no link to copy. Not
  now, or taking a challenge back from the sender side, clears it on both.
- A challenge waits ten minutes, then quietly expires. Only friends can
  challenge, and only the person it was sent to can accept it.
- Friends, requests and challenges are per account and stored on the server
  (`data/accounts.json`, `data/social.json`), so they are the same on a phone and
  a laptop, and they survive a restart as long as the data folder does.

## The coach (the owner account only)

The server decides who gets a suggestion, from its own records:

- a session whose account is the owner account (`Sonic28_11`), or
- a session that typed the recovery key on purpose.

Nothing on the client can change that. The hint endpoint answers `403` for everyone
else, and the room state they receive has no hint field at all.

The moves come from Stockfish, the same engine the serious chess sites use,
compiled to WebAssembly and vendored under `lib/stockfish/` so the app still
installs nothing and builds nothing. It runs in a worker thread on the server,
never in a browser, and it thinks for about 1.4 seconds per suggestion, which is
depth 13-18 on the free host and far past any club player. Requests are queued
one at a time (`lib/engine.js`), so a bot looking at its reply while the coach
grades a move cannot swallow either search.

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
- **Time controls.** When you make a room you pick 1, 3, 5, 10, 15 or 30 minutes
  per side, or **no clock**, which is an ordinary choice and not a fallback: such
  a game can only end on the board or by resigning. The server owns the clock.
  It stores the milliseconds each side has left and the instant the current turn
  began, charges the side to move for the time that has passed, and decides a
  flag fall itself on a 400 ms tick, so a closed tab, a dead socket, a reload or
  a phone that slept through the whole game all come back to the same numbers,
  and nobody is handed free time. Only the side to move is charged; a move stops
  the clock and hands it over. Below 20 seconds the clock turns amber and ticks,
  and the game ends with `black ran out of time - white wins` in the overlay.
- **Points and captures.** Every capture is worth the usual amount (pawn 1,
  knight and bishop 3, rook 5, queen 9). Each player's card carries the points
  they have taken, and under that number sit the pieces themselves, in the
  colour of the side they came from. The leader's number is the gold one, the
  other side's is quiet. Both come straight from the move list, so they land on
  the capture, read the same for spectators, and clear on a rematch.
- **No sound.** The site is silent: there are no audio files, no WebAudio and no
  mute switch to look after.
- **The feel.** Pieces glide on a 0.24s curve and lift slightly while they
  travel; a captured piece shrinks as it fades. The last move, the picked piece,
  the legal-move dots and the capture rings are the conventions everyone knows
  from chess.com. On a mate the mated king's own square pulses gold and red
  while the result panel waits a beat and a half, so the board is seen first.
- **A queen comes off the board** and the table hears about it: one line in
  Egyptian Arabic over the board for five seconds, cheering whoever took it and
  ribbing whoever lost it. Both players read the same line (the pick is seeded
  from the room and the move, not from the browser), and the pools live in
  `public/lines.js` with the end-of-game ones.
- **The board** draws its pieces in their own layer and moves them by transform,
  so a move glides, a captured piece fades out where it stood, and a phone
  composites the animation instead of re-laying-out sixty-four squares. The
  pieces are real SVG files vendored in `public/pieces/merida`, crisp at any size
  and served from the same host. There is one set and no picker: see **One piece
  set**. Files run along the bottom edge and ranks up the left one, and both
  follow the board when it is flipped for black.
- **The move list** is a plain strip of text under the table-talk panel: `1. e4
  e5  2. Nf3`, wrapping and scrolling on its own. No card, no rows, no header bar.

- "Table talk" is a plain chat for the room.
- When a game ends the board overlay says what happened in English, then drops an
  Egyptian Arabic line under it: praise when the owner account wins (a cheekier
  pool for a mate inside 16 moves, a patient one past 70), self-deprecating lines
  when the owner loses or draws, and friendly ones for everyone else. The rematch
  button sits right under the line. The lines live in `public/lines.js`; edit that
  file to change them, nothing else needs to know.

## Three looks

The table can be dressed three ways. A theme is nothing but a block of CSS
variables in `public/style.css`, so there is one place to switch and no asset to
load:

| Theme | What it is |
| ----- | ---------- |
| `walnut` | walnut and ivory: a wood-grain board in warm browns, ivory and ebony pieces with soft depth, cream paper panels, brass accents, serif headings |
| `club` | the gentlemen's club: deep green baize behind dark green panels, a dark wood board, brass hairlines, ivory pieces |
| `marble` (default) | marble and gold: a pale board with fine veining, glossy black and ivory pieces, a thin gold trim, generous white space |

Default is `marble`; the switch is on the home card under **Look**, and as three small swatches in the
room's top bar, so it can be changed mid-game. The choice is kept in
`localStorage` (`cb.theme`) and is applied before the first paint, so nothing
flashes. Everything is drawn from system fonts and gradients: no webfonts, no
image files, no CDN.

To add a fourth look, copy one `[data-theme="..."]` block and change its values;
no rule below those blocks needs to know about it.

## One piece set

The pieces are the Merida set, vendored as twelve SVG files in
`public/pieces/merida/`. Nothing is fetched from a CDN and the site works with no
network at all. Merida is Armando Hernandez Marroquin's set, GPLv2+, the same
files Lichess ships.

There is no picker: one set everywhere, on every device, in every room, so a
board always looks the same and nobody has to choose. `public/pieces.js` is the
only file that knows the folder name, and it applies to the board, the promotion
picker and the knight in the header mark. The **Look** switcher (three themes)
is untouched.

To change the art, drop twelve `<w|b><KQRBNP>.svg` files into
`public/pieces/merida/` and update the licence note in
`public/pieces/README.md`.

## Two languages

The whole interface is English or Arabic, switched from the button under the
title and remembered in `localStorage` (`cb.lang`). `public/i18n.js` holds one
table per language; English is the source, so a key missing from Arabic falls
back to English rather than blanking the page. Arabic sets `dir="rtl"` on the
page, but the board, the pieces and the square names are pinned to `ltr` so a
chess board never turns around. Arabic is written the way the table talks:
Egyptian colloquial, not formal Arabic.

To add a language: copy the `EN` table, translate it, add the code to `LANGS`,
and add a case in `minutes()` if that language counts differently.

## Open play: a random opponent, bots, and a study coach

Any signed-in account can play without a code or a friend request:

- **Find me an opponent** puts the account in a queue. The next account that asks
  is paired with it into an ordinary room, colours drawn at random, 10 minutes a
  side. Both sides poll `GET /api/queue` every two seconds while they wait, and
  the queue forgets anyone who leaves or goes quiet for two minutes.
- **Bot** seats one of three bot accounts in a normal room and answers every
  human move with the same Stockfish the coach uses, told to play weaker
  (`Skill Level` 2, 8 or 15) and given a shorter think. Bots are real accounts
  marked `isBot`, so the board, the clocks and the rules need to know nothing
  about them; they never appear in a people search and nobody can sign up as one.
- **Play Eslam** (`POST /api/bot` with `eslam: true`) puts Eslam himself in the
  other chair. The level is picked before the game starts (easy, medium or
  strong), there is no clock whatever the request asks for, and he talks through
  the whole game: what he is playing and why, and what he thinks of every move
  you make. His seat is the same account the lesson uses, so the board shows his
  face, and a finished game lands in the archive as a game against him with his
  notes on it. A rematch swaps colours and he keeps coaching your seat.
- **Study coach** is a per-account switch (`POST /api/coach`) that gives any
  account the same coach machinery for itself, at `STUDY_MS` (900ms) instead of
  the owner's `COACH_MS` (3s, roughly 18-20 plies). The owner keeps the deep
  search and cannot switch it off. Everyone else's room state still carries no
  hint, and their hint requests still get a 403.

## تحليل: the analysis tab

A tab that reads games that are already finished. It never suggests a move while
a game is being played: chess.com counts any outside help during a game as
cheating, so this page only opens games that are over.

- **Bring a game**: paste a PGN, or type a chess.com name and pick from the last
  games on it, or paste a game link. The games come from chess.com's public read
  API (`api.chess.com`) through `/api/chesscom/recent`, which caches answers for
  five minutes and gives each visitor a small budget. Nothing is written back to
  chess.com and no login is involved.
- **The engine** is Stockfish, running in the visitor's own browser as a Web
  Worker (`public/engine/`). Nothing is analysed on the server, so the numbers
  cost the host nothing and a phone that is offline for a moment still finishes
  the game it started.
- **What comes out**: a grade for every move (blunder / mistake / inaccuracy, by
  how much of the win chance it gave away), the accuracy of both sides, the eval
  line, where the game turned, the habits that repeat across the games he has
  brought, and two or three things to practise.
- **فكر معايا**: a position from his own game. He says the move and why, and
  only then does the engine answer with its own move and what that move does.

The maths is the published one, not invented: the win-percentage curve and the
per-move accuracy are Lichess's, and a game's accuracy is the harmonic mean of
its moves, so one disaster is not averaged away by forty easy moves. Grades use
win chance, not raw pawns, so a three-pawn slip in an already lost position is
not called a blunder.

## Keeping accounts on a free host

A free host has no disk, so the files in `data/` do not survive a deploy. The
app can keep accounts, sessions, friends and challenges in a hosted Postgres
instead, and a free one is enough for a private table.

1. Make a free database at neon.tech (no card). Copy its connection string: it
   looks like `postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb`.
2. On the host, add one environment variable: `DATABASE_URL` set to that string.
3. Deploy. On first start the app creates its own table (`chess_kv`) and loads
   whatever is already in it.

Nothing else changes: without `DATABASE_URL` the app uses the JSON files in
`DATA_DIR` exactly as before, which is what a local run and the whole test
suite do. The table is created automatically and the connection string is read
from the environment, so it is never in the repo.

Queries go over the database's HTTPS endpoint, not a TCP socket, so the app
still installs nothing: `lib/pg-http.js` is about a hundred lines and speaks the
same wire format Neon's own driver uses. Rooms stay on the local disk in both
modes, since a room is a live thing that ends; a restart restores it and does
not charge anyone for the downtime.

If the database cannot be reached at startup, the server says so and keeps
running on the local files, so the site is never down over it.

## Configuration

| Variable    | Default        | What it does                                  |
| ----------- | -------------- | --------------------------------------------- |
| `PORT`      | `8080`         | Port to listen on                             |
| `HOST`      | `0.0.0.0`      | Interface to bind                             |
| `DATA_DIR`  | `./data`       | Where rooms, sessions and the key are stored  |
| `OWNER_KEY` | generated      | The recovery key. Set your own phrase instead of a random one |
| `OWNER_NAME`| `Sonic28_11`   | The account that gets the coach               |
| `DATABASE_URL` | unset       | A Postgres connection string. Set it and accounts, sessions, friends and challenges live in the database instead of the local files |
| `PG_HTTP_ENDPOINT` | unset | Overrides the HTTP endpoint derived from `DATABASE_URL` (used by the tests, and by a self-hosted proxy) |

## Files

```
server.js              HTTP + WebSocket server, rooms, rules, clocks, the coach gate
lib/chess.js           chess.js 1.4.0 (BSD-2-Clause), vendored so nothing to install
lib/engine.js          the coach: a small client for the Stockfish build
lib/hint-worker.js     runs that engine off the main thread
lib/stockfish/         Stockfish 19 Lite (single-threaded WASM), GPL-3.0, with its licence
lib/store.js           where accounts, sessions, friends and challenges live: Postgres or local files
lib/pg-http.js         a small Postgres client over the database's HTTPS endpoint, no package needed
public/index.html      the two screens
public/app.js          board rendering, moves, clocks, points and captures, sockets
public/pieces.js       the one piece set: file names
public/pieces/merida/  twelve SVGs
public/pieces/README.md  where the piece art comes from and its licence
public/lines.js        the end-of-game lines (edit these freely)
public/style.css       everything visual
public/analysis.css    the analysis tab's own styles, on the same variables
public/analysis.js     the analysis tab: sources, progress, summary, training
public/analysis-core.js  reading a PGN, grading moves, accuracy, habits, the deck
public/analysis-engine.js  a small client for the engine worker in the browser
public/analysis-board.js   the board the training mode shows
public/engine/         Stockfish 19 Lite, served to the browser, GPL-3.0
test/api-test.mjs      server tests: accounts, the coach gate, rules, restart (no deps)
test/clock-test.mjs    the clock: flag falls on the server, no free time, no-clock games
test/lines-test.mjs    the celebration lines: pools, no repeats, no mention of help
test/ui-test.mjs       two-browser test: playing, the coach, the overlay, a phone
test/features-test.mjs clocks, points and captured pieces, the fixed piece set, the board names
test/black-test.mjs    owner plays black: the coach follows his colour, not white
test/social-test.mjs   accounts, friends, challenges, and all of it across a restart
test/db-test.mjs       the database path: accounts come back with the local files deleted
test/friends-test.mjs  two browsers: add a friend, challenge, land on the same board
test/coach-test.mjs    Eslam beside the board in bot games: he grades the move you played
test/eslam-test.mjs    Eslam as the opponent: level up front, no clock, he plays and talks
test/analysis-test.mjs the analysis maths: PGN, grades, accuracy, habits (no browser)
test/analysis-ui-test.mjs the analysis tab on a phone: a real game, both looks, both languages
```

`npm test` runs all of them. The browser suites need puppeteer-core and a local
Chrome, and they are the only part that is not dependency-free:

```bash
npm i puppeteer-core
CHROME=/usr/bin/google-chrome npm test
```

Individual suites: `npm run test:api`, `test:clock`, `test:ui`, `test:features`,
`test:social`, `test:db`, `test:friends`, `npm run test:analysis`.
Set `SHOTS=/some/dir` to keep the screenshots the browser tests take.

## Known limits

- No increments, no draw offers, no undo, no move history beyond the list.
- The analysis engine is the Lite build at depth 11 (15 on the deeper setting):
  it finds the mistakes a person at this level makes, and its own numbers are a
  little kinder than chess.com's game review. The page shows chess.com's number
  next to its own when the game came from there, so the two can be compared.
- A clock keeps running across a server restart from the time it had saved;
  downtime is not charged to the player on move, so a redeploy cannot lose a
  game by itself.
- Rooms live in one process. Two instances behind a load balancer would not see
  each other's rooms.
- The coach is Stockfish 19 Lite on about 1.4 seconds of a free shared CPU,
  roughly depth 13-18. Strong enough to beat any club player, not a grandmaster
  with a long think. `COACH_MS` in the environment raises or lowers the time.
- The Stockfish build is GPL-3.0, so a build that includes it is covered by that
  licence: the source is here and `lib/stockfish/Copying.txt` carries the text.
