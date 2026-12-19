// Gogo's table: her account is the only one that gets the welcome, her own
// end-of-game lines, and her name travels with the account, not the browser.
//
//   node test/gogo-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINES, LINES_EN, pickLine, pickGogoHello, GOGO_HELLO, GOGO_HELLO_EN } from '../public/lines.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8141);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-gogo-test');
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
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_KEY: 'cedar-mango-42' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
srv.stdout.on('data', (d) => (log += d));
srv.stderr.on('data', (d) => (log += d));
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

// ---- the lines themselves -------------------------------------------------
console.log('\nthe words');
for (const pool of ['gogoWin', 'gogoLoss', 'gogoDraw']) {
  ok(Array.isArray(LINES[pool]) && LINES[pool].length >= 3, `${pool} has at least three lines`, LINES[pool] && LINES[pool].length);
  ok(Array.isArray(LINES_EN[pool]) && LINES_EN[pool].length >= 3, `${pool} has three in English too`, LINES_EN[pool] && LINES_EN[pool].length);
}
ok(GOGO_HELLO.length >= 3 && GOGO_HELLO_EN.length >= 3, 'the welcome has several lines in both languages');
const herLines = [...LINES.gogoWin, ...LINES.gogoLoss, ...LINES.gogoDraw, ...GOGO_HELLO];
ok(herLines.every((l) => l.includes('جوجو')), 'every line names her');
const otherLines = [...LINES.ownerWin, ...LINES.friendWin, ...LINES.friendLoss, ...LINES.spectator];
ok(herLines.every((l) => !otherLines.includes(l)), 'her lines are not borrowed from the other tables');
ok(
  herLines.some((l) => l.includes('بلاش عياط')) && herLines.some((l) => l.includes('الروح الرياضية')),
  'the loss lines carry the words he asked for',
);
ok(pickLine('gogoLoss', 'ar', 3) === LINES.gogoLoss[3], 'a seeded line is the same for both players');
ok(pickGogoHello('en', 0) === GOGO_HELLO_EN[0], 'the welcome can be picked by seed');

// ---- who is special -------------------------------------------------------
console.log('\nher account');
const gogo = person();
const owner = person();
const ali = person();
const made = await call('POST', '/api/session', { name: 'Gogo', password: 'gogo-pass-1' }, gogo);
ok(made.status === 200 && made.data.vip === true, 'Gogo is marked special when she signs in', made.data);
const me = await call('GET', '/api/me', undefined, gogo);
ok(me.data.vip === true && me.data.name === 'Gogo', '/api/me says so too', me.data);

const own = await call('POST', '/api/session', { name: 'Sonic28_11', password: 'owner-pass-1', ownerKey: 'cedar-mango-42' }, owner);
ok(own.status === 200 && own.data.isOwner === true, 'the owner still signs in as the owner', own.data);
ok(own.data.vip === false, 'the owner is not on the special list', own.data);
ok(!!own.data.coach, 'and still has his own coach', own.data);

await call('POST', '/api/session', { name: 'Ali', password: 'ali-pass-1' }, ali);
const aliMe = await call('GET', '/api/me', undefined, ali);
ok(aliMe.data.vip === false, 'a friend is not special', aliMe.data);

// the name is what counts, not how it was typed
const shouty = person();
const typed = await call('POST', '/api/session', { name: '  gOgO ', password: 'gogo-pass-1' }, shouty);
ok(typed.data.vip === true, 'the same account in any capitalisation is still her', typed.data);

// ---- a loss, a win, a draw ------------------------------------------------
console.log('\nher games');
const room = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
const code = room.data.code;
const seen = await call('GET', `/api/rooms/${code}`, undefined, gogo);
ok(seen.data.you.vip === true, 'the room knows it is her seat', seen.data.you);
await call('POST', `/api/rooms/${code}/join`, {}, ali);

// fool's mate: she is white and gets mated
for (const [who, from, to] of [
  [gogo, 'f2', 'f3'],
  [ali, 'e7', 'e5'],
  [gogo, 'g2', 'g4'],
  [ali, 'd8', 'h4'],
]) {
  const mv = await call('POST', `/api/rooms/${code}/move`, { from, to }, who);
  if (mv.status !== 200) ok(false, `move ${from}${to} was accepted`, mv.data);
}
const lost = await call('GET', `/api/rooms/${code}`, undefined, gogo);
ok(lost.data.status === 'checkmate' && lost.data.result.winner === 'b', 'the game ended in a mate against her', lost.data.result);
const afterLoss = (lost.data.chat || []).filter((m) => m.kind === 'gogo');
ok(afterLoss.length === 1, 'Eslam said one thing after the game', afterLoss.length);
ok(afterLoss[0] && afterLoss[0].tone === 'loss' && afterLoss[0].teacher === true, 'it is a loss line, in his voice', afterLoss[0]);
const herLoss = afterLoss[0] ? pickLine('gogoLoss', 'ar', afterLoss[0].seed) : '';
ok(LINES.gogoLoss.includes(herLoss), 'and it is one of her own loss lines', herLoss);
const aliView = await call('GET', `/api/rooms/${code}`, undefined, ali);
ok(
  (aliView.data.chat || []).filter((m) => m.kind === 'gogo')[0].seed === afterLoss[0].seed,
  'both players read the same sentence',
);

// a win: her opponent resigns
const room2 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
await call('POST', `/api/rooms/${room2.data.code}/join`, {}, ali);
await call('POST', `/api/rooms/${room2.data.code}/move`, { from: 'e2', to: 'e4' }, gogo);
await call('POST', `/api/rooms/${room2.data.code}/resign`, {}, ali);
await sleep(150);
const won = await call('GET', `/api/rooms/${room2.data.code}`, undefined, gogo);
const winLine = (won.data.chat || []).filter((m) => m.kind === 'gogo');
ok(winLine.length === 1 && winLine[0].tone === 'win', 'a win gets a win line', winLine);

// a draw: the fifty-move rule is a long way off, so agree one instead
const room3 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
await call('POST', `/api/rooms/${room3.data.code}/join`, {}, ali);
await call('POST', `/api/rooms/${room3.data.code}/move`, { from: 'e2', to: 'e4' }, gogo);
await call('POST', `/api/rooms/${room3.data.code}/draw`, {}, gogo);
await call('POST', `/api/rooms/${room3.data.code}/draw`, {}, ali);
await sleep(150);
const drew = await call('GET', `/api/rooms/${room3.data.code}`, undefined, gogo);
const drawLine = (drew.data.chat || []).filter((m) => m.kind === 'gogo');
ok(drew.data.status === 'draw' && drawLine.length === 1 && drawLine[0].tone === 'draw', 'a draw gets a draw line', {
  status: drew.data.status,
  line: drawLine,
});

// ---- nobody else gets it --------------------------------------------------
const room4 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, ali);
const fourth = person();
await call('POST', '/api/session', { name: 'Mona', password: 'mona-pass-1' }, fourth);
await call('POST', `/api/rooms/${room4.data.code}/join`, {}, fourth);
await call('POST', `/api/rooms/${room4.data.code}/resign`, {}, fourth);
await sleep(150);
const plain = await call('GET', `/api/rooms/${room4.data.code}`, undefined, ali);
ok((plain.data.chat || []).filter((m) => m.kind === 'gogo').length === 0, 'a game without her stays as it was');
ok(plain.data.you.vip === false, 'and the room does not mark anyone special', plain.data.you);

srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
