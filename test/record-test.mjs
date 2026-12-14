// Wins, losses, draws and a rating, written once per finished game.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8123);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-record-test');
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

const fresh = await call('GET', '/api/social', undefined, A);
ok(fresh.data.record && fresh.data.record.rating === 1200 && fresh.data.record.wins === 0, 'a new account starts level with nothing played', fresh.data.record);

// ---- a resigned game counts for both sides, and moves both ratings
const made = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code = made.data.code;
await call('POST', `/api/rooms/${code}/join`, {}, B);
await call('POST', `/api/rooms/${code}/resign`, {}, B);
await sleep(200);
const winner = await call('GET', '/api/social', undefined, A);
const loser = await call('GET', '/api/social', undefined, B);
ok(winner.data.record.wins === 1 && winner.data.record.rating > 1200, 'the winner gets the win and a higher rating', winner.data.record);
ok(loser.data.record.losses === 1 && loser.data.record.rating < 1200, 'the loser gets the loss and a lower rating', loser.data.record);

// ---- the same game is never counted twice
await call('POST', `/api/rooms/${code}/resign`, {}, B);
await sleep(200);
const again = await call('GET', '/api/social', undefined, A);
ok(again.data.record.wins === 1, 'a finished game is counted once, not again', again.data.record);

// ---- a bot game counts, and the bot is rated by its level
const bot = await call('POST', '/api/bot', { level: 'easy', color: 'w', time: 5 }, A);
await call('POST', `/api/rooms/${bot.data.code}/resign`, {}, A);
await sleep(200);
const afterBot = await call('GET', '/api/social', undefined, A);
ok(afterBot.data.record.losses === 1, 'losing to the computer counts as a loss', afterBot.data.record);
ok(afterBot.data.record.rating < again.data.record.rating, 'and costs fewer points than losing to a person would', { before: again.data.record.rating, after: afterBot.data.record.rating });

srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
