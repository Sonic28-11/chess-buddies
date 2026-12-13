// The database path: the app talks to a Postgres over its HTTP endpoint, so a
// host with no disk can still keep accounts. The test stands a small server in
// for Neon that speaks the same wire format (see lib/pg-http.js), points the
// real server at it, and then proves the data comes back with the local files
// deleted.
//
//   node test/db-test.mjs
//
import { spawn } from 'node:child_process';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const APP_PORT = Number(process.env.TEST_PORT || 8100);
const FAKE_PORT = APP_PORT + 1;
const BASE = `http://127.0.0.1:${APP_PORT}`;
const ENDPOINT = `http://127.0.0.1:${FAKE_PORT}/sql`;
const CONN = 'postgresql://chess:secret@ep-cool-fake-1234-pooler.us-east-2.aws.neon.tech/neondb';
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-db-test');

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass += 1;
    return;
  }
  fails.push(label);
  console.log(`FAIL  ${label}`, extra === undefined ? '' : JSON.stringify(extra).slice(0, 400));
}

// ---------------------------------------------------------------- the stand-in
const table = new Map(); // `${kind}\u0000${id}` -> {kind, id, doc}
let sawConnectionString = null;
let requests = 0;

function field(name) {
  return { name, dataTypeID: 25 };
}

function runOne({ query, params = [] }) {
  const q = String(query).replace(/\s+/g, ' ').trim();
  if (/^create table if not exists/i.test(q)) {
    return { fields: [], rows: [], rowCount: 0, command: 'CREATE' };
  }
  if (/^select kind, id, doc from chess_kv$/i.test(q)) {
    const rows = [...table.values()].map((r) => [r.kind, r.id, r.doc]);
    return { fields: [field('kind'), field('id'), field('doc')], rows, rowCount: rows.length, command: 'SELECT' };
  }
  if (/^insert into chess_kv/i.test(q)) {
    const [kinds, ids, docs] = params;
    for (let i = 0; i < ids.length; i += 1) {
      table.set(`${kinds[i]}\u0000${ids[i]}`, { kind: kinds[i], id: ids[i], doc: docs[i] });
    }
    return { fields: [], rows: [], rowCount: ids.length, command: 'INSERT' };
  }
  if (/^delete from chess_kv where kind = \$1/i.test(q)) {
    const [kind, ids] = params;
    let removed = 0;
    for (const [key, row] of [...table]) {
      if (row.kind === kind && !ids.includes(row.id)) {
        table.delete(key);
        removed += 1;
      }
    }
    return { fields: [], rows: [], rowCount: removed, command: 'DELETE' };
  }
  throw new Error(`the stand-in does not know this statement: ${q.slice(0, 120)}`);
}

const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => {
    body += c;
  });
  req.on('end', () => {
    requests += 1;
    sawConnectionString = req.headers['neon-connection-string'] || null;
    if (req.method !== 'POST' || !req.url.startsWith('/sql')) {
      res.writeHead(404).end('{}');
      return;
    }
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ message: 'bad json' }));
      return;
    }
    try {
      const out = Array.isArray(payload.queries)
        ? { results: payload.queries.map(runOne) }
        : runOne(payload);
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out));
    } catch (err) {
      res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ message: err.message }));
    }
  });
});

// ------------------------------------------------------------------- the app
let app = null;
function startApp() {
  app = spawn(process.execPath, [SERVER], {
    env: {
      ...process.env,
      PORT: String(APP_PORT),
      DATA_DIR,
      DATABASE_URL: CONN,
      PG_HTTP_ENDPOINT: ENDPOINT,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  app.stdout.on('data', () => {});
  app.stderr.on('data', (d) => process.stderr.write(d));
  return new Promise((r) => setTimeout(r, 1200));
}
function stopApp() {
  if (!app) return Promise.resolve();
  const dead = new Promise((r) => app.once('exit', r));
  app.kill('SIGTERM');
  app = null;
  return dead;
}

function person() {
  const jar = { cookie: '' };
  return async (method, p, body) => {
    const res = await fetch(BASE + p, {
      method,
      headers: { 'content-type': 'application/json', ...(jar.cookie ? { cookie: jar.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) jar.cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
}

async function main() {
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  await new Promise((r) => fake.listen(FAKE_PORT, '127.0.0.1', r));
  await startApp();

  const islam = person();
  const omar = person();
  let r = await islam('POST', '/api/session', { username: 'Islam', password: 'islam-pass-1' });
  ok(r.status === 200, 'an account can be made while the database is the store', r.status);
  await omar('POST', '/api/session', { username: 'Omar', password: 'omar-pass-1' });

  ok(requests > 0 && sawConnectionString === CONN, 'the connection string travels in the Neon header, not in the URL', sawConnectionString);
  ok(!ENDPOINT.includes('secret'), 'and the endpoint itself carries no password');

  await islam('POST', '/api/friends/request', { name: 'Omar' });
  r = await omar('POST', '/api/friends/accept', { name: 'Islam' });
  ok(r.data.friends.some((f) => f.name === 'Islam'), 'friendships go through the database', r.data.friends);

  r = await islam('POST', '/api/challenges', { name: 'Omar', time: 3, color: 'w' });
  const challengeId = r.data.id;
  ok(!!challengeId, 'and so do challenges');

  // wait for the debounced write to land, then stop
  await new Promise((r2) => setTimeout(r2, 800));
  const accountsInDb = [...table.values()].filter((row) => row.kind === 'account');
  ok(accountsInDb.length === 2, 'two accounts are rows in the database', accountsInDb.length);

  await stopApp();

  // wipe every local file: if the data comes back, it came from the database
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const filesLeft = fs.readdirSync(DATA_DIR);
  ok(filesLeft.length === 0, 'the local data folder is empty before the restart', filesLeft);

  await startApp();

  const islam2 = person();
  const omar2 = person();
  r = await islam2('POST', '/api/session', { username: 'Islam', password: 'islam-pass-1' });
  ok(r.status === 200 && r.data.name === 'Islam', 'the account signs in again with nothing on disk', r.status);
  await omar2('POST', '/api/session', { username: 'Omar', password: 'omar-pass-1' });

  const social = (await islam2('GET', '/api/social')).data;
  ok(social.friends.some((f) => f.name === 'Omar'), 'the friendship came back from the database', social.friends);
  ok(
    social.challenges.outgoing.some((c) => c.id === challengeId && c.state === 'open'),
    'and so did the challenge waiting on the other side',
    social.challenges.outgoing
  );

  const omarSocial = (await omar2('GET', '/api/social')).data;
  ok(omarSocial.challenges.incoming.some((c) => c.from === 'Islam'), 'the other side sees it too', omarSocial.challenges.incoming);

  // a challenge still turns into a board
  r = await omar2('POST', '/api/challenges/accept', { id: challengeId });
  ok(r.status === 200 && !!r.data.code, 'and accepting it still makes a room', r.status);
  const room = (await islam2('GET', `/api/rooms/${r.data.code}`)).data;
  ok(room.you.color === 'w' && room.timeControl.minutes === 3, 'with both players seated and the clock asked for', room.you);

  // the coach gate is untouched by any of this
  const hint = await islam2('POST', `/api/rooms/${r.data.code}/hint`, {});
  ok(hint.status === 403, 'a friend still gets nothing from the coach', hint.status);

  // unfriending removes the row rather than leaving it behind
  await islam2('POST', '/api/friends/remove', { name: 'Omar' });
  await new Promise((r2) => setTimeout(r2, 800));
  const islamRow = [...table.values()].find((row) => row.kind === 'account' && row.id === 'islam');
  const doc = JSON.parse(islamRow.doc);
  ok(doc.friends.length === 0, 'the database row is updated, not duplicated', doc.friends);

  await stopApp();
}

try {
  await main();
} catch (err) {
  fails.push('threw: ' + err.message);
  console.log('FAIL  threw', err.stack);
} finally {
  await stopApp();
  fake.close();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
