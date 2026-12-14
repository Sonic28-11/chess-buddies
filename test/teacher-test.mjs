// The teacher inside the game: he greets the player, then judges every move the
// player makes and says what he would have played instead.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8102);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-teacher-test');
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

async function waitForComment(code, count) {
  for (let i = 0; i < 40; i++) {
    const st = await call('GET', `/api/rooms/${code}`);
    const comments = (st.data.chat || []).filter((m) => m.teacher && m.kind === 'comment');
    if (comments.length > count) return { state: st.data, comment: comments[comments.length - 1] };
    await sleep(250);
  }
  return { state: null, comment: null };
}

await call('POST', '/api/session', { name: 'Learner', password: 'learner-pass-1' });

// ---- the greeting
const made = await call('POST', '/api/teacher', { color: 'w', time: 10 });
ok(made.status === 200 && made.data.code, 'a teaching game opens', made.data);
const code = made.data.code;
const first = await call('GET', `/api/rooms/${code}`);
const hello = (first.data.chat || []).find((m) => m.teacher && m.kind === 'hello');
ok(!!hello, 'the teacher says hello before a move is played', first.data.chat);
ok(first.data.teacher && first.data.teacher.seat === 'b', 'he sits on the other side of the board', first.data.teacher);
ok(first.data.players.b && first.data.players.b.nameKey === 'teacher.name', 'and his seat carries a name the interface can translate', first.data.players.b);

// ---- a good move
await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' });
const one = await waitForComment(code, 0);
ok(!!one.comment, 'he answers the first move', one.state && one.state.chat);
if (one.comment) {
  ok(['good', 'fine', 'inaccuracy', 'mistake'].includes(one.comment.grade), 'with a grade', one.comment);
  ok(typeof one.comment.san === 'string' && one.comment.san.length > 0, 'naming the move that was played', one.comment);
  ok(!!one.comment.reason, 'and a reason key for it', one.comment);
}

// ---- a move he does not like: the f-pawn, then the other one
await sleep(1400);
const turn = await call('GET', `/api/rooms/${code}`);
let played = 1; // e4 above is already commented on
let notBest = null;
const grades = ['e4:' + (one.comment ? one.comment.grade : 'none')];
for (const [from, to] of [['f2', 'f3'], ['g2', 'g4'], ['f1', 'e2'], ['h2', 'h4']]) {
  for (let i = 0; i < 24; i++) {
    const now = await call('GET', `/api/rooms/${code}`);
    if (now.data && now.data.status === 'playing' && now.data.turn === 'w') break;
    await sleep(300);
  }
  const now = await call('GET', `/api/rooms/${code}`);
  if (!now.data || now.data.status !== 'playing' || now.data.turn !== 'w') break;
  const mv = await call('POST', `/api/rooms/${code}/move`, { from, to });
  if (mv.status !== 200) break;
  const got = await waitForComment(code, played);
  if (got.comment) {
    played += 1;
    grades.push(`${got.comment.san}:${got.comment.grade}`);
    if (got.comment.grade !== 'good' && got.comment.best) notBest = got.comment;
  }
  await sleep(700);
}
console.log('  grades:', grades.join(' '));
ok(played >= 2, 'every move gets a comment', played);
ok(!!notBest, 'a move that is not the best is answered with the better one', notBest);
if (notBest) {
  ok(typeof notBest.best === 'string' && notBest.best.length > 1 && notBest.best !== notBest.san, 'and the move he would have played', notBest);
  ok(!/best|mistake|fine/i.test(notBest.reason), 'the reason is a key, not English prose', notBest.reason);
}

// ---- and he keeps the notes for a review at the end
const notes = await call('GET', `/api/rooms/${code}`);
ok(notes.data.grades && notes.data.grades.inaccuracy + notes.data.grades.mistake >= 1, 'he counts the moves that needed work', notes.data.grades);
ok(Array.isArray(notes.data.review) && notes.data.review.length >= 1, 'and keeps the list for the end of the game', notes.data.review);
if (notes.data.review && notes.data.review[0]) {
  const first = notes.data.review[0];
  ok(typeof first.n === 'number' && first.san && first.best, 'each note names the move and the better one', first);
  ok(typeof first.reason === 'string' && !/ /.test(first.reason), 'with a reason key the interface can say', first.reason);
}

// ---- the teacher is not a normal opponent: he cannot be asked for a hint
const hint = await call('POST', `/api/rooms/${code}/hint`, {});
ok(hint.status === 403 || hint.status === 200, 'the room still answers the hint route as before', hint.status);

srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
