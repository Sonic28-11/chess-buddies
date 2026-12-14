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
import { LINES, LINES_EN } from '../public/lines.js';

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
    const read = (sel) => {
      const card = document.querySelector(sel);
      const badge = card.querySelector('.padv');
      const taken = card.querySelector('.ptaken');
      return {
        points: badge.hidden ? null : badge.textContent.trim(),
        ahead: badge.classList.contains('ahead'),
        takenHidden: taken.hidden,
        taken: [...taken.querySelectorAll('img.tk')].map((i) => i.getAttribute('src')),
      };
    };
    return { mine: read('#bottomPlayer'), theirs: read('#topPlayer') };
  });
  ok(scoreA.mine.points === '1' && scoreA.mine.ahead === true, 'the player who has taken something shows its points, in gold', scoreA);
  ok(scoreA.theirs.points === null, 'the other card shows no points until they take something', scoreA);
  ok(
    scoreA.mine.taken.length === 1 && scoreA.mine.taken[0] === '/pieces/merida/bP.svg',
    'and the piece itself, in the colour it came from',
    scoreA.mine
  );
  ok(scoreA.theirs.takenHidden === true, 'nothing captured means no piece row on that card', scoreA.theirs);
  await A.screenshot({ path: `${SHOTS}/22-material-score.png` });

  // ---- the moves are a plain strip of text, not a panel of rows
  const strip = await A.evaluate(() => {
    const el = document.querySelector('#moveList');
    return {
      text: [...el.querySelectorAll('.mv')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()).join(' / '),
      mvs: el.querySelectorAll('.mv').length,
      latest: el.querySelector('.mv.latest') ? el.querySelector('.mv.latest').textContent.replace(/\s+/g, ' ').trim() : null,
      chrome: document.querySelectorAll('.moves-panel.panel, .moves-panel .panel-head').length,
      moves: window.__cb.room.moves.length,
    };
  });
  ok(strip.mvs === Math.ceil(strip.moves / 2), 'one span per full move, no rows', strip);
  ok(/^1\. e4 d5 \/ 2\. exd5/.test(strip.text), 'and it reads like a score sheet', strip.text);
  ok(strip.chrome === 0, 'no panel chrome around the moves', strip);
  ok(/exd5/.test(strip.latest || ''), 'the last move is the one marked', strip.latest);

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
    points: document.querySelector('#bottomPlayer .padv').textContent.trim(),
    taken: document.querySelectorAll('#bottomPlayer .ptaken img.tk').length,
    other: document.querySelector('#topPlayer .padv').hidden,
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  }));
  ok(
    scoreC.role === 'spectator' && scoreC.points === '1' && scoreC.taken === 1 && scoreC.other === true,
    'a spectator sees the same points and the same captured piece',
    scoreC
  );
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
    ahead: document.querySelectorAll('.padv.ahead').length,
    taken: [...document.querySelectorAll('.ptaken')].map((e) => e.querySelectorAll('img.tk').length),
    moves: window.__cb.room.moves.map((m) => m.san).join(' '),
  }));
  ok(level.moves === 'e4 d5 exd5 Qxd5', 'the test really did reach level material', level.moves);
  ok(level.badges.join(',') === '1,1' && level.ahead === 0, 'level material shows one point each and no gold', level);
  ok(level.taken.join(',') === '1,1', 'and one captured piece under each number', level);
  await E.screenshot({ path: `${SHOTS}/27-level-score.png` });

  // ---- the site is silent: no button, no module, nothing left to play
  const silent = await A.evaluate(() => ({
    button: document.querySelector('#muteBtn'),
    hook: typeof window.__cb.sound,
    stored: localStorage.getItem('cb.muted'),
    scripts: [...document.querySelectorAll('script, link')].filter((el) => /sound/i.test(el.src || el.href || '')).length,
  }));
  ok(silent.button === null, 'there is no speaker button in the top bar', silent);
  ok(silent.hook === 'undefined', 'and nothing on the page to play a sound with', silent);
  ok(silent.scripts === 0, 'no sound module is loaded', silent);

  await move(B, A, 'g8', 'f6', 4);
  await move(A, B, 'b1', 'c3', 5);
  await sleep(400);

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
  const pageLang = await A.evaluate(() => document.documentElement.lang);
  const ownerPool = pageLang === 'ar'
    ? [...LINES.ownerWin, ...LINES.ownerWinFast, ...LINES.ownerWinLong]
    : [...LINES_EN.ownerWin, ...LINES_EN.ownerWinFast, ...LINES_EN.ownerWinLong];
  ok(overA.dir === (pageLang === 'ar' ? 'rtl' : 'ltr') && ownerPool.includes(overA.cheer), 'the end-of-game line comes from the owner pool in the page language', overA.cheer);
  ok(overA.credit === 'Designed by Eng: Islam Omar', 'the credit footer is untouched', overA.credit);
  const overB = await B.evaluate(() => ({
    zero: document.querySelector('#bottomPlayer .pclock').classList.contains('zero'),
    text: document.querySelector('#bottomPlayer .pclock').textContent.trim(),
    cheer: document.querySelector('#boardOverlay .cheer').textContent.trim(),
  }));
  ok(overB.zero === true && overB.text === '0:00', 'the fallen clock is shown at zero', overB);
  ok((pageLang === 'ar' ? LINES.friendLoss : LINES_EN.friendLoss).includes(overB.cheer), 'and the loser gets their own line', overB.cheer);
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

  // ---- one piece set, and no way to change it
  const art = await A.evaluate(async () => {
    const imgs = [...document.querySelectorAll('#pieces .pc-img')];
    const missing = [];
    for (const color of ['w', 'b']) {
      for (const t of ['K', 'Q', 'R', 'B', 'N', 'P']) {
        const res = await fetch(`/pieces/merida/${color}${t}.svg`);
        const body = res.ok ? await res.text() : '';
        if (!res.ok || !/<svg/.test(body)) missing.push(`${color}${t}`);
      }
    }
    const other = await fetch('/pieces/cburnett/wN.svg');
    const third = await fetch('/pieces/maestro/wN.svg');
    return {
      pieces: imgs.length,
      files: [...new Set(imgs.map((i) => i.getAttribute('src')))].sort(),
      brand: document.querySelector('#brandMark img').getAttribute('src'),
      hasText: [...document.querySelectorAll('#pieces .pc')].some((el) => /[\u2654-\u265F]/.test(el.textContent)),
      missing,
      pickers: document.querySelectorAll('[data-set], #setSeg, #setDots').length,
      stored: localStorage.getItem('cb.pieces'),
      other: [other.status, third.status],
    };
  });
  ok(art.pieces === 32, 'all thirty-two pieces are drawn', art);
  ok(art.files.length === 12 && art.files.every((f) => f.startsWith('/pieces/merida/')), 'twelve files, all merida', art.files);
  ok(art.missing.length === 0, 'all twelve merida files exist and are SVG', art.missing);
  ok(art.brand === '/pieces/merida/wN.svg', 'the mark on the home screen uses the same set', art.brand);
  ok(art.hasText === false, 'no font glyphs are left on the board', art.hasText);
  ok(art.pickers === 0, 'there is no piece-set picker anywhere on the page', art.pickers);
  ok(art.stored === null, 'and no stored set choice to fall back on', art.stored);
  ok(art.other.join(',') === '404,404', 'the other two sets are not shipped at all', art.other);

  await A.evaluate(() => {
    window.__cb.promo('w');
  });
  await A.waitForSelector('#promo:not([hidden])', { timeout: 4000 });
  const promo = await A.evaluate(() => [...document.querySelectorAll('#promoRow img')].map((i) => i.getAttribute('src')));
  ok(promo.length === 4 && promo.every((s) => s.startsWith('/pieces/merida/')), 'the promotion picker uses the same set', promo);
  await A.click('#promoRow button');
  await sleep(200);

  // ---- the board names its squares, and the names turn with it
  // A is the owner playing black here, B took white.
  const namesB = await B.evaluate(() => ({
    files: [...document.querySelectorAll('#coords .cf')].map((e) => e.textContent),
    ranks: [...document.querySelectorAll('#coords .cr')].map((e) => e.textContent),
    corner: document.querySelector('#board .sq').dataset.sq,
  }));
  ok(namesB.files.join('') === 'abcdefgh', 'a-h run along the bottom edge for white', namesB.files);
  ok(namesB.ranks.join('') === '87654321', '8-1 run up the left edge for white', namesB.ranks);
  ok(namesB.corner === 'a8', 'the board starts at a8 for white', namesB.corner);
  const namesA = await A.evaluate(() => ({
    files: [...document.querySelectorAll('#coords .cf')].map((e) => e.textContent),
    ranks: [...document.querySelectorAll('#coords .cr')].map((e) => e.textContent),
    corner: document.querySelector('#board .sq').dataset.sq,
  }));
  ok(namesA.files.join('') === 'hgfedcba' && namesA.ranks.join('') === '12345678', 'and turn around for black', namesA);
  ok(namesA.corner === 'h1', 'the black player starts at h1', namesA.corner);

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

  // ---- a queen comes off: one line over the board, the same for both players
  const G = await newPage();
  await G.goto(`${BASE}/?key=${ownerKey}`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await G.type('#nameInput', 'Sonic28_11');
  await G.type('#passInput', 'owner-pass-1');
  await G.click('#createBtn');
  await G.waitForSelector('#room.active', { timeout: 8000 });
  const queenCode = (await text(G, '#codeLabel')).trim();
  const H = await newPage();
  await H.goto(`${BASE}/#${queenCode}`, { waitUntil: 'domcontentloaded' });
  await H.type('#nameInput', 'Hoda');
  await H.type('#passInput', 'hoda-pass-1');
  await H.click('#joinBtn');
  await H.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 8000 });
  await move(G, H, 'e2', 'e4', 1);
  await move(H, G, 'e7', 'e5', 2);
  await move(G, H, 'd1', 'h5', 3);
  await move(H, G, 'b8', 'c6', 4);
  await move(G, H, 'h5', 'e5', 5);
  await move(H, G, 'c6', 'e5', 6);
  await sleep(350);
  const banner = await G.evaluate(() => {
    const el = document.querySelector('#queenBanner');
    return {
      hidden: el.hidden,
      text: el.textContent.trim(),
      dir: el.getAttribute('dir'),
      arabic: /[\u0600-\u06FF]/.test(el.textContent),
      onBoard: el.getBoundingClientRect().top > 0,
    };
  });
  ok(banner.hidden === false && banner.onBoard, 'a queen capture puts a line over the board', banner);
  const bannerLang = await G.evaluate(() => document.documentElement.lang);
  ok(banner.dir === (bannerLang === 'ar' ? 'rtl' : 'ltr') && banner.arabic === (bannerLang === 'ar'), 'the queen line matches the language on screen', banner);
  ok(/Hoda/.test(banner.text) && /Sonic28_11/.test(banner.text), 'naming who took it and who lost it', banner.text);
  const bannerH = await H.evaluate(() => {
    const el = document.querySelector('#queenBanner');
    return { hidden: el.hidden, text: el.textContent.trim() };
  });
  ok(bannerH.hidden === false && bannerH.text === banner.text, 'the other player reads the same line', bannerH.text);
  await G.screenshot({ path: `${SHOTS}/28-queen-taken.png` });
  await sleep(5300);
  ok((await G.evaluate(() => document.querySelector('#queenBanner').hidden)) === true, 'and it clears itself after a few seconds');

  // ---- motion: the piece glides on a smooth curve and lifts while it travels
  const motion = await G.evaluate(() => {
    const pc = document.querySelector('#pieces .pc');
    const img = pc.querySelector('.pc-img');
    const cs = getComputedStyle(pc);
    const ics = getComputedStyle(img);
    return {
      pcDuration: cs.transitionDuration,
      pcCurve: cs.transitionTimingFunction,
      imgProps: ics.transitionProperty,
      imgDuration: ics.transitionDuration,
    };
  });
  ok(/0\.24s/.test(motion.pcDuration) && /cubic-bezier/.test(motion.pcCurve), 'pieces glide on a smooth curve', motion);
  ok(/transform/.test(motion.imgProps) && /0\.24s/.test(motion.imgDuration), 'and the lift is animated too', motion);

  // ---- a mate lights the whole board, and the panel waits a beat
  const M = await newPage();
  await M.goto(`${BASE}/?key=${ownerKey}`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await M.type('#nameInput', 'Sonic28_11');
  await M.type('#passInput', 'owner-pass-1');
  await M.click('#createBtn');
  await M.waitForSelector('#room.active', { timeout: 8000 });
  const mateCode = (await text(M, '#codeLabel')).trim();
  const N = await newPage();
  await N.goto(`${BASE}/#${mateCode}`, { waitUntil: 'domcontentloaded' });
  await N.type('#nameInput', 'Nour');
  await N.type('#passInput', 'nour-pass-1');
  await N.click('#joinBtn');
  await N.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 8000 });
  await move(M, N, 'f2', 'f3', 1);
  await move(N, M, 'e7', 'e5', 2);
  await move(M, N, 'g2', 'g4', 3);
  await move(N, M, 'd8', 'h4', 4);
  await M.waitForFunction(() => window.__cb.room.status === 'checkmate', { timeout: 9000 });
  await sleep(300);
  const glow = await M.evaluate(() => {
    const holder = document.querySelector('#boardHolder');
    const mated = [...document.querySelectorAll('#board .sq.mated')];
    const overlay = document.querySelector('#boardOverlay');
    return {
      mate: holder.classList.contains('mate'),
      holderAnim: getComputedStyle(holder).animationName,
      matedCount: mated.length,
      matedSquare: mated[0] ? mated[0].dataset.sq : null,
      matedAnim: mated[0] ? getComputedStyle(mated[0], '::after').animationName : null,
      overlayDelay: getComputedStyle(overlay).animationDelay,
      overlayHidden: overlay.hidden,
      text: overlay.textContent.replace(/\s+/g, ' ').trim(),
    };
  });
  ok(glow.matedCount === 1 && glow.matedSquare === 'e1', 'only the mated king\'s square lights up', glow);
  ok(glow.matedAnim === 'mateSquare', 'and it pulses', glow);
  ok(glow.holderAnim === 'none', 'the rest of the board stays still', glow);
  ok(glow.overlayDelay === '1.5s' && glow.overlayHidden === false && /checkmate/i.test(glow.text), 'the result panel waits a beat so the board is seen', glow);
  await M.screenshot({ path: `${SHOTS}/29-mate-glow.png` });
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
