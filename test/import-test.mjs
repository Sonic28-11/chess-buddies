// A game from outside comes in, and Eslam reads it here.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8201);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-import-test');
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

const PGN = `[Event "Club test"]
[Site "test"]
[White "Alpha"]
[Black "Beta"]
[Result "0-1"]

1. f3 e5 2. g4 Qh4# 0-1
`;

const A = person();
const B = person();
await call('POST', '/api/session', { name: 'Importer', password: 'import-pass-1' }, A);
await call('POST', '/api/session', { name: 'Other', password: 'other-pass-1' }, B);

ok((await call('POST', '/api/import', { text: PGN })).status === 401, 'importing needs a signed-in account');

const junk = await call('POST', '/api/import', { text: 'hello there' }, A);
ok(junk.status === 400, 'something that is not a game is refused', junk);

const broken = await call('POST', '/api/import', { text: '1. e4 e5 2. Qz9' }, A);
ok(broken.status === 400, 'moves that do not replay are refused', broken);

const imported = await call('POST', '/api/import', { text: PGN, color: 'w' }, A);
ok(imported.status === 200 && !!imported.data.id, 'a PGN is accepted', imported.data);
ok(imported.data.moves === 4, 'all four moves came in', imported.data);

const list = await call('GET', '/api/games', undefined, A);
const row = list.data.games[0];
ok(row && row.imported === 'pgn', 'it lands in the archive marked as imported', row);
ok(row.you === 'w' && row.foeName === 'Beta', 'the side he played and the opponent are kept', row);
ok(row.pending === true, 'the review is marked as still running', row.pending);

// the review runs in the background; wait for it
let detail = null;
for (let i = 0; i < 20; i++) {
  await sleep(1000);
  const res = await call('GET', `/api/games/${encodeURIComponent(imported.data.id)}`, undefined, A);
  detail = res.data.game;
  if (detail && detail.teacher && !detail.teacher.pending) break;
}
ok(detail && detail.teacher && !detail.teacher.pending, 'Eslam finishes reading the game', detail && detail.teacher);
ok(detail.teacher.review.length >= 1, 'he found the moves that cost something', detail.teacher.review);
const first = detail.teacher.review[0];
ok(first && first.san && first.reason, 'each note names the move and gives a reason', first);
ok(['f3', 'g4'].includes(first.san), 'the notes are about the moves that were actually bad', first.san);
ok(detail.teacher.grades && detail.teacher.grades.mistake + detail.teacher.grades.inaccuracy >= 1, 'the grades are counted', detail.teacher.grades);
ok(detail.moves.join(' ') === 'f3 e5 g4 Qh4#', 'the moves replay exactly as they were played', detail.moves);

const stranger = await call('GET', `/api/games/${encodeURIComponent(imported.data.id)}`, undefined, B);
ok(stranger.status === 404, 'another account cannot open it', stranger);

srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
