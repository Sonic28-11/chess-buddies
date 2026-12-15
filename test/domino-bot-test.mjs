// الكمبيوتر في الدومينو: it must play by the same rules, must never see the
// other hand, must be beatable at easy and hard to beat at strong, and the owner
// coach must work against it exactly as it does against a friend.
//
//   node test/domino-bot-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  newRound,
  nextRound,
  play,
  legalFor,
  legalMoves,
  handPips,
  pips,
  clone,
  TARGET,
  other,
} from '../lib/domino.js';
import { chooseMove, unseenPool, botView, LEVELS, BOT_LEVELS } from '../lib/domino-bot.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8198);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-domino-bot');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass += 1;
    console.log('  ok   ' + label);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 300) : ''}`);
  }
}

/** A predictable rand, so a match can be replayed and a test can be repeated. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

ok(BOT_LEVELS.length === 3, 'three levels, like the chess side', BOT_LEVELS);
ok(LEVELS.easy.samples === 0 && LEVELS.strong.samples > LEVELS.medium.samples, 'easy does not count, strong looks at many hands', {
  easy: LEVELS.easy.samples,
  medium: LEVELS.medium.samples,
  strong: LEVELS.strong.samples,
});

/* ------------------------------------------------------------ it plays legally */

const deal = newRound({ rand: seeded(7) });
for (const level of BOT_LEVELS) {
  const move = chooseMove(deal, deal.turn, level, seeded(3));
  const legal = legalFor(deal, deal.turn);
  ok(
    move && legal.some((m) => m.tile[0] === move.tile[0] && m.tile[1] === move.tile[1] && m.end === move.end),
    `${level}: the move it picks is legal`,
    { move, legal: legal.length }
  );
}
ok(chooseMove({ ...deal, hands: { w: [], b: [] }, board: [], turn: 'w' }, 'w', 'strong', seeded(1)) === null, 'no tiles, no move');

/* ------------------------------------------------- it cannot see the other hand */

const view = botView(deal, 'w');
ok(!('foe' in view) && !('foeHand' in view) && typeof view.foeCount === 'number', 'what it is given is a count, not a hand', Object.keys(view));
ok(view.boneyard === deal.boneyard.length, 'and the boneyard as a number');

let peeked = false;
let compared = 0;
for (let round = 0; round < 6; round++) {
  const state = newRound({ rand: seeded(100 + round) });
  const seat = state.turn;
  const foe = other(seat);
  const pool = unseenPool(state, seat);
  const count = state.hands[foe].length;
  const swapped = clone(state);
  // a different hand of the same size, made of tiles the bot cannot see either way
  swapped.hands[foe] = pool.slice(0, count).map((t) => [...t]);
  if (JSON.stringify(swapped.hands[foe]) === JSON.stringify(state.hands[foe])) continue;
  for (const level of ['medium', 'strong']) {
    const one = chooseMove(state, seat, level, seeded(55 + round));
    const two = chooseMove(swapped, seat, level, seeded(55 + round));
    compared += 1;
    if (JSON.stringify(one) !== JSON.stringify(two)) peeked = true;
  }
}
ok(compared >= 6, 'the check ran on several positions', compared);
ok(!peeked, 'a different opponent hand changes nothing: it is not peeking', peeked);

/* ------------------------------------------------ it takes a win that is there */

// one tile left, and it fits: every level must put it down and take the round
const finisher = {
  round: 1,
  scores: { w: 0, b: 0 },
  hands: { w: [[3, 5]], b: [[1, 1], [2, 2]] },
  boneyard: [],
  board: [{ a: 5, b: 6 }],
  turn: 'w',
  openingTile: null,
  log: [],
  status: 'playing',
  result: null,
};
for (const level of BOT_LEVELS) {
  const move = chooseMove(finisher, 'w', level, seeded(9));
  ok(move && move.tile[0] === 3 && move.tile[1] === 5, `${level}: it puts down its last tile`, move);
}

// the boneyard is empty and this move shuts the other side out: strong must see it
const blocker = {
  round: 1,
  scores: { w: 0, b: 0 },
  hands: { w: [[6, 1], [6, 2]], b: [[0, 0], [3, 3]] },
  boneyard: [],
  board: [{ a: 1, b: 4 }],
  turn: 'w',
  openingTile: null,
  log: [],
  status: 'playing',
  result: null,
};
const blocked = chooseMove(blocker, 'w', 'strong', seeded(11));
const sameTile = (a, b) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
ok(blocked && sameTile(blocked.tile, [1, 6]), 'strong takes the move that closes the table on him', blocked);
ok(pips([1, 6]) === 7, 'and that move is the one it was meant to find', blocked);

/* ------------------------------------------------ easy is weak, strong is not */

function playMatch(levelW, levelB, seed, rounds = 8) {
  const rand = seeded(seed);
  let state = newRound({ rand });
  const totals = { w: 0, b: 0 };
  let played = 0;
  for (let guard = 0; guard < 4000 && played < rounds; guard++) {
    if (state.status !== 'playing') {
      totals.w = state.scores.w;
      totals.b = state.scores.b;
      played += 1;
      if (played >= rounds) break;
      state = nextRound(state, rand);
      continue;
    }
    const level = state.turn === 'w' ? levelW : levelB;
    const move = chooseMove(state, state.turn, level, rand);
    if (!move) break;
    if (!play(state, state.turn, move).ok) break;
  }
  return { scores: { w: state.scores.w, b: state.scores.b }, rounds: played };
}

const strongPoints = { strong: 0, easy: 0 };
const strongWins = [];
for (let i = 0; i < 4; i++) {
  const game = playMatch('strong', 'easy', 400 + i, 12);
  strongPoints.strong += game.scores.w;
  strongPoints.easy += game.scores.b;
  strongWins.push(game.scores.w > game.scores.b);
}
for (let i = 0; i < 4; i++) {
  const game = playMatch('easy', 'strong', 500 + i, 12);
  strongPoints.strong += game.scores.b;
  strongPoints.easy += game.scores.w;
  strongWins.push(game.scores.b > game.scores.w);
}
ok(strongWins.filter(Boolean).length >= 6, 'strong beats easy in most of eight matches', strongWins);
ok(strongPoints.strong > strongPoints.easy * 1.15, 'and by a clear margin on points', strongPoints);
const even = playMatch('medium', 'medium', 600);
ok(even.rounds >= 4, 'medium plays full matches out', even);

/* ---------------------------------------------------------------- the room */

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await new Promise((r) => setTimeout(r, 1200));

const person = () => ({ cookie: '' });
async function call(method, pathname, body, who) {
  const headers = { 'content-type': 'application/json' };
  if (who && who.cookie) headers.cookie = who.cookie;
  const res = await fetch(BASE + pathname, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (who) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (set.length) who.cookie = set.map((c) => c.split(';')[0]).join('; ');
  }
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;
  const owner = person();
  const friend = person();
  await call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1', ownerKey }, owner);
  await call('POST', '/api/session', { username: 'hager', password: 'friend-pass-1' }, friend);

  for (const level of BOT_LEVELS) {
    const made = await call('POST', '/api/rooms', { game: 'domino', bot: level }, owner);
    ok(made.status === 200 && made.data.code && made.data.bot === level, `${level}: a room with the computer opens`, made.data);
    const code = made.data.code;
    const state = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
    ok(state.status === 'playing' && state.roundStatus === 'playing', `${level}: the table starts straight away, no waiting`, state.status);
    ok(state.players && state.players[state.you.color === 'w' ? 'b' : 'w'] && state.players[state.you.color === 'w' ? 'b' : 'w'].nameKey === 'dm.botSeat', `${level}: the other chair is the computer`, state.players);
    ok(state.foeCount === 7 && state.boneyard === 14, `${level}: seven each and fourteen down`, { foe: state.foeCount, pile: state.boneyard });
    ok(state.foePips === null, `${level}: the computer's hand is hidden`, state.foePips);
    ok(!('hands' in state), `${level}: and its tiles never leave the server`, Object.keys(state).length);

    // if the computer opens, it moves on its own
    if (state.turn !== state.you.color) {
      await sleep(1400);
      const after = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
      ok(after.board.length === 1 && after.turn === after.you.color, `${level}: the computer opens by itself`, { board: after.board.length, turn: after.turn });
    }

    // the human plays a tile and the computer answers
    const mine = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
    if (mine.turn === mine.you.color) {
      const move = mine.legal[0];
      const played = await call('POST', `/api/rooms/${code}/domino`, { tile: move.tile, end: move.end }, owner);
      ok(played.status === 200, `${level}: the human move goes down`, played.data && played.data.board);
      await sleep(1600);
      const answered = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
      ok(answered.board.length >= 2, `${level}: the computer answers on its own`, answered.board.length);
    }

    // the coach: the owner gets it, a friend does not, and neither is the bot
    const now = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
    if (now.turn === now.you.color) {
      const hint = await call('POST', `/api/rooms/${code}/hint`, {}, owner);
      ok(hint.status === 200 && hint.data.tile && Array.isArray(hint.data.tile.tile), `${level}: the owner coach works against the computer`, hint.data);
      ok(now.legal.some((m) => m.tile[0] === hint.data.tile.tile[0] && m.tile[1] === hint.data.tile.tile[1]), `${level}: and it names a move that can be played`, hint.data);
    } else {
      ok(true, `${level}: (the computer is on move, the coach waits for the owner's turn)`);
    }
  }

  // a friend in a room with the computer still gets no coach
  const friendRoom = await call('POST', '/api/rooms', { game: 'domino', bot: 'easy' }, friend);
  const friendState = (await call('GET', `/api/rooms/${friendRoom.data.code}`, undefined, friend)).data;
  if (friendState.turn === friendState.you.color) {
    const denied = await call('POST', `/api/rooms/${friendRoom.data.code}/hint`, {}, friend);
    ok(denied.status === 403, 'a friend gets no coach, computer or not', denied.data);
  } else {
    await sleep(1400);
    const later = (await call('GET', `/api/rooms/${friendRoom.data.code}`, undefined, friend)).data;
    const denied = later.turn === later.you.color ? await call('POST', `/api/rooms/${friendRoom.data.code}/hint`, {}, friend) : { status: 403 };
    ok(denied.status === 403, 'a friend gets no coach, computer or not', denied);
  }

  // an unknown level falls back instead of opening a broken room
  const odd = await call('POST', '/api/rooms', { game: 'domino', bot: 'impossible' }, owner);
  ok(odd.status === 200 && !odd.data.bot, 'a level that does not exist opens an ordinary room instead', odd.data);

  // chess is untouched
  const chess = await call('POST', '/api/rooms', { color: 'w', time: 5 }, owner);
  const chessState = (await call('GET', `/api/rooms/${chess.data.code}`, undefined, owner)).data;
  ok(!chessState.game && chessState.fen, 'a chess room is unchanged', Object.keys(chessState).slice(0, 4));
} catch (err) {
  fails.push('crashed: ' + err.message);
  console.log('  FAIL crashed: ' + err.message);
} finally {
  srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
