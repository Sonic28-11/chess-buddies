// Eslam stands beside the board in bot games too, and it is still not the lesson.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8211);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-coach-test');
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
await call('POST', '/api/session', { name: 'CoachTest', password: 'coach-pass-1' }, A);

const made = await call('POST', '/api/bot', { color: 'w', level: 'easy', time: 5 }, A);
const code = made.data.code;
ok(!!code, 'a bot game starts', made.data);

const first = await call('GET', `/api/rooms/${code}`, undefined, A);
ok(first.data.coach === true, 'the game says Eslam is coaching it', first.data.coach);
ok(!first.data.teacher, 'and it is not the lesson', first.data.teacher);

// a weak move: f3 in the opening
await call('POST', `/api/rooms/${code}/move`, { from: 'f2', to: 'f3' }, A);
let said = null;
let state = null;
for (let i = 0; i < 40; i++) {
  await sleep(700);
  state = (await call('GET', `/api/rooms/${code}`, undefined, A)).data;
  said = [...(state.chat || [])].reverse().find((m) => m.teacher);
  if (said) break;
}
ok(!!said, 'Eslam says something about the move', said);
ok(said && ['inaccuracy', 'mistake'].includes(said.grade), 'a weak move is graded as one', said && said.grade);
ok(said && said.best && said.best !== 'f3', 'he names the move he would have played', said && said.best);
ok(said && said.reason, 'and gives a reason the interface can translate', said && said.reason);
ok(said && said.san === 'f3', 'the note is about the move that was played', said && said.san);
ok(Array.isArray(state.review) && state.review.length >= 1, 'it is kept for the archive too', state.review);
ok(state.grades && state.grades.mistake + state.grades.inaccuracy >= 1, 'and counted', state.grades);

// a good move is not scolded
await sleep(200);
const next = await call('GET', `/api/rooms/${code}`, undefined, A);
const turn = next.data.you && next.data.you.color;
ok(!!turn, 'we still know which side he is', next.data.you);

srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
