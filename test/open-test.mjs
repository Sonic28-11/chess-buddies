// Open play: the random queue, bots at three strengths, and the study coach.
// No browser: everything here is the server's own contract.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8099);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-open-test');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

let srv = null;
const startServer = async () => {
  srv = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stderr.on('data', (d) => process.stderr.write(d));
  await sleep(1400);
};

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass++;
    console.log('  ok   ' + label);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 300) : ''}`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const person = () => ({ cookie: '' });
async function call(method, pathname, body, who) {
  const headers = { 'content-type': 'application/json' };
  if (who && who.cookie) headers.cookie = who.cookie;
  const res = await fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (who) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (set.length) who.cookie = set.map((c) => c.split(';')[0]).join('; ');
  }
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

await startServer();
const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;

const A = person();
const B = person();
const C = person();
const D = person();

try {
  // ---- the random queue
  const a = await call('POST', '/api/session', { username: 'Rana', password: 'rana-pass-1' }, A);
  ok(a.status === 200, 'a player signs in', a.data);
  const b = await call('POST', '/api/session', { username: 'Tarek', password: 'tarek-pass-1' }, B);
  ok(b.status === 200, 'a second player signs in', b.data);

  const first = await call('POST', '/api/queue', {}, A);
  ok(first.status === 200 && first.data.waiting === true && !first.data.matched, 'the first one waits in the queue', first.data);
  const second = await call('POST', '/api/queue', {}, B);
  ok(second.status === 200 && !!second.data.matched, 'the second one is matched straight away', second.data);
  const code = second.data.matched;
  const pollA = await call('GET', '/api/queue', undefined, A);
  ok(pollA.data.matched === code, 'the waiting side learns the same room on its poll', pollA.data);

  const joinA = await call('POST', `/api/rooms/${code}/join`, {}, A);
  ok(joinA.status === 200 && joinA.data.status === 'playing', 'the matched room is already playing', joinA.data.status);
  const joinB = await call('POST', `/api/rooms/${code}/join`, {}, B);
  const seats = [joinA.data.color, joinB.data.color].sort().join(',');
  ok(seats === 'b,w', 'and both are seated, opposite colours', seats);
  const colours = [joinA.data.you.name, joinB.data.you.name];
  ok(colours.includes('Rana') && colours.includes('Tarek'), 'with the right names', colours);

  const white = joinA.data.color === 'w' ? A : B;
  const black = white === A ? B : A;
  const wState = white === A ? joinA.data : joinB.data;
  const whiteMove = await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' }, white);
  ok(whiteMove.status === 200 && whiteMove.data.moves.length === 1, 'white can move in a matched room', whiteMove.status);
  ok((await call('POST', `/api/rooms/${code}/move`, { from: 'e7', to: 'e5' }, white)).status === 409, 'and only on their own turn');
  const blackMove = await call('POST', `/api/rooms/${code}/move`, { from: 'e7', to: 'e5' }, black);
  ok(blackMove.status === 200 && blackMove.data.moves.length === 2, 'black answers', blackMove.status);
  void wState;

  const leave = await call('POST', '/api/queue/leave', {}, A);
  ok(leave.status === 200, 'leaving the queue is clean', leave.data);

  // ---- a bot room, human white
  const botRoom = await call('POST', '/api/bot', { level: 'easy', color: 'w', time: 10 }, A);
  ok(botRoom.status === 200 && !!botRoom.data.code, 'a bot room is created', botRoom.data);
  ok(botRoom.data.color === 'w' && botRoom.data.level === 'easy', 'with the colour and level asked for', botRoom.data);
  const botCode = botRoom.data.code;
  const botState = await call('GET', `/api/rooms/${botCode}`, undefined, A);
  ok(botState.data.status === 'playing', 'the bot room starts playing at once', botState.data.status);
  ok(botState.data.players.b && botState.data.players.b.name === 'bot-easy', 'the bot sits opposite', botState.data.players);
  ok(botState.data.moves.length === 0, 'and white is to move', botState.data.moves.length);

  await call('POST', `/api/rooms/${botCode}/move`, { from: 'e2', to: 'e4' }, A);
  let after = null;
  for (let i = 0; i < 24; i++) {
    await sleep(400);
    after = await call('GET', `/api/rooms/${botCode}`, undefined, A);
    if (after.data.moves.length >= 2) break;
  }
  ok(after.data.moves.length === 2, 'the bot answers the move on its own', after.data.moves);
  ok(after.data.moves[1].color === 'b', 'with a black move', after.data.moves[1]);
  const hintForBot = await call('POST', `/api/rooms/${botCode}/hint`, {}, A);
  ok(hintForBot.status === 403, 'a plain account still gets no coach in a bot room', hintForBot.status);

  // ---- a bot room, bot white, so it opens
  const botFirst = await call('POST', '/api/bot', { level: 'medium', color: 'b', time: 0 }, A);
  const botFirstCode = botFirst.data.code;
  let opened = null;
  for (let i = 0; i < 24; i++) {
    await sleep(400);
    opened = await call('GET', `/api/rooms/${botFirstCode}`, undefined, A);
    if (opened.data.moves.length >= 1) break;
  }
  ok(opened.data.moves.length === 1 && opened.data.moves[0].color === 'w', 'a bot playing white opens the game itself', opened.data.moves);

  // ---- the study coach, for anyone who asks for it
  const c = await call('POST', '/api/session', { username: 'Mona', password: 'mona-pass-1' }, C);
  ok(c.status === 200 && c.data.coach === false, 'a new account has no coach to begin with', c.data);
  const on = await call('POST', '/api/coach', { on: true }, C);
  ok(on.status === 200 && on.data.coach === true && on.data.coachMode === 'study', 'it can switch the study coach on', on.data);
  const meC = await call('GET', '/api/me', undefined, C);
  ok(meC.data.coach === true && meC.data.coachMode === 'study', 'and the account remembers it', meC.data);

  const studyRoom = await call('POST', '/api/rooms', { color: 'w', time: 10 }, C);
  const studyCode = studyRoom.data.code;
  const d = await call('POST', '/api/session', { username: 'Hany', password: 'hany-pass-1' }, D);
  ok(d.status === 200, 'a second account joins the study room', d.data);
  await call('POST', `/api/rooms/${studyCode}/join`, {}, D);
  const studyState = await call('GET', `/api/rooms/${studyCode}`, undefined, C);
  ok(studyState.data.you.coach === true && studyState.data.you.coachMode === 'study', 'the room says which coach this is', studyState.data.you);
  const studyHint = await call('POST', `/api/rooms/${studyCode}/hint`, {}, C);
  ok(studyHint.status === 200 && studyHint.data.move && studyHint.data.move.from, 'the study coach answers', studyHint.data);
  ok(studyHint.data.move.depth >= 8, 'and it really searched', studyHint.data.move);

  const friendState = await call('GET', `/api/rooms/${studyCode}`, undefined, D);
  ok(friendState.data.you.coach === false, 'the other player has no coach of their own', friendState.data.you);
  ok(!/hint|suggest|bestmove/i.test(JSON.stringify(friendState.data)), 'and nothing about it in their state', Object.keys(friendState.data));
  ok((await call('POST', `/api/rooms/${studyCode}/hint`, {}, D)).status === 403, 'their hint request is refused', 403);

  const off = await call('POST', '/api/coach', { on: false }, C);
  ok(off.status === 200 && off.data.coach === false, 'switching it off works', off.data);
  const offHint = await call('POST', `/api/rooms/${studyCode}/hint`, {}, C);
  ok(offHint.status === 403, 'and the hint stops with it', offHint.status);

  // ---- the owner keeps the deep coach and needs no switch
  const O = person();
  const owner = await call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1', ownerKey }, O);
  ok(owner.status === 200 && owner.data.coach === true && owner.data.isOwner === true, 'the owner signs in with the coach', owner.data);
  const ownerCoach = await call('POST', '/api/coach', { on: false }, O);
  ok(ownerCoach.data.coach === true && ownerCoach.data.coachMode === 'deep', 'and cannot switch the deep coach off', ownerCoach.data);

  // ---- bots stay out of the way of everything else
  const people = await call('GET', '/api/people?q=bot', undefined, A);
  ok(people.status === 200 && people.data.people.length === 0, 'bots never show up in a people search', people.data.people);
  const impostor = await call('POST', '/api/session', { username: 'bot-easy', password: 'impostor-1' }, person());
  ok(impostor.status === 403, 'and nobody can sign up as one', impostor.status);
} catch (err) {
  console.error('crashed', err.message);
  fails.push('crash: ' + err.message);
} finally {
  if (srv) srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  process.exit(1);
}
