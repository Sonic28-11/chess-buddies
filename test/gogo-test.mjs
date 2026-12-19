// Gogo's table: her account is the only one that gets the welcome, her own
// end-of-game lines, and her name travels with the account, not the browser.
// The lines are built from parts, so the checks here are about the machine:
// how many lines it can make, that they are all different, and that they read
// as Egyptian Arabic addressed to her.
//
//   node test/gogo-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GOGO, GOGO_TONES, gogoLine, gogoCombos } from '../public/gogo-lines.js';
import { GOGO_HELLO, GOGO_HELLO_EN, pickGogoHello } from '../public/lines.js';
import { playedWell, toneFor, isVipName } from '../lib/gogo.js';
import { Chess } from '../lib/chess.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8141);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-gogo-test');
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

// ---- the words ------------------------------------------------------------
console.log('\nthe words');
for (const lang of ['ar', 'en']) {
  const book = GOGO[lang];
  ok(book.open.length >= 10 && book.end.length >= 10, `${lang}: several ways in and out`, book.open.length);
  ok(GOGO_TONES.every((tone) => book.emoji[tone] && book.emoji[tone].length >= 5), `${lang}: each case has its own emoji`, Object.keys(book.emoji));
  ok(!book.emoji.loss.some((e) => book.emoji.win.includes(e) && e === '🎉'), `${lang}: a loss never ends on a party popper`);
  for (const tone of GOGO_TONES) {
    ok(Array.isArray(book.note[tone]) && book.note[tone].length >= 10, `${lang}/${tone}: a real bank of what happened`, book.note[tone] && book.note[tone].length);
    ok(Array.isArray(book.push[tone]) && book.push[tone].length >= 8, `${lang}/${tone}: a real bank of pushes`, book.push[tone] && book.push[tone].length);
    const combos = gogoCombos(tone, lang);
    ok(combos >= (lang === 'ar' ? 50000 : 5000), `${lang}/${tone}: thousands of different lines`, combos);
  }
}

// every way in names her, so no line is anonymous
for (const lang of ['ar', 'en']) {
  const name = lang === 'ar' ? 'جوجو' : 'Gogo';
  ok(GOGO[lang].open.every((l) => l.includes(name)), `${lang}: every way in names her`);
  const all = [...GOGO[lang].open, ...GOGO[lang].end, ...GOGO_TONES.flatMap((tone) => [...GOGO[lang].note[tone], ...GOGO[lang].push[tone]])];
  ok(all.every((l) => l.trim() === l && l.length > 8), `${lang}: no ragged parts`);
  ok(all.every((l) => !/ {2,}/.test(l)), `${lang}: no double spaces in the parts`);
}

// a few hundred lines per case, all different, all in her language
for (const tone of GOGO_TONES) {
  const seen = new Set();
  let bad = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const line = gogoLine(tone, 'ar', seed * 7919).full;
    if (!line.includes('جوجو')) bad += 1;
    if (/[A-Za-z]/.test(line)) bad += 1;
    if (/ {2,}/.test(line) || /،،|\.\./.test(line)) bad += 1;
    if (!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(line)) bad += 1;
    seen.add(line);
  }
  ok(bad === 0, `ar/${tone}: 400 generated lines are clean`, bad);
  ok(seen.size >= 395, `ar/${tone}: 400 generated lines are almost all different`, seen.size);
  // the line over the board is one sentence and an emoji, so its range is the
  // bank of sentences, not the whole machine: what matters is that it moves
  // from game to game and that she would need a hundred games to see a repeat
  const short = new Set();
  for (let seed = 1; seed <= 300; seed++) short.add(gogoLine(tone, 'ar', seed).short);
  ok(short.size >= 60, `ar/${tone}: the short line varies too`, short.size);
}

// the same seed is the same sentence for both players
ok(gogoLine('loss', 'ar', 123456).full === gogoLine('loss', 'ar', 123456).full, 'a seeded line is the same both times');
ok(gogoLine('loss', 'ar', 1).full !== gogoLine('loss', 'ar', 2).full, 'a different seed is a different line');
ok(gogoLine('nonsense', 'ar', 5).tone === 'good', 'an unknown case falls back to the good-game lines');
ok(pickGogoHello('en', 0) === GOGO_HELLO_EN[0], 'the welcome can be picked by seed');
ok(GOGO_HELLO.length >= 3 && GOGO_HELLO_EN.length >= 3, 'the welcome has several lines in both languages');

// ---- who is special -------------------------------------------------------
console.log('\nher account');
ok(isVipName('Gogo') && isVipName('  gOgO '), 'her name is hers in any capitalisation');
ok(!isVipName('Sonic28_11') && !isVipName('Ali') && !isVipName(''), 'nobody else is on the list');

// ---- how a game is classified ---------------------------------------------
console.log('\nthe case');
function movesOf(sans) {
  const game = new Chess();
  return sans.map((san) => {
    const m = game.move(san);
    return { san: m.san, from: m.from, to: m.to, color: m.color, capture: m.capture || null };
  });
}
const fools = movesOf(['f3', 'e5', 'g4', 'Qh4#']);
ok(toneFor({ status: 'checkmate', result: { winner: 'b' }, moves: fools }, 'w') === 'loss', 'a four-move mate is a plain loss');
ok(playedWell(fools, 'w') === false, 'and it is not called a good game');

// she takes a knight, then the game is drawn: a good game she did not win
const goodMoves = movesOf(['e4', 'e5', 'Bc4', 'Nf6', 'Nc3', 'Nxe4', 'Nxe4', 'Nc6', 'd3']);
ok(playedWell(goodMoves, 'w') === true, 'taking a piece and holding it counts as playing well');
ok(toneFor({ status: 'draw', result: {}, moves: goodMoves }, 'w') === 'good', 'a draw in a good game is answered as a good game');
ok(toneFor({ status: 'checkmate', result: { winner: 'b' }, moves: goodMoves }, 'w') === 'good', 'so is a loss in one');
ok(toneFor({ status: 'checkmate', result: { winner: 'w' }, moves: goodMoves }, 'w') === 'win', 'a win is still a win');
ok(toneFor({ status: 'resigned', result: { winner: 'b' }, moves: goodMoves }, 'w') === 'resign', 'her own resignation is its own case');
ok(toneFor({ status: 'resigned', result: { winner: 'w' }, moves: goodMoves }, 'w') === 'winResign', 'and so is theirs');
ok(toneFor({ status: 'timeout', result: { winner: 'b' }, moves: goodMoves }, 'w') === 'good', 'flagging after a good game is still a good game');

// ---- the server -----------------------------------------------------------
const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_KEY: 'cedar-mango-42' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
srv.stdout.on('data', (d) => (log += d));
srv.stderr.on('data', (d) => (log += d));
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

console.log('\nthe server');
const gogo = person();
const owner = person();
const ali = person();
const made = await call('POST', '/api/session', { name: 'Gogo', password: 'gogo-pass-1' }, gogo);
ok(made.status === 200 && made.data.vip === true, 'Gogo is marked special when she signs in', made.data);
const me = await call('GET', '/api/me', undefined, gogo);
ok(me.data.vip === true && me.data.name === 'Gogo', '/api/me says so too', me.data);

const own = await call('POST', '/api/session', { name: 'Sonic28_11', password: 'owner-pass-1', ownerKey: 'cedar-mango-42' }, owner);
ok(own.status === 200 && own.data.isOwner === true, 'the owner still signs in as the owner', own.data);
ok(own.data.vip === false, 'the owner is not on the special list', own.data);
ok(!!own.data.coach, 'and still has his own coach', own.data);

await call('POST', '/api/session', { name: 'Ali', password: 'ali-pass-1' }, ali);
const aliMe = await call('GET', '/api/me', undefined, ali);
ok(aliMe.data.vip === false, 'a friend is not special', aliMe.data);

// ---- a loss, a win, a resignation, a draw, a good game ---------------------
console.log('\nher games');
const room = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
const code = room.data.code;
const seen = await call('GET', `/api/rooms/${code}`, undefined, gogo);
ok(seen.data.you.vip === true, 'the room knows it is her seat', seen.data.you);
await call('POST', `/api/rooms/${code}/join`, {}, ali);

for (const [who, from, to] of [
  [gogo, 'f2', 'f3'],
  [ali, 'e7', 'e5'],
  [gogo, 'g2', 'g4'],
  [ali, 'd8', 'h4'],
]) {
  const mv = await call('POST', `/api/rooms/${code}/move`, { from, to }, who);
  if (mv.status !== 200) ok(false, `move ${from}${to} was accepted`, mv.data);
}
const lost = await call('GET', `/api/rooms/${code}`, undefined, gogo);
ok(lost.data.status === 'checkmate' && lost.data.result.winner === 'b', 'the game ended in a mate against her', lost.data.result);
const afterLoss = (lost.data.chat || []).filter((m) => m.kind === 'gogo');
ok(afterLoss.length === 1, 'Eslam said one thing after the game', afterLoss.length);
ok(afterLoss[0] && afterLoss[0].tone === 'loss' && afterLoss[0].teacher === true, 'it is a loss line, in his voice', afterLoss[0]);
ok(typeof afterLoss[0].seed === 'number' && afterLoss[0].seed > 0, 'and it carries the seed that picks the words', afterLoss[0].seed);
const aliView = await call('GET', `/api/rooms/${code}`, undefined, ali);
ok(
  (aliView.data.chat || []).filter((m) => m.kind === 'gogo')[0].seed === afterLoss[0].seed,
  'both players read the same sentence',
);

// a win: her opponent resigns
const room2 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
await call('POST', `/api/rooms/${room2.data.code}/join`, {}, ali);
await call('POST', `/api/rooms/${room2.data.code}/move`, { from: 'e2', to: 'e4' }, gogo);
await call('POST', `/api/rooms/${room2.data.code}/resign`, {}, ali);
await sleep(150);
const won = await call('GET', `/api/rooms/${room2.data.code}`, undefined, gogo);
const winLine = (won.data.chat || []).filter((m) => m.kind === 'gogo');
ok(winLine.length === 1 && winLine[0].tone === 'winResign', 'their resignation is its own case', winLine);
ok(winLine[0] && winLine[0].seed !== afterLoss[0].seed, 'and a new game reads a new line');

// a draw: agree one
const room3 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
await call('POST', `/api/rooms/${room3.data.code}/join`, {}, ali);
await call('POST', `/api/rooms/${room3.data.code}/move`, { from: 'e2', to: 'e4' }, gogo);
await call('POST', `/api/rooms/${room3.data.code}/draw`, {}, gogo);
await call('POST', `/api/rooms/${room3.data.code}/draw`, {}, ali);
await sleep(150);
const drew = await call('GET', `/api/rooms/${room3.data.code}`, undefined, gogo);
const drawLine = (drew.data.chat || []).filter((m) => m.kind === 'gogo');
ok(drew.data.status === 'draw' && drawLine.length === 1 && drawLine[0].tone === 'draw', 'a draw gets a draw line', {
  status: drew.data.status,
  line: drawLine,
});

// her own resignation
const room5 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
await call('POST', `/api/rooms/${room5.data.code}/join`, {}, ali);
await call('POST', `/api/rooms/${room5.data.code}/move`, { from: 'e2', to: 'e4' }, gogo);
await call('POST', `/api/rooms/${room5.data.code}/resign`, {}, gogo);
await sleep(150);
const quit = await call('GET', `/api/rooms/${room5.data.code}`, undefined, gogo);
const quitLine = (quit.data.chat || []).filter((m) => m.kind === 'gogo');
ok(quitLine.length === 1 && quitLine[0].tone === 'resign', 'her resignation is answered as its own case', quitLine);

// ---- nobody else gets it --------------------------------------------------
const room4 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, ali);
const fourth = person();
await call('POST', '/api/session', { name: 'Mona', password: 'mona-pass-1' }, fourth);
await call('POST', `/api/rooms/${room4.data.code}/join`, {}, fourth);
await call('POST', `/api/rooms/${room4.data.code}/resign`, {}, fourth);
await sleep(150);
const plain = await call('GET', `/api/rooms/${room4.data.code}`, undefined, ali);
ok((plain.data.chat || []).filter((m) => m.kind === 'gogo').length === 0, 'a game without her stays as it was');
ok(plain.data.you.vip === false, 'and the room does not mark anyone special', plain.data.you);

// ---- the page carries the parts it needs ----------------------------------
console.log('\nthe page');
const html = fs.readFileSync(path.join(here, '..', 'public', 'index.html'), 'utf8');
ok(html.includes('id="vipBanner"'), 'the page has somewhere to put her line over the board');
ok(html.includes('id="vipParty"'), 'and somewhere for the party');
const app = fs.readFileSync(path.join(here, '..', 'public', 'app.js'), 'utf8');
ok(/function renderVip\(/.test(app) && app.includes('showVipBanner(') && app.includes('showVipParty('), 'the client shows both');
ok(/vipParty[\s\S]{0,400}?prefers-reduced-motion/.test(app), 'and leaves the party out when motion is turned down');
const css = fs.readFileSync(path.join(here, '..', 'public', 'redesign.css'), 'utf8');
ok(/\.vip-banner\s*\{[^}]*pointer-events:\s*none/.test(css), 'her line never takes a click');
ok(/\.vip-party\s*\{[^}]*pointer-events:\s*none/.test(css), 'neither does the party');
ok(/\.vip-banner\s*\{[^}]*z-index:\s*8/.test(css), 'her line sits above the result card');

srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
