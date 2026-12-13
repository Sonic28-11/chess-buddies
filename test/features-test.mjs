// Browser tests for the new table furniture: the time picker and the running
// clocks, the captured-pieces score, sounds and their mute switch, and the
// board that glides instead of jumping.
//
//   node test/features-test.mjs
//
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
import { LINES } from '../public/lines.js';

const PORT = Number(process.env.TEST_PORT || 8096);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-features-test');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'chess-buddies-shots');
fs.rmSync(DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

let srv = null;
function startServer() {
  srv = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stdout.on('data', () => {});
  srv.stderr.on('data', (d) => process.stderr.write(d));
  return new Promise((r) => setTimeout(r, 1000));
}

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass++;
    console.log(`  ok   ${label}`);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ` -> ${JSON.stringify(extra).slice(0, 320)}` : ''}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function setRoomClock(code, clock) {
  const file = path.join(DATA_DIR, 'rooms.json');
  const rooms = JSON.parse(fs.readFileSync(file, 'utf8'));
  const room = rooms.find((r) => r.code === code);
  if (!room) throw new Error(`room ${code} not on disk`);
  room.clock = { ...room.clock, ...clock, turnStartedAt: null };
  fs.writeFileSync(file, JSON.stringify(rooms));
}

await startServer();
const ownerKey = JSON.parse(fs.readFileSync(`${DATA_DIR}/config.json`, 'utf8')).ownerKey;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2', '--autoplay-policy=no-user-gesture-required'],
});

async function newPage(viewport = { width: 1180, height: 900 }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport(viewport);
  page.on('pageerror', (e) => console.log('    [pageerror]', e.message.slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log('    [console]', m.text().slice(0, 200));
  });
  return page;
}

const count = (page, sel) => page.$$eval(sel, (els) => els.length);
const text = (page, sel) => page.$eval(sel, (el) => el.textContent.trim());

async function movesOn(page) {
  return page.evaluate(() => (window.__cb && window.__cb.room ? window.__cb.room.moves.length : -1));
}

async function move(page, other, from, to, n) {
  await page.click(`[data-sq="${from}"]`);
  await page.waitForSelector('.sq.sel', { timeout: 4000 }).catch(() => {});
  await page.click(`[data-sq="${to}"]`);
  await page.waitForFunction((want) => window.__cb.room.moves.length >= want, { timeout: 12000, polling: 50 }, n);
  if (other) await other.waitForFunction((want) => window.__cb.room.moves.length >= want, { timeout: 12000, polling: 50 }, n);
  await sleep(140);
}

try {
  // ---- the picker on the home card
  const A = await newPage();
  await A.goto(`${BASE}/?key=${ownerKey}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  const choices = await A.$$eval('#timeSeg .seg-btn', (els) => els.map((e) => e.textContent.trim()));
  ok(
    choices.join('|') === '1 min|3 min|5 min|10 min|15 min|30 min|no clock',
    'the time picker offers 1, 3, 5, 10, 15, 30 and no clock',
    choices
  );
  ok((await text(A, '#timeSeg .seg-btn.active')) === '10 min', 'ten minutes is the room default');
  await A.screenshot({ path: `${SHOTS}/20-time-picker.png` });

  await A.click('#timeSeg .seg-btn[data-time="3"]');
  ok((await text(A, '#timeNote')).includes('3 minutes'), 'picking a time says what it means', await text(A, '#timeNote'));
  ok((await A.evaluate(() => localStorage.getItem('cb.time'))) === '3', 'the choice is remembered on the device');

  await A.type('#nameInput', 'Sonic28_11');
  await A.type('#passInput', 'owner-pass-1');
  await A.click('#createBtn');
  await A.waitForSelector('#room.active', { timeout: 8000 });
  const code = (await text(A, '#codeLabel')).trim();
  ok(/^[A-Z0-9]{5}$/.test(code), 'a room was created', code);
  ok((await text(A, '#timeChip')) === '3 min', 'the room shows its time control', await text(A, '#timeChip'));
  const clocks = await A.$$eval('.pclock', (els) => els.map((e) => ({ text: e.textContent.trim(), hidden: e.hidden })));
  ok(clocks.length === 2 && clocks.every((c) => !c.hidden && c.text === '3:00'), 'both players get a full clock on screen', clocks);
  await A.screenshot({ path: `${SHOTS}/21-room-with-clocks.png` });

  // ---- a friend sits down and the clock starts
  const B = await newPage();
  await B.goto(BASE, { waitUntil: 'domcontentloaded' });
  await B.type('#nameInput', 'Omar');
  await B.type('#passInput', 'omar-pass-1');
  await B.type('#codeInput', code);
  await B.click('#joinBtn');
  await B.waitForSelector('#room.active', { timeout: 8000 });
  await B.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 8000 });

  await sleep(1200);
  const running = await A.evaluate(() => window.__cb.room.clock);
  ok(running.running === true && running.turn === 'w', 'the clock is running for white', running);

  // the pawn we will watch glide
  const pawn = await A.evaluateHandle(() => document.querySelector('#pieces .pc[data-sq="e2"]'));
  const pawnType = await A.evaluate((el) => (el ? `${el.dataset.color}${el.dataset.type}` : null), pawn);
  ok(pawnType === 'wp', 'pieces are drawn in their own layer', pawnType);

  await move(A, B, 'e2', 'e4', 1);
  const afterMove = await A.evaluate(() => ({
    clock: window.__cb.room.clock,
    texts: [...document.querySelectorAll('.pclock')].map((e) => e.textContent.trim()),
  }));
  ok(afterMove.clock.w < 180000 && afterMove.clock.b >= 179500, 'only the side that moved was charged', afterMove.clock);
  ok(afterMove.texts.includes('3:00'), "the opponent's clock is untouched", afterMove.texts);
  ok(afterMove.texts.some((t) => /^2:5\d/.test(t)), 'the mover is down to the seconds', afterMove.texts);

  const stillTheSamePawn = await A.evaluate((el) => el === document.querySelector('#pieces .pc[data-sq="e4"]'), pawn);
  ok(stillTheSamePawn === true, 'the piece itself glides to the new square, it is not redrawn', stillTheSamePawn);
  const transform = await A.evaluate(() => {
    const el = document.querySelector('#pieces .pc[data-sq="e4"]');
    return { transform: el.style.transform, transition: getComputedStyle(el).transitionProperty };
  });
  ok(/translate3d/.test(transform.transform), 'pieces are placed by transform', transform);
  ok(/transform/.test(transform.transition), 'and the transform is animated', transform);

  // ---- the captured-pieces score
  await move(B, A, 'd7', 'd5', 2);
  await A.click('[data-sq="e4"]');
  await A.waitForSelector('.sq.sel', { timeout: 4000 });
  await A.click('[data-sq="d5"]');
  const faded = await A
    .waitForFunction(() => document.querySelectorAll('#pieces .pc.gone').length > 0, { timeout: 1500, polling: 30 })
    .then(() => true)
    .catch(() => false);
  ok(faded, 'the captured piece fades out instead of vanishing');
  await B.waitForFunction(() => window.__cb.room.moves.length >= 3, { timeout: 12000 });
  await sleep(300);

  const scoreA = await A.evaluate(() => {
    const mine = document.querySelector('#bottomPlayer .padv');
    const theirs = document.querySelector('#topPlayer .padv');
    return {
      mine: { hidden: mine.hidden, text: mine.textContent.trim() },
      theirs: { hidden: theirs.hidden, text: theirs.textContent.trim() },
      clutter: document.querySelectorAll('.taken-icons, .taken-pts, .taken-adv, .tk').length,
    };
  });
  ok(scoreA.mine.hidden === false && scoreA.mine.text === '+1', 'the net difference sits beside the player who is ahead', scoreA);
  ok(scoreA.theirs.hidden === true && scoreA.theirs.text === '', 'the trailing card shows nothing about material', scoreA);
  ok(scoreA.clutter === 0, 'no captured-piece icons and no raw totals anywhere', scoreA);
  ok(!/-/.test(scoreA.mine.text), 'never a minus sign', scoreA.mine);
  await A.screenshot({ path: `${SHOTS}/22-material-score.png` });

  // ---- and a spectator sees the same score
  const C = await newPage({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await C.goto(`${BASE}/#${code}`, { waitUntil: 'domcontentloaded' });
  await C.type('#nameInput', 'Watching');
  await C.type('#passInput', 'watch-pass-1');
  await C.click('#joinBtn');
  await C.waitForSelector('#room.active', { timeout: 8000 });
  await C.waitForFunction(() => window.__cb.room && window.__cb.room.moves.length >= 3, { timeout: 8000 });
  await sleep(400);
  const scoreC = await C.evaluate(() => ({
    role: window.__cb.room.you.color,
    adv: document.querySelector('#bottomPlayer .padv').textContent.trim(),
    other: document.querySelector('#topPlayer .padv').hidden,
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  }));
  ok(scoreC.role === 'spectator' && scoreC.adv === '+1' && scoreC.other === true, 'a spectator sees who is ahead', scoreC);
  ok(scoreC.overflow === true, 'the score fits a 390px phone without sideways scrolling', scoreC);
  await C.screenshot({ path: `${SHOTS}/23-phone-spectator.png` });

  // ---- the badge is the net difference, and a level board has no badge at all
  const E = await newPage();
  await E.goto(BASE, { waitUntil: 'domcontentloaded' });
  await E.type('#nameInput', 'Sonic28_11');
  await E.type('#passInput', 'owner-pass-1');
  await E.click('#createBtn');
  await E.waitForSelector('#room.active', { timeout: 8000 });
  const levelCode = (await text(E, '#codeLabel')).trim();
  const F = await newPage();
  await F.goto(`${BASE}/#${levelCode}`, { waitUntil: 'domcontentloaded' });
  await F.type('#nameInput', 'Nour');
  await F.type('#passInput', 'nour-pass-1');
  await F.click('#joinBtn');
  await F.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 8000 });
  await move(E, F, 'e2', 'e4', 1);
  await move(F, E, 'd7', 'd5', 2);
  await move(E, F, 'e4', 'd5', 3);
  await move(F, E, 'd8', 'd5', 4);
  await sleep(300);
  const level = await E.evaluate(() => ({
    badges: [...document.querySelectorAll('.padv')].filter((e) => !e.hidden).map((e) => e.textContent.trim()),
    clutter: document.querySelectorAll('.taken-icons, .taken-pts, .taken-adv, .tk').length,
    moves: window.__cb.room.moves.map((m) => m.san).join(' '),
  }));
  ok(level.moves === 'e4 d5 exd5 Qxd5', 'the test really did reach level material', level.moves);
  ok(level.badges.length === 0 && level.clutter === 0, 'level material shows nothing on either side', level);
  await E.screenshot({ path: `${SHOTS}/27-level-score.png` });

  // ---- sounds: they play, and the mute switch sticks
  const playedAfterCapture = await A.evaluate(() => window.__cb.sound.stats());
  ok(playedAfterCapture.played >= 3, 'moves and captures made a sound', playedAfterCapture);
  ok(playedAfterCapture.lastPlayed === 'capture', 'the capture had its own sound', playedAfterCapture);

  await A.click('#muteBtn');
  const muted = await A.evaluate(() => ({
    stats: window.__cb.sound.stats(),
    stored: localStorage.getItem('cb.muted'),
    pressed: document.querySelector('#muteBtn').getAttribute('aria-pressed'),
    cls: document.querySelector('#muteBtn').className,
  }));
  ok(muted.stats.muted === true && muted.stored === '1', 'muting is remembered', muted);
  ok(muted.pressed === 'true' && /muted/.test(muted.cls), 'and the button says so', muted);

  await move(B, A, 'g8', 'f6', 4);
  await sleep(300);
  const quiet = await A.evaluate(() => window.__cb.sound.stats());
  ok(quiet.played === muted.stats.played, 'nothing plays while muted', { before: muted.stats.played, after: quiet.played });

  await A.reload({ waitUntil: 'domcontentloaded' });
  await A.waitForSelector('#room.active', { timeout: 8000 });
  const afterReload = await A.evaluate(() => ({
    stats: window.__cb.sound.stats(),
    pressed: document.querySelector('#muteBtn').getAttribute('aria-pressed'),
    muted: /muted/.test(document.querySelector('#muteBtn').className),
  }));
  ok(afterReload.stats.muted === true && afterReload.pressed === 'true' && afterReload.muted, 'the mute survives a reload', afterReload);
  ok(afterReload.stats.played === 0, 'and a muted page has played nothing', afterReload.stats);

  await A.click('#muteBtn');
  ok((await A.evaluate(() => window.__cb.sound.stats().muted)) === false, 'unmuting turns it back on');
  await move(A, B, 'b1', 'c3', 5);
  await sleep(400);
  const loud = await A.evaluate(() => window.__cb.sound.stats());
  ok(loud.played >= 1 && loud.muted === false, 'sound comes back after unmuting', loud);

  // ---- the flag, decided by the server, drawn by the page
  // black is on move after five plies, so black is the side that runs out
  await sleep(700);
  srv.kill();
  await sleep(400);
  setRoomClock(code, { w: 60000, b: 5000 });
  await startServer();

  await A.reload({ waitUntil: 'domcontentloaded' });
  await B.reload({ waitUntil: 'domcontentloaded' });
  await A.waitForSelector('#room.active', { timeout: 8000 });
  await B.waitForSelector('#room.active', { timeout: 8000 });
  await B.waitForFunction(() => window.__cb.room && window.__cb.room.clock.enabled && window.__cb.room.clock.turn === 'b', { timeout: 8000 });

  const low = await B.evaluate(() => {
    const el = document.querySelector('#bottomPlayer .pclock');
    return { text: el.textContent.trim(), low: el.classList.contains('low'), hidden: el.hidden };
  });
  ok(low.low === true && !low.hidden, 'a clock under twenty seconds warns', low);
  ok(/^0:0\d/.test(low.text), 'and shows the seconds counting down', low);
  const lowSound = await B.waitForFunction(() => window.__cb.sound.stats().lastPlayed === 'lowtime', { timeout: 4000 }).then(() => true).catch(() => false);
  ok(lowSound, 'with a quiet warning tone');
  await B.screenshot({ path: `${SHOTS}/24-low-time.png` });

  await A.waitForFunction(() => window.__cb.room.status === 'timeout', { timeout: 12000 });
  await B.waitForFunction(() => window.__cb.room.status === 'timeout', { timeout: 12000 });
  await sleep(300);
  const overA = await A.evaluate(() => ({
    overlay: document.querySelector('#boardOverlay').textContent.replace(/\s+/g, ' ').trim(),
    cheer: document.querySelector('#boardOverlay .cheer').textContent.trim(),
    dir: document.querySelector('#boardOverlay .cheer').getAttribute('dir'),
    credit: document.querySelector('.credit').textContent.trim(),
  }));
  ok(/time/i.test(overA.overlay) && /ran out of time/i.test(overA.overlay), 'the game ends on time with a clear result', overA.overlay);
  ok(overA.dir === 'rtl' && [...LINES.ownerWin, ...LINES.ownerWinFast, ...LINES.ownerWinLong].includes(overA.cheer), 'the end-of-game line is still the Egyptian one', overA.cheer);
  ok(overA.credit === 'Designed by Eng: Islam Omar', 'the credit footer is untouched', overA.credit);
  const overB = await B.evaluate(() => ({
    zero: document.querySelector('#bottomPlayer .pclock').classList.contains('zero'),
    text: document.querySelector('#bottomPlayer .pclock').textContent.trim(),
    cheer: document.querySelector('#boardOverlay .cheer').textContent.trim(),
  }));
  ok(overB.zero === true && overB.text === '0:00', 'the fallen clock is shown at zero', overB);
  ok(LINES.friendLoss.includes(overB.cheer), 'and the loser gets their own line', overB.cheer);
  await A.screenshot({ path: `${SHOTS}/25-timeout.png` });

  // ---- a rematch clears the score and refills the clocks
  await A.click('#overlayRematch');
  await B.click('#rematchBtn');
  await A.waitForFunction(() => window.__cb.room.status === 'playing' && window.__cb.room.moves.length === 0, { timeout: 8000 });
  await sleep(400);
  const freshA = await A.evaluate(() => ({
    badges: [...document.querySelectorAll('.padv')].filter((e) => !e.hidden).length,
    clock: document.querySelector('.pclock').textContent.trim(),
  }));
  ok(freshA.badges === 0, 'a rematch clears the material difference', freshA);
  ok(/^[23]:[05]\d/.test(freshA.clock), 'and refills the clock', freshA.clock);

  // ---- the three classic piece sets
  const art = await A.evaluate(async () => {
    const imgs = [...document.querySelectorAll('#pieces .pc-img')];
    const missing = [];
    for (const set of ['cburnett', 'merida', 'maestro']) {
      for (const color of ['w', 'b']) {
        for (const t of ['K', 'Q', 'R', 'B', 'N', 'P']) {
          const res = await fetch(`/pieces/${set}/${color}${t}.svg`);
          const text = res.ok ? await res.text() : '';
          if (!res.ok || !/<svg/.test(text)) missing.push(`${set}/${color}${t}`);
        }
      }
    }
    return {
      pieces: imgs.length,
      files: [...new Set(imgs.map((i) => i.getAttribute('src')))].sort(),
      brand: document.querySelector('#brandMark img').getAttribute('src'),
      hasText: [...document.querySelectorAll('#pieces .pc')].some((el) => /[\u2654-\u265F]/.test(el.textContent)),
      missing,
    };
  });
  ok(art.pieces === 32, 'all thirty-two pieces are drawn', art);
  ok(art.files.length === 12 && art.files.every((f) => f.startsWith('/pieces/merida/')), 'twelve files, all from the chosen set', art.files);
  ok(art.missing.length === 0, 'all 36 piece files of the three sets exist and are SVG', art.missing);
  ok(art.brand === '/pieces/merida/wN.svg', 'the mark on the home screen uses the same set', art.brand);
  ok(art.hasText === false, 'no font glyphs are left on the board', art.hasText);

  await A.click('#setDots .theme-dot[data-set="cburnett"]');
  await sleep(500);
  const switched = await A.evaluate(() => ({
    set: window.__cb.set,
    stored: localStorage.getItem('cb.pieces'),
    files: [...new Set([...document.querySelectorAll('#pieces .pc-img')].map((i) => i.getAttribute('src')))].sort(),
    brand: document.querySelector('#brandMark img').getAttribute('src'),
    active: document.querySelector('#setDots .theme-dot[data-set="cburnett"]').classList.contains('active'),
  }));
  ok(switched.set === 'cburnett' && switched.stored === 'cburnett' && switched.active === true, 'the piece set is remembered', switched);
  ok(switched.files.length === 12 && switched.files.every((f) => f.startsWith('/pieces/cburnett/')), 'every piece on the board changes set', switched.files);
  ok(switched.brand === '/pieces/cburnett/wN.svg', 'and the mark follows it', switched.brand);

  await A.evaluate(() => {
    window.__cb.promo('w');
  });
  await A.waitForSelector('#promo:not([hidden])', { timeout: 4000 });
  const promo = await A.evaluate(() => [...document.querySelectorAll('#promoRow img')].map((i) => i.getAttribute('src')));
  ok(promo.length === 4 && promo.every((s) => s.startsWith('/pieces/cburnett/')), 'the promotion picker uses the same set', promo);
  await A.click('#promoRow button');
  await sleep(200);

  await A.click('#setDots .theme-dot[data-set="merida"]');
  await sleep(400);

  // ---- a no-clock room, picked like any other option
  const D = await newPage();
  await D.goto(BASE, { waitUntil: 'domcontentloaded' });
  await D.type('#nameInput', 'Sonic28_11');
  await D.type('#passInput', 'owner-pass-1');
  await D.click('#timeSeg .seg-btn[data-time="0"]');
  ok((await text(D, '#timeNote')).includes('no clock'), 'no clock is explained, not hidden', await text(D, '#timeNote'));
  await D.click('#createBtn');
  await D.waitForSelector('#room.active', { timeout: 8000 });
  const noClock = await D.evaluate(() => ({
    chip: document.querySelector('#timeChip').textContent.trim(),
    clocks: [...document.querySelectorAll('.pclock')].map((e) => e.hidden),
    enabled: window.__cb.room.clock.enabled,
  }));
  ok(noClock.chip === 'no clock' && noClock.enabled === false, 'a no-clock room says so', noClock);
  ok(noClock.clocks.every((h) => h === true), 'and shows no clocks at all', noClock);
  await D.screenshot({ path: `${SHOTS}/26-no-clock.png` });

  // ---- the friend still has no way to see anything about the coach
  const friendView = await B.evaluate(async () => {
    const code = location.hash.replace('#', '');
    const res = await fetch(`/api/rooms/${code}`, { headers: { accept: 'application/json' } });
    const st = await res.json();
    const hint = await fetch(`/api/rooms/${code}/hint`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    return { json: JSON.stringify(st), coach: st.you.coach, hintStatus: hint.status, hasTrace: !!document.querySelector('.sq.coach-from') };
  });
  ok(friendView.coach === false && friendView.hintStatus === 403, 'a friend is still refused the coach', friendView.hintStatus);
  ok(!/hint|suggest|bestmove/i.test(friendView.json), 'and nothing about it is in their state', friendView.json.slice(0, 160));
  ok(friendView.hasTrace === false, 'nor drawn on their board');
} catch (err) {
  console.error('crashed', err.message);
  fails.push('crash: ' + err.message);
} finally {
  await browser.close();
  if (srv) srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  process.exit(1);
}
