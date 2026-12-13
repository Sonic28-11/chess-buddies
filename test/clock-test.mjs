// Clock tests: the server owns time, nobody gets free time back, and a room
// with no clock can never be lost on time.
//
//   node test/clock-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8097);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-clock-test');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

let srv = null;
function startServer() {
  srv = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stdout.on('data', () => {});
  srv.stderr.on('data', (d) => process.stderr.write(d));
  return new Promise((r) => setTimeout(r, 900));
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
const secs = (ms) => Math.round(ms / 100) / 10;

function rewriteRoomClock(code, clock) {
  const file = path.join(DATA_DIR, 'rooms.json');
  const rooms = JSON.parse(fs.readFileSync(file, 'utf8'));
  const room = rooms.find((r) => r.code === code);
  if (!room) throw new Error(`room ${code} not on disk`);
  room.clock = { ...room.clock, ...clock, turnStartedAt: null };
  fs.writeFileSync(file, JSON.stringify(rooms));
}

await startServer();

const A = person(); // the owner
const B = person(); // a friend
const C = person(); // a spectator

try {
  const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;
  await call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1', ownerKey }, A);
  await call('POST', '/api/session', { username: 'Omar', password: 'omar-pass-1' }, B);
  await call('POST', '/api/session', { username: 'Watching', password: 'watch-pass-1' }, C);

  // ---- the picker's choices, enforced on the server
  const three = (await call('POST', '/api/rooms', { time: 3 }, A)).data;
  const threeState = (await call('GET', `/api/rooms/${three.code}`, undefined, A)).data;
  ok(threeState.timeControl.minutes === 3, 'a 3 minute room keeps its time control', threeState.timeControl);
  ok(threeState.clock.enabled === true && threeState.clock.w === 180000 && threeState.clock.b === 180000, 'both clocks start full', threeState.clock);
  ok(threeState.clock.running === false, 'the clock does not run while the room waits', threeState.clock);

  const odd = (await call('POST', '/api/rooms', { time: 7 }, A)).data;
  const oddState = (await call('GET', `/api/rooms/${odd.code}`, undefined, A)).data;
  ok(oddState.timeControl.minutes === 10, 'a time nobody offers falls back to the house default', oddState.timeControl);

  const noneA = (await call('POST', '/api/rooms', { time: 0 }, A)).data;
  const noneState = (await call('GET', `/api/rooms/${noneA.code}`, undefined, A)).data;
  ok(noneState.timeControl.minutes === 0 && noneState.clock.enabled === false, '"no clock" is a normal choice', noneState.clock);
  const noneB = (await call('POST', '/api/rooms', { time: 'none' }, A)).data;
  ok((await call('GET', `/api/rooms/${noneB.code}`, undefined, A)).data.clock.enabled === false, '"none" is understood as no clock');

  // ---- a real game: the clock runs, and only for the side to move
  const code = three.code;
  await call('POST', `/api/rooms/${code}/join`, {}, A);
  const playing = (await call('POST', `/api/rooms/${code}/join`, {}, B)).data;
  ok(playing.clock.running === true && playing.clock.turn === 'w', 'the clock starts when the second seat fills', playing.clock);

  await sleep(1200);
  const beforeMove = (await call('GET', `/api/rooms/${code}`, undefined, A)).data;
  ok(beforeMove.clock.w < 180000 && beforeMove.clock.b >= 179500, 'only the side to move is charged', {
    w: beforeMove.clock.w,
    b: beforeMove.clock.b,
  });

  const moved = (await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' }, A)).data;
  const wAfterMove = moved.clock.w;
  ok(wAfterMove < 180000 - 900, 'the move charged white for the time it used', secs(180000 - wAfterMove));
  ok(moved.clock.b >= 179500, 'black was not charged while waiting', secs(moved.clock.b));
  ok(moved.moves[0].capture === null && moved.moves[0].check === false, 'a quiet move reports no capture and no check', moved.moves[0]);

  // ---- a reconnect must not hand the time back
  await sleep(1600);
  const reconnect1 = (await call('GET', `/api/rooms/${code}`, undefined, B)).data;
  const reconnect2 = (await call('GET', `/api/rooms/${code}`, undefined, B)).data;
  ok(reconnect2.clock.b < reconnect1.clock.b, 'coming back to the board does not reset the clock', {
    first: secs(reconnect1.clock.b),
    second: secs(reconnect2.clock.b),
  });
  ok(reconnect2.clock.b <= 180000, 'the clock never goes up', secs(reconnect2.clock.b));
  ok(Math.abs(180000 - reconnect2.clock.b - 1600) < 1200, 'about the real time has come off black', secs(180000 - reconnect2.clock.b));

  // a long poll is a reconnect too
  const polled = await call('GET', `/api/rooms/${code}/state?rev=0`, undefined, B);
  ok(polled.status === 200 && polled.data.clock.b <= reconnect2.clock.b, 'the long poll path does not add time', secs(polled.data.clock.b));

  // ---- a capture is a plain fact on the move list
  await call('POST', `/api/rooms/${code}/move`, { from: 'd7', to: 'd5' }, B);
  const captured = (await call('POST', `/api/rooms/${code}/move`, { from: 'e4', to: 'd5' }, A)).data;
  ok(captured.moves.at(-1).capture === 'p', 'a capture names the piece that came off', captured.moves.at(-1));
  const spect = (await call('GET', `/api/rooms/${code}/state?rev=0`, undefined, C)).data;
  ok(spect.moves.at(-1).capture === 'p', 'a spectator sees the same capture', spect.moves.at(-1));

  // ---- the server decides a flag fall, with nobody watching
  const flagRoom = (await call('POST', '/api/rooms', { time: 1 }, A)).data.code;
  await call('POST', `/api/rooms/${flagRoom}/join`, {}, A);
  await call('POST', `/api/rooms/${flagRoom}/join`, {}, B);
  await call('POST', `/api/rooms/${flagRoom}/move`, { from: 'e2', to: 'e4' }, A);
  await sleep(700); // let the room hit the disk
  srv.kill();
  await sleep(400);
  // black is on move with 2.5s left: the flag must fall without any client help
  rewriteRoomClock(flagRoom, { w: 60000, b: 2500 });
  await startServer();
  const resumed = (await call('GET', `/api/rooms/${flagRoom}`, undefined, A)).data;
  ok(resumed.status === 'playing' && resumed.clock.enabled, 'a persisted clock comes back running', resumed.clock);
  ok(resumed.clock.b > 0 && resumed.clock.b <= 2500, 'the saved time is the time that is left', secs(resumed.clock.b));

  await sleep(3200);
  const flagged = (await call('GET', `/api/rooms/${flagRoom}`, undefined, B)).data;
  ok(flagged.status === 'timeout', 'the server ends the game on the flag, with no browser involved', flagged.status);
  ok(flagged.result && flagged.result.winner === 'w' && flagged.result.reason === 'timeout', 'the win goes to the other side', flagged.result);
  ok(flagged.result.flag === 'b', 'and the result says whose flag fell', flagged.result);
  ok(flagged.clock.b === 0 && flagged.clock.running === false, 'the fallen clock sits at zero and stops', flagged.clock);

  ok((await call('POST', `/api/rooms/${flagRoom}/move`, { from: 'e7', to: 'e5' }, B)).status === 409, 'no move after the flag has fallen');
  ok((await call('POST', `/api/rooms/${flagRoom}/resign`, {}, B)).status === 409, 'and no resigning a finished game');
  const late = (await call('GET', `/api/rooms/${flagRoom}`, undefined, A)).data;
  ok(late.status === 'timeout' && late.moves.length === 1, 'the position is frozen where the flag fell', late.status);

  // ---- rematch gives both sides a fresh clock
  await call('POST', `/api/rooms/${flagRoom}/rematch`, {}, A);
  const fresh = (await call('POST', `/api/rooms/${flagRoom}/rematch`, {}, B)).data;
  ok(fresh.status === 'playing' && fresh.clock.w === 60000 && fresh.clock.b === 60000, 'a rematch resets both clocks', fresh.clock);
  ok(fresh.clock.running === true && fresh.clock.turn === 'w', 'and the new game starts on time', fresh.clock);

  // ---- resigning stops the clock
  await sleep(600);
  const resigned = (await call('POST', `/api/rooms/${flagRoom}/resign`, {}, B)).data;
  const r1 = resigned.clock.w;
  await sleep(900);
  const r2 = (await call('GET', `/api/rooms/${flagRoom}`, undefined, A)).data.clock.w;
  ok(r1 === r2, 'a finished game does not keep charging anybody', { r1, r2 });

  // ---- a room with no clock never ends on time
  const nc = noneA.code;
  await call('POST', `/api/rooms/${nc}/join`, {}, A);
  await call('POST', `/api/rooms/${nc}/join`, {}, B);
  await call('POST', `/api/rooms/${nc}/move`, { from: 'd2', to: 'd4' }, A);
  await sleep(2500);
  const ncState = (await call('GET', `/api/rooms/${nc}`, undefined, B)).data;
  ok(ncState.status === 'playing', 'a no-clock game is still going after a wait', ncState.status);
  ok(ncState.clock.enabled === false && ncState.result === null, 'and it has no clock to fall', ncState.clock);
  ok((await call('POST', `/api/rooms/${nc}/move`, { from: 'd7', to: 'd5' }, B)).status === 200, 'the no-clock game is playable');

  // ---- the coach gate is untouched by any of this
  const friendState = (await call('GET', `/api/rooms/${nc}/state?rev=0`, undefined, B)).data;
  const friendJson = JSON.stringify(friendState);
  ok(friendState.you.coach === false, 'a friend is still not the owner');
  ok(!/hint|suggest|bestmove|engine/i.test(friendJson), 'nothing about suggestions is in the state a friend receives', friendJson.slice(0, 200));
  ok(!/hint|suggest|bestmove|engine/i.test(JSON.stringify(ncState.clock)), 'the clock carries nothing extra either');
  ok((await call('POST', `/api/rooms/${nc}/hint`, {}, B)).status === 403, 'a friend asking for a hint still gets 403');
  ok((await call('POST', `/api/rooms/${nc}/hint`, {}, A)).status === 200, 'the owner still gets one');
  ok((await call('POST', `/api/rooms/${nc}/hint`, {}, C)).status === 403, 'a spectator still gets 403');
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
