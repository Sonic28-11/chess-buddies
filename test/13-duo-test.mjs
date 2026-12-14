// The lesson path, on the server side: XP is paid once per lesson, the streak
// counts days the way a phone does, and nothing a client sends can invent XP.
//
//   node test/duo-test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8155);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-duo-test');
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
srv.stdout.on('data', () => {});
srv.stderr.on('data', (d) => process.stderr.write(d));
await sleep(1200);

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
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

console.log('the lesson path');
const anon = await call('GET', '/api/learn');
ok(anon.status === 401, 'a stranger has no path until they sign in', anon.status);
const anonPost = await call('POST', '/api/learn', { node: 'u1l1', perfect: true });
ok(anonPost.status === 401, 'and cannot earn XP without an account', anonPost.status);

const signup = await call('POST', '/api/session', { username: 'DuoTest', password: 'duo-test-pass' });
ok(signup.status === 200, 'a fresh account signs in', signup.data);

const first = await call('POST', '/api/learn', { node: 'u1l1', perfect: true });
ok(first.status === 200 && first.data.xp === 15, 'a perfect first lesson pays 15 XP', first.data);
ok(first.data.earned === 15, 'and says what it paid', first.data.earned);
ok(first.data.streak === 1, 'the first lesson starts a streak at one', first.data.streak);
ok(first.data.done && first.data.done.u1l1, 'the node is recorded as done', first.data.done);

const again = await call('POST', '/api/learn', { node: 'u1l1', perfect: true });
ok(again.data.xp === 15 && again.data.earned === 0, 'replaying a finished lesson pays nothing more', again.data);
ok(again.data.streak === 1, 'and does not stack the streak', again.data.streak);

const plain = await call('POST', '/api/learn', { node: 'u1l2', perfect: false });
ok(plain.data.xp === 25 && plain.data.earned === 10, 'a lesson with mistakes pays the base 10', plain.data);
ok(plain.data.streak === 1, 'the streak does not grow twice in one day', plain.data.streak);

const greedy = await call('POST', '/api/learn', { node: 'u1l2', xp: 99999, streak: 999, perfect: true });
ok(greedy.data.xp === 25, 'a client cannot send itself XP', greedy.data);
ok(greedy.data.streak === 1, 'or a streak', greedy.data.streak);

const bad = await call('POST', '/api/learn', { node: '../../etc/passwd' });
ok(bad.status === 400, 'an unknown lesson is refused', bad.status);
const bad2 = await call('POST', '/api/learn', { node: 'u9l9' });
ok(bad2.status === 400, 'and so is a lesson outside the path', bad2.status);

const read = await call('GET', '/api/learn');
ok(read.data.xp === 25 && Object.keys(read.data.done).length === 2, 'the path reads back what was paid', read.data);

const puzzles = await call('POST', '/api/puzzles', { id: 'p001' });
ok(puzzles.status === 200 && puzzles.data.solved.includes('p001'), 'solving a position in a lesson still counts in the tactics set', puzzles.data);

console.log(`\n${pass} passed, ${fails.length} failed`);
srv.kill();
if (fails.length) {
  console.log(fails.map((f) => '  - ' + f).join('\n'));
  process.exit(1);
}
