// Every finished game is kept, and only the people who played it can open it.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8181);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-archive-test');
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
await call('POST', '/api/session', { name: 'Amira', password: 'amira-pass-1' }, A);
await call('POST', '/api/session', { name: 'Hany', password: 'hany-pass-1' }, B);
await call('POST', '/api/session', { name: 'Rami', password: 'rami-pass-1' }, C);

ok((await call('GET', '/api/games')).status === 401, 'the archive needs a signed-in account');
const empty = await call('GET', '/api/games', undefined, A);
ok(Array.isArray(empty.data.games) && empty.data.games.length === 0, 'a new account has no games yet', empty.data);

// ---- a game between two people
const made = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code = made.data.code;
await call('POST', `/api/rooms/${code}/join`, {}, B);
await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' }, A);
await call('POST', `/api/rooms/${code}/move`, { from: 'e7', to: 'e5' }, B);
const beforeEnd = await call('GET', '/api/games', undefined, A);
ok(beforeEnd.data.games.length === 0, 'a game still being played is not archived yet', beforeEnd.data);

await call('POST', `/api/rooms/${code}/resign`, {}, B);
const listA = await call('GET', '/api/games', undefined, A);
const listB = await call('GET', '/api/games', undefined, B);
ok(listA.data.games.length === 1 && listB.data.games.length === 1, 'both players get the finished game', { a: listA.data.games.length, b: listB.data.games.length });
const rowA = listA.data.games[0];
const rowB = listB.data.games[0];
ok(rowA.id === rowB.id, 'it is the same game for both', { a: rowA.id, b: rowB.id });
ok(rowA.you === 'w' && rowB.you === 'b', 'each one sees it from their own seat', { a: rowA.you, b: rowB.you });
ok(rowA.result.winner === 'w' && rowA.result.reason === 'resignation', 'the result is kept', rowA.result);
ok(rowA.moves === 2, 'the move count is kept', rowA.moves);
ok(rowA.foeName === 'Hany' && rowB.foeName === 'Amira', 'the opponent is named for each side', { a: rowA.foeName, b: rowB.foeName });

const detail = await call('GET', `/api/games/${encodeURIComponent(rowA.id)}`, undefined, A);
ok(detail.status === 200 && Array.isArray(detail.data.game.moves), 'the game opens with its moves', detail.data.game && detail.data.game.moves);
ok(detail.data.game.moves.join(' ') === 'e4 e5', 'the moves are the ones that were played', detail.data.game.moves);

const stranger = await call('GET', `/api/games/${encodeURIComponent(rowA.id)}`, undefined, C);
ok(stranger.status === 404, 'someone who was not at the table cannot open it', stranger);

// ---- a game against the computer is kept for the human only
const bot = await call('POST', '/api/bot', { color: 'w', level: 'easy', time: 5 }, C);
await call('POST', `/api/rooms/${bot.data.code}/resign`, {}, C);
const listC = await call('GET', '/api/games', undefined, C);
ok(listC.data.games.length === 1, 'a game against the computer is archived', listC.data.games.length);
ok(listC.data.games[0].foeBot === 'easy', 'the archive remembers which computer it was', listC.data.games[0].foeBot);
ok(listC.data.games[0].result.winner === 'b', 'losing to the computer is recorded as a loss', listC.data.games[0].result);

// ---- the lesson keeps Eslam's review with the game
const lesson = await call('POST', '/api/teacher', { color: 'w', time: 5 }, C);
await call('POST', `/api/rooms/${lesson.data.code}/move`, { from: 'f2', to: 'f3' }, C);
await sleep(1800);
await call('POST', `/api/rooms/${lesson.data.code}/resign`, {}, C);
const afterLesson = await call('GET', '/api/games', undefined, C);
const lessonRow = afterLesson.data.games[0];
ok(lessonRow.teacher === true, 'the lesson is marked as one', lessonRow.teacher);
const lessonDetail = await call('GET', `/api/games/${encodeURIComponent(lessonRow.id)}`, undefined, C);
ok(lessonDetail.data.game.teacher && Array.isArray(lessonDetail.data.game.teacher.review), 'the lesson carries the review notes', lessonDetail.data.game.teacher);

// ---- newest first, and a finished game is only archived once
const twice = await call('POST', `/api/rooms/${bot.data.code}/resign`, {}, C);
const stillOne = await call('GET', '/api/games', undefined, C);
ok(stillOne.data.games.filter((g) => g.id === listC.data.games[0].id).length === 1, 'resigning twice does not archive it twice', twice.status);
ok(stillOne.data.games[0].id === lessonRow.id, 'the newest game is at the top', stillOne.data.games.map((g) => g.id));

srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
