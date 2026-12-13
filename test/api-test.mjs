// Server tests: accounts, the coach gate, rules, special moves, restart.
//
//   node test/api-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from '../lib/chess.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8099);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-test');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

let srv = null;
function startServer() {
  srv = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stdout.on('data', () => {});
  srv.stderr.on('data', (d) => process.stderr.write(d));
  return new Promise((r) => setTimeout(r, 1000));
}

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass++;
    console.log(`  ok   ${label}`);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ` -> ${JSON.stringify(extra).slice(0, 400)}` : ''}`);
  }
}

// every "person" is a cookie jar, exactly like a browser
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const A = person(); // the owner: Sonic28_11
const B = person(); // a friend
const C = person(); // a spectator
let room5 = null;

await startServer();

try {
  const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;
  ok(typeof ownerKey === 'string' && ownerKey.length > 6, 'server generated a recovery key', ownerKey);

  // --- accounts
  const stolen = await call('POST', '/api/session', { username: 'Sonic28_11', password: 'anything-1' }, A);
  ok(stolen.status === 403 && stolen.data.needsKey === true, 'the owner name cannot be claimed without the key', stolen.data);

  const owner = await call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1', ownerKey }, A);
  ok(owner.status === 200 && owner.data.coach === true && owner.data.isOwner === true, 'owner account created with the key, coach on', owner.data);

  const sameName = await call('POST', '/api/session', { username: 'sonic28_11', password: 'not-the-password' }, B);
  ok(sameName.status === 401, 'the same name with the wrong password is refused (case-insensitive)', sameName.data);

  const friend = await call('POST', '/api/session', { username: 'Omar', password: 'omar-pass-1' }, B);
  ok(friend.status === 200 && friend.data.coach === false && friend.data.isOwner === false, 'a friend signs up with a name and password, no coach', friend.data);
  ok((await call('GET', '/api/me', undefined, B)).data.coach === false, 'the friend is not flagged as owner by /api/me');

  // --- a room with the owner as white and the friend as black
  const room = (await call('POST', '/api/rooms', {}, A)).data;
  ok(/^[A-Z0-9]{5}$/.test(room.code), 'room code looks right', room.code);
  const code = room.code;

  const stA = (await call('POST', `/api/rooms/${code}/join`, {}, A)).data;
  ok(stA.you.color === 'w' && stA.you.coach === true, 'owner seated white with the coach flag');
  const stB = (await call('POST', `/api/rooms/${code}/join`, {}, B)).data;
  ok(stB.you.color === 'b' && stB.you.coach === false, 'friend seated black, no coach flag');
  ok(stB.status === 'playing', 'game starts once both seats fill', stB.status);

  ok((await call('POST', `/api/rooms/${code}/move`, { from: 'e7', to: 'e5' }, B)).status === 409, 'black cannot move first');
  ok((await call('POST', `/api/rooms/${code}/move`, { from: 'e7', to: 'e5' }, A)).status === 400, 'white cannot move a black piece');
  ok((await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e5' }, A)).status === 400, 'illegal pawn move rejected');
  ok((await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' }, B)).status === 409, 'only the side to move may send a move');

  // --- the coach gate
  ok((await call('POST', `/api/rooms/${code}/hint`, {}, B)).status === 403, 'friend asking for a hint gets 403');
  const hintOwner = (await call('POST', `/api/rooms/${code}/hint`, {}, A)).data;
  ok(hintOwner.move && hintOwner.move.from, 'owner gets a suggestion', hintOwner);
  const s = hintOwner.move;
  ok((await call('POST', `/api/rooms/${code}/move`, { from: s.from, to: s.to, promotion: s.promotion }, A)).status === 200, 'suggested move is legal');
  const friendView = JSON.stringify((await call('GET', `/api/rooms/${code}/state?rev=0`, undefined, B)).data);
  ok(!/hint|suggest/i.test(friendView), 'no hint data in the state a friend receives');
  ok((await call('POST', `/api/rooms/${code}/hint`, {}, A)).status === 409, 'owner cannot ask on the opponent turn');

  // --- the coach is not something the client can assert
  const forged = await call('POST', '/api/rooms/' + code + '/hint', { coach: true, isOwner: true, owner: true }, B);
  ok(forged.status === 403, 'a friend cannot talk their way into a hint', forged.data);

  // --- scholar's mate
  const room2 = (await call('POST', '/api/rooms', {}, A)).data.code;
  await call('POST', `/api/rooms/${room2}/join`, {}, A);
  await call('POST', `/api/rooms/${room2}/join`, {}, B);
  let last;
  for (const [from, to, who] of [
    ['e2', 'e4', A], ['e7', 'e5', B], ['f1', 'c4', A], ['b8', 'c6', B], ['d1', 'h5', A], ['g8', 'f6', B], ['h5', 'f7', A],
  ]) {
    last = await call('POST', `/api/rooms/${room2}/move`, { from, to }, who);
  }
  ok(last.data.status === 'checkmate', "scholar's mate detected", last.data.status);
  ok(last.data.result?.winner === 'w' && last.data.result.reason === 'checkmate', 'winner recorded as white');
  ok((await call('POST', `/api/rooms/${room2}/move`, { from: 'e5', to: 'e4' }, B)).status === 409, 'no moves after the game ends');
  ok((await call('POST', `/api/rooms/${room2}/hint`, {}, A)).status === 409, 'no hint on a finished game');

  // --- castling
  const room3 = (await call('POST', '/api/rooms', {}, A)).data.code;
  await call('POST', `/api/rooms/${room3}/join`, {}, A);
  await call('POST', `/api/rooms/${room3}/join`, {}, B);
  for (const [from, to, who] of [['e2', 'e4', A], ['e7', 'e5', B], ['g1', 'f3', A], ['b8', 'c6', B], ['f1', 'c4', A], ['f8', 'c5', B]]) {
    await call('POST', `/api/rooms/${room3}/move`, { from, to }, who);
  }
  const castle = await call('POST', `/api/rooms/${room3}/move`, { from: 'e1', to: 'g1' }, A);
  ok(castle.status === 200 && castle.data.moves.at(-1).san === 'O-O', 'kingside castling accepted');

  // --- en passant
  const room4 = (await call('POST', '/api/rooms', {}, A)).data.code;
  await call('POST', `/api/rooms/${room4}/join`, {}, A);
  await call('POST', `/api/rooms/${room4}/join`, {}, B);
  for (const [from, to, who] of [['e2', 'e4', A], ['a7', 'a6', B], ['e4', 'e5', A], ['d7', 'd5', B]]) {
    await call('POST', `/api/rooms/${room4}/move`, { from, to }, who);
  }
  const ep = await call('POST', `/api/rooms/${room4}/move`, { from: 'e5', to: 'd6' }, A);
  const epBoard = new Chess(ep.data.fen);
  ok(epBoard.get('d6')?.color === 'w' && !epBoard.get('d5'), 'en passant capture executed', ep.data.fen);

  // --- promotion, resign, rematch
  room5 = (await call('POST', '/api/rooms', {}, A)).data.code;
  await call('POST', `/api/rooms/${room5}/join`, {}, A);
  await call('POST', `/api/rooms/${room5}/join`, {}, B);
  for (const [from, to, who] of [
    ['h2', 'h4', A], ['a7', 'a6', B], ['h4', 'h5', A], ['a6', 'a5', B],
    ['h5', 'h6', A], ['a5', 'a4', B], ['h6', 'g7', A], ['a4', 'a3', B],
  ]) {
    await call('POST', `/api/rooms/${room5}/move`, { from, to }, who);
  }
  ok((await call('POST', `/api/rooms/${room5}/move`, { from: 'g7', to: 'h8' }, A)).status === 400, 'promotion without a piece is rejected');
  const promo = await call('POST', `/api/rooms/${room5}/move`, { from: 'g7', to: 'h8', promotion: 'q' }, A);
  ok(String(promo.data.moves?.at(-1)?.san).startsWith('gxh8=Q'), 'promotion with capture works', promo.data.moves?.at(-1));

  const resign = await call('POST', `/api/rooms/${room5}/resign`, {}, B);
  ok(resign.data.result?.winner === 'w', 'resignation awards the win');
  await call('POST', `/api/rooms/${room5}/rematch`, {}, A);
  const both = await call('POST', `/api/rooms/${room5}/rematch`, {}, B);
  ok(both.data.moves.length === 0 && both.data.status === 'playing', 'rematch resets the board');
  ok(both.data.players.w.name === 'Omar', 'colours swap on rematch');
  ok(both.data.you.coach === false && (await call('GET', '/api/me', undefined, A)).data.coach === true, 'a rematch does not change who anyone is');

  // --- spectator
  await call('POST', '/api/session', { username: 'Watching', password: 'watch-pass-1' }, C);
  ok((await call('POST', `/api/rooms/${room5}/join`, {}, C)).data.you.color === 'spectator', 'third person is a spectator');
  ok((await call('POST', `/api/rooms/${room5}/move`, { from: 'e2', to: 'e4' }, C)).status === 403, 'spectator cannot move');
  ok((await call('POST', `/api/rooms/${room5}/hint`, {}, C)).status === 403, 'spectator cannot ask for hints');

  ok((await call('POST', `/api/rooms/${room5}/chat`, { text: 'good luck' }, B)).status === 200, 'chat accepted');

  // --- long poll
  const before = (await call('GET', `/api/rooms/${room5}/state?rev=0`, undefined, C)).data.rev;
  const poll = call('GET', `/api/rooms/${room5}/state?rev=${before}`, undefined, C);
  await sleep(150);
  await call('POST', `/api/rooms/${room5}/chat`, { text: 'wake up' }, B);
  const polled = await poll;
  ok(polled.data?.rev > before, 'long poll returns on change');

  // --- restart: accounts, sessions and rooms survive
  await sleep(700);
  srv.kill();
  await sleep(400);
  await startServer();
  const afterRestart = (await call('GET', `/api/rooms/${room5}`, undefined, A)).data;
  ok(afterRestart.status === 'playing' && afterRestart.you.coach === true, 'room and coach flag survive a restart', {
    status: afterRestart.status,
    coach: afterRestart.you?.coach,
  });
  ok((await call('GET', '/api/me', undefined, A)).data.isOwner === true, 'the owner account survives a restart');
  ok((await call('POST', `/api/rooms/${room5}/hint`, {}, B)).status === 403, 'the gate still holds after a restart');
  ok((await call('POST', `/api/rooms/${room5}/move`, { from: 'e2', to: 'e4' }, B)).status === 200, 'the game is playable after a restart');
  const again = await call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1' }, A);
  ok(again.status === 200 && again.data.coach === true, 'the owner can sign in again with the same password', again.data);

  // --- recovery key: a friend session can be granted the coach on purpose
  const D = person();
  await call('POST', '/api/session', { username: 'Youssef', password: 'youssef-1' }, D);
  const room6 = (await call('POST', '/api/rooms', {}, D)).data.code;
  await call('POST', `/api/rooms/${room6}/join`, {}, D);
  await call('POST', `/api/rooms/${room6}/join`, {}, A);
  ok((await call('POST', `/api/rooms/${room6}/hint`, {}, D)).status === 403, 'a fresh friend account gets 403 on hints');
  ok((await call('POST', '/api/claim', { key: 'not-the-key' }, D)).status === 403, 'a wrong recovery key is refused');
  ok((await call('POST', '/api/claim', { key: ownerKey }, D)).status === 200, 'the recovery key is accepted');
  ok((await call('GET', '/api/me', undefined, D)).data.coach === true, 'the recovery key switches the coach on for that session');
  ok((await call('POST', `/api/rooms/${room6}/hint`, {}, D)).status === 200, 'and that session now gets a suggestion');
  ok((await call('GET', '/api/me', undefined, C)).data.coach === false, 'the recovery key did not leak to anyone else');

  // --- sign out
  ok((await call('POST', '/api/logout', {}, D)).status === 200, 'sign out works');
  ok((await call('GET', '/api/me', undefined, D)).status === 401, 'the signed-out session is gone');
} catch (err) {
  console.error('crashed', err);
  fails.push('crash: ' + err.message);
} finally {
  if (srv) srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  process.exit(1);
}
