import { spawn } from 'node:child_process';
const PORT = 8122, BASE = `http://127.0.0.1:${PORT}`;
const srv = spawn(process.execPath, ['/tmp/cb/server.js'], { env: { ...process.env, PORT: String(PORT), DATA_DIR: '/tmp/cb-record' }, stdio: ['ignore','pipe','pipe'] });
srv.stderr.on('data', d => process.stderr.write(d));
const sleep = ms => new Promise(r => setTimeout(r, ms));
await sleep(1500);
const P = () => ({ cookie: '' });
async function call(m, p, b, who) {
  const h = { 'content-type': 'application/json' };
  if (who && who.cookie) h.cookie = who.cookie;
  const res = await fetch(BASE + p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b) });
  if (who) { const set = res.headers.getSetCookie ? res.headers.getSetCookie() : []; if (set.length) who.cookie = set.map(c => c.split(';')[0]).join('; '); }
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const A = P(), B = P();
await call('POST', '/api/session', { name: 'Mona', password: 'mona-pass-1' }, A);
await call('POST', '/api/session', { name: 'Tarek', password: 'tarek-pass-1' }, B);
const before = await call('GET', '/api/social', undefined, A);
console.log('before', JSON.stringify(before.data.record));
const made = await call('POST', '/api/rooms', { color: 'w', time: 5 }, A);
const code = made.data.code;
await call('POST', `/api/rooms/${code}/join`, {}, B);
await call('POST', `/api/rooms/${code}/resign`, {}, B);
await sleep(300);
const afterA = await call('GET', '/api/social', undefined, A);
const afterB = await call('GET', '/api/social', undefined, B);
console.log('winner', JSON.stringify(afterA.data.record), 'vs', JSON.stringify(afterA.data.friends));
console.log('loser', JSON.stringify(afterB.data.record));
// a bot game counts too, but does not move the rating
const bot = await call('POST', '/api/bot', { level: 'easy', color: 'w', time: 5 }, A);
await call('POST', `/api/rooms/${bot.data.code}/resign`, {}, A);
await sleep(300);
const afterBot = await call('GET', '/api/social', undefined, A);
console.log('after bot resign', JSON.stringify(afterBot.data.record));
srv.kill();
