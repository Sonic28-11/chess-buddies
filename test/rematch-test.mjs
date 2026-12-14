// Another game at once, and the increment on the clock.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8111);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-rematch-test');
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

const who = { cookie: '' };
async function call(method, pathname, body) {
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

await call('POST', '/api/session', { name: 'Again', password: 'again-pass-1' });

// ---- a bot game can be started again at once
const bot = await call('POST', '/api/bot', { level: 'easy', color: 'w', time: 5, inc: 0 });
const code = bot.data.code;
ok(bot.status === 200 && code, 'a bot game opens', bot.data);
await call('POST', `/api/rooms/${code}/resign`, {});
const over = await call('GET', `/api/rooms/${code}`);
ok(over.data.status === 'resigned', 'it can be resigned', over.data.status);
const again = await call('POST', `/api/rooms/${code}/rematch`, {});
ok(again.status === 200 && again.data.status === 'playing', 'and asked for another game without waiting on the bot', again.data.status);
ok(again.data.moves.length === 0, 'the board is fresh', again.data.moves.length);
ok(again.data.you.color === 'b', 'and the colours are swapped', again.data.you.color);
ok(again.data.players.w && /^bot-/.test(again.data.players.w.name), 'the bot took the other seat', again.data.players);

// ---- the same for a teaching game
const teach = await call('POST', '/api/teacher', { color: 'w', time: 5, inc: 0 });
const tcode = teach.data.code;
await call('POST', `/api/rooms/${tcode}/resign`, {});
const teachAgain = await call('POST', `/api/rooms/${tcode}/rematch`, {});
ok(teachAgain.status === 200 && teachAgain.data.status === 'playing', 'a teaching game restarts on one tap too', teachAgain.data.status);
ok(teachAgain.data.teacher && teachAgain.data.teacher.human === 'b', 'with the player on the other side', teachAgain.data.teacher);

// ---- the increment is added after each move
const fast = await call('POST', '/api/bot', { level: 'easy', color: 'w', time: 1, inc: 2 });
ok(fast.status === 200 && fast.data.code, 'a game with an increment opens', fast.data);
await sleep(1100);
const played = await call('POST', `/api/rooms/${fast.data.code}/move`, { from: 'e2', to: 'e4' });
const left = played.data.clock && played.data.clock.w;
ok(typeof left === 'number' && left > 59000, 'the mover gets the 2 seconds back on top of what is left', { left, clock: played.data.clock });
ok(played.data.clock && played.data.clock.inc === 2, 'and the room says it is a +2 game', played.data.clock);

// ---- and a plain clock still has no increment
const plain = await call('POST', '/api/bot', { level: 'easy', color: 'w', time: 5 });
const plainState = await call('GET', `/api/rooms/${plain.data.code}`);
ok(plainState.data.timeControl.inc === 0, 'a game without an increment stays that way', plainState.data.timeControl);

srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
