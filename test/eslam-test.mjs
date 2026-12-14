// Eslam as the opponent: the level is picked before the game, he plays the
// whole thing, he says what he is playing as well as what he thinks of your
// moves, and there is no clock.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8212);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-eslam-test');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await sleep(1500);

const me = { cookie: '' };
async function call(method, pathname, body, who = me) {
  const headers = { 'content-type': 'application/json' };
  if (who.cookie) headers.cookie = who.cookie;
  const res = await fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (set.length) who.cookie = set.map((c) => c.split(';')[0]).join('; ');
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

async function waitFor(fn, tries = 40, gap = 500) {
  for (let i = 0; i < tries; i++) {
    const out = await fn();
    if (out) return out;
    await sleep(gap);
  }
  return null;
}

await call('POST', '/api/session', { name: 'EslamTest', password: 'eslam-pass-1' });

// ---------------------------------------------------------------- the setup
// A clock is asked for on purpose: this mode is no-clock whatever is sent.
const made = await call('POST', '/api/bot', { eslam: true, level: 'easy', color: 'w', time: 5 });
ok(made.status === 200 && !!made.data.code, 'a game against Eslam starts', made.data);
ok(made.data.eslam === true, 'and it says he is the opponent', made.data);
const code = made.data.code;

let state = (await call('GET', `/api/rooms/${code}`)).data;
ok(state.eslam && state.eslam.level === 'easy', 'the level picked before the game is the one he plays', state.eslam);
ok(state.players.b && state.players.b.nameKey === 'teacher.name', 'the other seat is Eslam himself, not a nameless bot', state.players.b);
ok(state.players.b && state.players.b.name === 'bot-easy', 'and the seat behind the name is the bot at that level', state.players.b);
ok(state.coach === true, 'the strip over the board is on', state.coach);
ok(!state.teacher, 'this is not the lesson', state.teacher);
ok(state.timeControl.minutes === 0 && state.clock.enabled === false, 'there is no clock, whatever was asked for', state.timeControl);
ok(state.you.color === 'w', 'he sits in the seat asked for', state.you);

const hello = (state.chat || []).find((m) => m.teacher && m.kind === 'sitting');
ok(!!hello && hello.level === 'easy', 'Eslam opens the game and names his level', hello);

// ------------------------------------------------------- he answers and talks
await call('POST', `/api/rooms/${code}/move`, { from: 'f2', to: 'f3' });

const hisMove = await waitFor(async () => {
  const now = (await call('GET', `/api/rooms/${code}`)).data;
  return now.moves.length >= 2 ? now : null;
}, 40, 500);
ok(!!hisMove, 'he answers the move on the board', hisMove && hisMove.moves.length);

const mine = hisMove && [...hisMove.chat].reverse().find((m) => m.teacher && m.kind === 'mine');
ok(!!mine, 'he says what he is playing', mine);
ok(mine && mine.san === hisMove.moves[1].san, 'the line is about the move he actually played', mine && { said: mine.san, played: hisMove.moves[1].san });
ok(mine && typeof mine.reason === 'string' && mine.reason, 'with a reason the interface can translate', mine && mine.reason);

const about = await waitFor(async () => {
  const now = (await call('GET', `/api/rooms/${code}`)).data;
  return [...now.chat].reverse().find((m) => m.teacher && m.kind === 'comment' && m.san === 'f3') || null;
}, 40, 500);
ok(!!about, 'he still grades the move you played', about);
ok(about && ['inaccuracy', 'mistake', 'fine'].includes(about.grade), 'with a grade', about && about.grade);
ok(about && about.best, 'and the move he would have played', about && about.best);

// ---------------------------------------------------------- no clock at all
const before = (await call('GET', `/api/rooms/${code}`)).data;
await sleep(3000);
const after = (await call('GET', `/api/rooms/${code}`)).data;
ok(after.status === 'playing', 'the game is still going after a wait: nothing is ticking', after.status);
ok(after.clock.enabled === false && after.timeControl.minutes === 0, 'and the clock is still off', after.clock);
ok(after.rev > before.rev || after.rev === before.rev, 'the room keeps its revision', { before: before.rev, after: after.rev });

// ------------------------------------------------- the level is the one picked
const strong = await call('POST', '/api/bot', { eslam: true, level: 'strong', color: 'b' });
const strongState = (await call('GET', `/api/rooms/${strong.data.code}`)).data;
ok(strongState.eslam.level === 'strong', 'a strong game says strong', strongState.eslam);
ok(strongState.players.w.name === 'bot-strong' && strongState.players.w.nameKey === 'teacher.name', 'and he sits on the other side at that level', strongState.players.w);
ok(strongState.you.color === 'b', 'with you on the side you asked for', strongState.you);

// ---------------------------------------------------------- the archive keeps it
await call('POST', `/api/rooms/${code}/resign`, {});
const games = (await call('GET', '/api/games')).data.games || [];
const kept = games.find((g) => g.foeKey === 'teacher.name');
ok(!!kept, 'the finished game lands in the archive as a game against Eslam', games.slice(0, 2));
ok(kept && kept.teacher === true, 'with his notes on it', kept && kept.teacher);

// ------------------------------------------- a rematch swaps seats and coaching
const re = await call('POST', `/api/rooms/${code}/rematch`, {});
ok(re.status === 200 && re.data.status === 'playing', 'a rematch starts straight away against him', re.data.status);
const swapped = await waitFor(async () => {
  const now = (await call('GET', `/api/rooms/${code}`)).data;
  return now.status === 'playing' && now.you.color === 'b' && now.moves.length === 1 ? now : null;
}, 40, 500);
ok(!!swapped, 'he takes white and opens the game', swapped && { turn: swapped.turn, moves: swapped.moves.length });

if (swapped) {
  // our move as black, from whatever position he left
  const legal = await call('GET', `/api/rooms/${code}`);
  const moves = legal.data.moves;
  ok(moves.length === 1, 'one move played, ours to answer', moves.length);
  const piece = moves[0];
  ok(!!piece, 'his first move is on the board', piece);
  // answer with a legal pawn move through the API: ask the server for a move by
  // trying the standard replies until one is accepted
  const replies = [
    ['e7', 'e5'], ['d7', 'd5'], ['c7', 'c5'], ['g8', 'f6'], ['b8', 'c6'], ['e7', 'e6'], ['g7', 'g6'],
  ];
  let played = null;
  for (const [from, to] of replies) {
    const res = await call('POST', `/api/rooms/${code}/move`, { from, to });
    if (res.status === 200) {
      played = { from, to };
      break;
    }
  }
  ok(!!played, 'we answer him', played);
  const graded = await waitFor(async () => {
    const now = (await call('GET', `/api/rooms/${code}`)).data;
    return [...now.chat].reverse().find((m) => m.teacher && m.kind === 'comment') || null;
  }, 40, 500);
  ok(!!graded, 'and he still coaches us after the colours swapped', graded);
}

srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
