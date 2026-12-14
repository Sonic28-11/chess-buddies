// A draw by agreement, and a move taken back, between two people.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8117);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-draw-test');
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

const A = person();
const B = person();
await call('POST', '/api/session', { name: 'Mona', password: 'mona-pass-1' }, A);
await call('POST', '/api/session', { name: 'Tarek', password: 'tarek-pass-1' }, B);

// ---- a draw by agreement
const made = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code = made.data.code;
await call('POST', `/api/rooms/${code}/join`, {}, B);
const offered = await call('POST', `/api/rooms/${code}/draw`, { action: 'offer' }, A);
ok(offered.data.draw && offered.data.draw.w === true && offered.data.draw.b === false, 'the offer is on the table', offered.data.draw);
ok(offered.data.status === 'playing', 'and the game is still going while they think', offered.data.status);
const seen = await call('GET', `/api/rooms/${code}`, undefined, B);
ok(seen.data.draw && seen.data.draw.w === true, 'the other side can see the offer', seen.data.draw);
const agreed = await call('POST', `/api/rooms/${code}/draw`, { action: 'offer' }, B);
ok(agreed.data.status === 'draw', 'accepting ends it as a draw', agreed.data.status);
ok(agreed.data.result && agreed.data.result.reason === 'agreement', 'with the reason named', agreed.data.result);

// ---- and a draw that is turned down
const made2 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code2 = made2.data.code;
await call('POST', `/api/rooms/${code2}/join`, {}, B);
await call('POST', `/api/rooms/${code2}/draw`, { action: 'offer' }, A);
const no = await call('POST', `/api/rooms/${code2}/draw`, { action: 'decline' }, B);
ok(no.data.status === 'playing' && no.data.draw.w === false && no.data.draw.b === false, 'a declined draw leaves the game alone', no.data);

// ---- a move taken back
const made3 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code3 = made3.data.code;
await call('POST', `/api/rooms/${code3}/join`, {}, B);
await call('POST', `/api/rooms/${code3}/move`, { from: 'e2', to: 'e4' }, A);
await call('POST', `/api/rooms/${code3}/move`, { from: 'e7', to: 'e5' }, B);
const before = await call('GET', `/api/rooms/${code3}`, undefined, A);
ok(before.data.moves.length === 2, 'two moves on the board', before.data.moves.map((m) => m.san));
const asked = await call('POST', `/api/rooms/${code3}/takeback`, { action: 'offer' }, A);
ok(asked.data.takeback && asked.data.takeback.w === true, 'the takeback is asked for', asked.data.takeback);
const allowed = await call('POST', `/api/rooms/${code3}/takeback`, { action: 'offer' }, B);
ok(allowed.data.moves && allowed.data.moves.length === 0, 'allowing it puts the moves back', allowed.data);
ok(allowed.data.turn === 'w', 'and it is the asker to move again', allowed.data.turn);
ok(allowed.data.status === 'playing', 'the game carries on', allowed.data.status);

// ---- only the side to move can ask
await call('POST', `/api/rooms/${code3}/move`, { from: 'd2', to: 'd4' }, A);
const late = await call('POST', `/api/rooms/${code3}/takeback`, { action: 'offer' }, A);
ok(late.status === 409, 'asking out of turn is refused', late.status);

// ---- a spectator cannot ask at all
const C = person();
await call('POST', '/api/session', { name: 'Sami', password: 'sami-pass-1' }, C);
const outsider = await call('POST', `/api/rooms/${code3}/draw`, { action: 'offer' }, C);
ok(outsider.status === 403, 'a spectator cannot offer a draw', outsider.status);

srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
