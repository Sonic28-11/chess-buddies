// Coming back to the site should put you back in the game you left.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8131);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-resume-test');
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
const C = person();
await call('POST', '/api/session', { name: 'Hoda', password: 'hoda-pass-1' }, A);
await call('POST', '/api/session', { name: 'Sherif', password: 'sherif-pass-1' }, B);
await call('POST', '/api/session', { name: 'Nour', password: 'nour-pass-1' }, C);

const signedOut = await call('GET', '/api/resume');
ok(signedOut.status === 401, 'resume needs a signed-in account', signedOut);

const blank = await call('GET', '/api/resume', undefined, C);
ok(blank.data.code === null, 'an account with no game has nothing to resume', blank.data);

// ---- a room waits for the host, and only for the people in it
const made = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code = made.data.code;
ok(!!code, 'room created', made.data);
const mine = await call('GET', '/api/resume', undefined, A);
ok(mine.data.code === code && mine.data.color === 'w', 'the host can come back to their own room', mine.data);
ok(mine.data.status === 'waiting' && mine.data.opponent === null, 'the waiting room says it is waiting', mine.data);
const stranger = await call('GET', '/api/resume', undefined, C);
ok(stranger.data.code === null, 'someone else cannot resume a room they are not in', stranger.data);

// ---- once a second player sits down, both can come back
await call('POST', `/api/rooms/${code}/join`, {}, B);
const host = await call('GET', '/api/resume', undefined, A);
ok(host.data.code === code && host.data.status === 'playing', 'the host resumes a game in progress', host.data);
ok(host.data.opponent === 'Sherif', 'the resume names the opponent', host.data);
const guest = await call('GET', '/api/resume', undefined, B);
ok(guest.data.code === code && guest.data.color === 'b', 'the guest resumes from their own seat', guest.data);
ok(guest.data.opponent === 'Hoda', 'the guest sees the host as the opponent', guest.data);
const outsider = await call('GET', '/api/resume', undefined, C);
ok(outsider.data.code === null, 'a third account still has nothing to resume', outsider.data);

// ---- the moves played are counted, so the card can say how far along it is
await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' }, A);
const afterMove = await call('GET', '/api/resume', undefined, A);
ok(afterMove.data.moves === 1, 'the resume knows how many moves were played', afterMove.data);

// ---- a finished game is not resumable
await call('POST', `/api/rooms/${code}/resign`, {}, B);
const doneA = await call('GET', '/api/resume', undefined, A);
const doneB = await call('GET', '/api/resume', undefined, B);
ok(doneA.data.code === null, 'a resigned game is not offered again to the resigner', doneA.data);
ok(doneB.data.code === null, 'nor to the winner', doneB.data);

// ---- a game against a bot comes back too, and says who is sitting there
const bot = await call('POST', '/api/bot', { color: 'w', level: 'easy', time: 5 }, C);
ok(!!bot.data.code, 'bot game created', bot.data);
const botResume = await call('GET', '/api/resume', undefined, C);
ok(botResume.data.code === bot.data.code, 'a game against a bot can be resumed', botResume.data);
ok(!!botResume.data.opponent, 'the bot game names the opponent', botResume.data);

// ---- the teaching game comes back and is marked as a lesson
const lesson = await call('POST', '/api/teacher', { color: 'w', time: 5 }, C);
ok(!!lesson.data.code, 'teaching game created', lesson.data);
const lessonResume = await call('GET', '/api/resume', undefined, C);
ok(lessonResume.data.code === lesson.data.code, 'the lesson can be resumed', lessonResume.data);
ok(lessonResume.data.teacher === true, 'the resume says the game is a lesson', lessonResume.data);

// ---- the newest game is the one offered
const newer = await call('POST', '/api/bot', { color: 'b', level: 'easy', time: 5 }, C);
const latest = await call('GET', '/api/resume', undefined, C);
ok(latest.data.code === newer.data.code && latest.data.color === 'b', 'only the newest game is offered', latest.data);

// ---- signing out drops the offer
await call('POST', '/api/logout', {}, C);
const afterLogout = await call('GET', '/api/resume', undefined, C);
ok(afterLogout.status === 401, 'signed out means nothing to resume', afterLogout);

srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
