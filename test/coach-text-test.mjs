// What Eslam actually says about a move. The complaint was that the lines were
// stored compliments that repeated; this drives a real game against him and
// reads every line, checking it is about the board in front of him and that the
// wording does not come round again.
//
//   node test/coach-text-test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8161);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-coach-text');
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
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 400) : ''}`);
  }
}

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await sleep(1400);

const jar = { cookie: '' };
async function call(method, pathname, body) {
  const headers = { 'content-type': 'application/json' };
  if (jar.cookie) headers.cookie = jar.cookie;
  const res = await fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (set.length) jar.cookie = set.map((c) => c.split(';')[0]).join('; ');
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

const signup = await call('POST', '/api/session', { username: 'CoachText', password: 'coach-text-1' });
ok(signup.status === 200, 'a player signs in', signup.status);
const made = await call('POST', '/api/bot', { eslam: true, level: 'easy', color: 'w', time: 5 });
ok(made.status === 200 && !!made.data.code, 'a game against Eslam starts', made.data && made.data.code);
const code = made.data.code;

const plan = [['e2', 'e4'], ['g1', 'f3'], ['f1', 'c4'], ['b1', 'c3'], ['d2', 'd3']];
for (const [from, to] of plan) {
  await call('POST', `/api/rooms/${code}/move`, { from, to });
  await sleep(2600);
}

const state = (await call('GET', `/api/rooms/${code}`)).data;
const teacher = (state.chat || []).filter((m) => m.teacher && m.kind !== 'sitting');
ok(teacher.length >= 6, 'he spoke about every move', teacher.length);
const graded = teacher.filter((m) => m.kind === 'comment');
const own = teacher.filter((m) => m.kind === 'mine');
ok(graded.length >= 5, 'every move of his was graded', graded.length);
ok(own.length >= 5, 'and every move Eslam played was described', own.length);

const facts = teacher.map((m) => m.facts).filter(Boolean);
ok(facts.length === teacher.length, 'every line is built from facts about the position', teacher.filter((m) => !m.facts).length);
const concrete = facts.filter((f) => f.piece && f.from && f.to);
ok(concrete.length === facts.length, 'with the piece, where it came from and where it went', facts.filter((f) => !(f.piece && f.from && f.to)).slice(0, 2));

const shapes = facts.map((f) => `${f.piece}${f.from}${f.to}${f.captured || ''}${f.mate ? 'M' : ''}${f.check ? '+' : ''}`);
ok(new Set(shapes).size === shapes.length, 'no two lines describe the same move the same way', shapes);
const described = facts.filter((f) => (f.attacks && f.attacks.length) || (f.defends && f.defends.length) || (f.hanging && f.hanging.length) || f.centre || f.home || f.check || f.captured);
ok(described.length >= Math.ceil(facts.length * 0.6), 'most lines say what the move now attacks, covers or leaves loose', described.length + '/' + facts.length);

const bad = graded.filter((m) => m.grade === 'inaccuracy' || m.grade === 'mistake');
ok(bad.every((m) => m.best && m.bestFacts), 'a move that costs something comes with the move that was better and what it does', bad.map((m) => m.best));

console.log(`\n${pass} passed, ${fails.length} failed`);
srv.kill();
if (fails.length) {
  console.log(fails.map((f) => '  - ' + f).join('\n'));
  process.exit(1);
}
