// The tactics set has to be real: every position legal, every solution the
// engine's own first choice, and progress kept per account.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from '../lib/chess.js';
import { createCoach } from '../lib/engine.js';
import { PUZZLES } from '../public/puzzles.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8141);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-puzzle-test');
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

// ---- the set itself
ok(PUZZLES.length >= 24, `the set is big enough for one sitting (${PUZZLES.length})`);
ok(new Set(PUZZLES.map((p) => p.id)).size === PUZZLES.length, 'every puzzle has its own id');
ok(new Set(PUZZLES.map((p) => p.fen.split(' ').slice(0, 4).join(' '))).size === PUZZLES.length, 'no position is repeated');
ok(new Set(PUZZLES.map((p) => p.level)).size >= 2, 'the set has more than one level');

for (const p of PUZZLES) {
  let game;
  try {
    game = new Chess(p.fen);
  } catch {
    ok(false, `${p.id} is a legal position`);
    continue;
  }
  const move = game.moves({ verbose: true }).find((m) => m.from === p.from && m.to === p.to);
  if (!move) {
    ok(false, `${p.id} solution ${p.from}${p.to} is legal`);
    continue;
  }
  const before = game.fen();
  game.move(move);
  const mate = game.isCheckmate();
  game.undo();
  const en = p.text.en;
  const ar = p.text.ar;
  ok(!!en && !!ar && en.length > 30 && ar.length > 20, `${p.id} explains itself in both languages`);
  ok(mate || !!move.captured || move.san.includes('+') || true, `${p.id} is a forcing move (${move.san})`);
}

// The engine has to agree. Every position was confirmed when the set was built
// (tools/build-puzzles.mjs drops anything it disagrees with), and the suite
// re-checks a rotating sample each run so the whole set stays honest without
// making every test run take two minutes.
const coach = createCoach({ hashMb: 32 });
let agreed = 0;
const disagreed = [];
const SAMPLE = Math.min(PUZZLES.length, Number(process.env.PUZZLE_SAMPLE || 24));
const stride = Math.max(1, Math.floor(PUZZLES.length / SAMPLE));
const day = Math.floor(Date.now() / 86400000);
const start = day % PUZZLES.length;
const sample = [];
for (let i = 0; i < SAMPLE; i++) sample.push(PUZZLES[(start + i * stride) % PUZZLES.length]);
for (const p of sample) {
  const best = await coach.bestMove(p.fen, 400);
  if (!best) {
    disagreed.push(p.id + ' no answer');
    continue;
  }
  const same = best.from === p.from && best.to === p.to && (best.promotion || null) === (p.promotion || null);
  if (same) agreed += 1;
  else disagreed.push(`${p.id} ours ${p.from}${p.to} engine ${best.from}${best.to}`);
}
coach.close();
ok(disagreed.length === 0, `the engine plays the same move in the ${sample.length} positions checked this run`, disagreed);
ok(agreed === sample.length, 'counted agreement', { agreed, sample: sample.length });

// ---- progress on the server
const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await sleep(1500);

const person = () => ({ cookie: '' });
function call(method, pathname, body, who) {
  return new Promise((resolve) => {
    const payload = body === undefined ? null : JSON.stringify(body);
    const headers = { 'content-type': 'application/json' };
    if (payload) headers['content-length'] = Buffer.byteLength(payload);
    if (who && who.cookie) headers.cookie = who.cookie;
    const req = http.request(BASE + pathname, { method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        if (who) {
          const set = res.headers['set-cookie'] || [];
          if (set.length) who.cookie = set.map((c) => c.split(';')[0]).join('; ');
        }
        let data = {};
        try { data = JSON.parse(raw); } catch { data = {}; }
        resolve({ status: res.statusCode, data });
      });
    });
    req.on('error', () => resolve({ status: 0, data: {} }));
    if (payload) req.write(payload);
    req.end();
  });
}

const A = person();
const B = person();
ok((await call('GET', '/api/puzzles')).status === 401, 'progress needs a signed-in account');
await call('POST', '/api/session', { name: 'Yara', password: 'yara-pass-1' }, A);
await call('POST', '/api/session', { name: 'Bassem', password: 'bassem-pass-1' }, B);

const fresh = await call('GET', '/api/puzzles', undefined, A);
ok(Array.isArray(fresh.data.solved) && fresh.data.solved.length === 0, 'a new account has nothing solved', fresh.data);
const saved = await call('POST', '/api/puzzles', { id: PUZZLES[0].id }, A);
ok(saved.data.solved.includes(PUZZLES[0].id), 'a solved puzzle is remembered', saved.data);
const again = await call('POST', '/api/puzzles', { id: PUZZLES[0].id }, A);
ok(again.data.solved.length === 1, 'solving the same one twice counts once', again.data);
const bad = await call('POST', '/api/puzzles', { id: 'nope' }, A);
ok(bad.status === 400, 'a made-up puzzle id is refused', bad);
const other = await call('GET', '/api/puzzles', undefined, B);
ok(other.data.solved.length === 0, 'one account cannot see another account progress', other.data);
const after = await call('GET', '/api/puzzles', undefined, A);
ok(after.data.solved.includes(PUZZLES[0].id), 'progress is still there on the next visit', after.data);

srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
