// Browser test: two real clients, real clicks, one coach.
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
import { Chess } from '../lib/chess.js';

const PORT = 8098;
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-ui-test');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'chess-buddies-shots');
fs.rmSync(DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
srv.stdout.on('data', (d) => (log += d));
srv.stderr.on('data', (d) => (log += d));

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass++;
    console.log(`  ok   ${label}`);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ` -> ${JSON.stringify(extra).slice(0, 300)}` : ''}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await sleep(1200);
const ownerKey = JSON.parse(fs.readFileSync(`${DATA_DIR}/config.json`, 'utf8')).ownerKey;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
});

async function newPage(viewport = { width: 1180, height: 900 }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport(viewport);
  page.hintCalls = 0;
  page.on('request', (req) => {
    if (req.url().includes('/hint')) page.hintCalls++;
  });
  page.on('pageerror', (e) => console.log('    [pageerror]', e.message.slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log('    [console]', m.text().slice(0, 200));
  });
  return page;
}

const count = (page, sel) => page.$$eval(sel, (els) => els.length);
const movesOn = (page) => page.evaluate(() => (window.__cb && window.__cb.room ? window.__cb.room.moves.length : -1));

async function waitMoves(page, n, label) {
  await page.waitForFunction((want) => window.__cb && window.__cb.room && window.__cb.room.moves.length >= want, { timeout: 15000, polling: 60 }, n);
}

async function move(page, other, from, to, n, label) {
  await page.click(`[data-sq="${from}"]`);
  await page.waitForSelector('.sq.sel', { timeout: 5000 }).catch(() => {});
  await page.click(`[data-sq="${to}"]`);
  await waitMoves(page, n, label);
  if (other) await waitMoves(other, n, label);
  await sleep(120);
}

try {
  // ---- owner device
  const A = await newPage();
  await A.goto(`${BASE}/?key=${ownerKey}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  ok(!A.url().includes('key='), 'the key is taken out of the address bar', A.url());
  await A.screenshot({ path: `${SHOTS}/01-home.png` });
  await A.type('#nameInput', 'Sonic28_11');
  await A.type('#passInput', 'owner-pass-1');
  await A.click('#createBtn');
  await A.waitForSelector('#room.active', { timeout: 8000 });
  const code = await A.$eval('#codeLabel', (el) => el.textContent.trim());
  ok(/^[A-Z0-9]{5}$/.test(code), 'owner created a room from the UI', code);
  ok((await A.evaluate(() => window.__cb.room.you.coach)) === true, 'claim link switches the coach on for the owner');
  ok((await A.evaluate(() => window.__cb.coach)) === true, 'coach mode is already on, no extra step');
  await A.screenshot({ path: `${SHOTS}/02-owner-waiting.png` });

  // the cookie keeps him signed in: reload and he is still the owner in the same room
  await A.reload({ waitUntil: 'domcontentloaded' });
  await A.waitForSelector('#room.active', { timeout: 8000 });
  const afterReload = await A.evaluate(() => ({
    me: window.__cb.me && window.__cb.me.name,
    coach: !!(window.__cb.room && window.__cb.room.you.coach),
    code: location.hash.replace('#', ''),
  }));
  ok(afterReload.me === 'Sonic28_11' && afterReload.coach === true && afterReload.code === code, 'a reload keeps him signed in, in the room, still the owner', afterReload);

  // ---- friend device
  const B = await newPage();
  await B.goto(BASE, { waitUntil: 'domcontentloaded' });
  await B.type('#nameInput', 'Omar');
  await B.type('#passInput', 'omar-pass-1');
  await B.type('#codeInput', code);
  await B.click('#joinBtn');
  await B.waitForSelector('#room.active', { timeout: 8000 });
  await B.waitForFunction(() => window.__cb && window.__cb.room && window.__cb.room.status === 'playing', { timeout: 8000 });

  ok((await A.evaluate(() => document.body.dataset.ws)) === 'open', 'owner connected over websocket');
  ok((await B.evaluate(() => document.body.dataset.ws)) === 'open', 'friend connected over websocket');
  const thief = await newPage();
  await thief.goto(BASE, { waitUntil: 'domcontentloaded' });
  await thief.type('#nameInput', 'Sonic28_11');
  await thief.type('#passInput', 'guess-1234');
  await thief.type('#codeInput', code);
  await thief.click('#joinBtn');
  await sleep(900);
  const thiefHint = await thief.$eval('#homeHint', (el) => el.textContent.trim());
  ok(/wrong password/i.test(thiefHint), 'the owner name with the wrong password is refused', thiefHint);
  ok((await thief.$eval('#home.active', (el) => el.classList.contains('active')).catch(() => false)) !== false, 'and it stays on the sign-in screen');
  ok((await thief.evaluate(() => window.__cb && window.__cb.me)) === null, 'no session was created for the impostor');
  await thief.screenshot({ path: `${SHOTS}/12-wrong-password.png` });

  ok((await A.$eval('#topPlayer .pname', (el) => el.textContent)) === 'Omar', 'owner sees the friend at the table');
  ok((await B.$eval('#topPlayer .pname', (el) => el.textContent)) === 'Sonic28_11', 'friend sees the owner at the table');

  // his very first turn: the room just went waiting -> playing, no move played yet
  await A.waitForSelector('.sq.coach-from', { timeout: 10000 });
  const firstHint = await A.evaluate(() => window.__cb.hint);
  const firstBoard = new Chess(await A.evaluate(() => window.__cb.room.fen));
  const firstPiece = firstHint && firstBoard.get(firstHint.from);
  ok(!!firstHint && firstPiece && firstPiece.color === 'w', 'the coach glows on his very first turn, before any move', firstHint);
  ok((await count(A, '.sq.coach-from')) === 1 && (await count(A, '.sq.coach-to')) === 1, 'exactly one suggested move is drawn');
  ok((await count(B, '.sq.coach-from')) === 0 && B.hintCalls === 0, 'the friend sees nothing and asks for nothing on that turn');
  await A.screenshot({ path: `${SHOTS}/13-first-turn-coach.png` });

  // ---- real time play, illegal clicks
  await move(A, B, 'e2', 'e4', 1, 'e4');
  ok(
    (await B.$$eval('#moveList .mv', (els) => els.map((e) => e.textContent.replace(/^\d+\./, '').trim())))[0] === 'e4',
    "friend's board shows the owner's move in real time"
  );
  await B.click('[data-sq="d2"]');
  ok((await count(B, '.sq.target')) === 0, 'friend cannot pick up the opponent pieces');
  ok((await count(B, '.sq.sel')) === 0, 'no selection appears on the opponent pieces');
  await move(B, A, 'e7', 'e5', 2, 'e5');

  // ---- the secret, on the owner's turn (already on after the claim link)
  await A.waitForSelector('.sq.coach-from', { timeout: 10000 });
  const coachA = { from: await count(A, '.sq.coach-from'), to: await count(A, '.sq.coach-to') };
  const tipA = await A.$eval('#coachTip', (el) => ({ text: el.textContent.trim(), hidden: el.hidden }));
  const hintSan = await A.evaluate(() => window.__cb.hint && window.__cb.hint.san);
  ok(coachA.from === 1 && coachA.to === 1, 'owner sees the suggested move on the board', coachA);
  ok(tipA.hidden === false && tipA.text.startsWith('✦') && tipA.text.includes(hintSan), 'owner sees the quiet suggestion label', tipA);
  ok(/^[A-Za-z0-9=+#-]+$/.test(String(hintSan)), 'suggestion is a real move', hintSan);
  await A.screenshot({ path: `${SHOTS}/03-owner-coach-on.png` });

  const coachB = await count(B, '.sq.coach-from');
  const tipB = await B.$eval('#coachTip', (el) => ({ text: el.textContent.trim(), hidden: el.hidden }));
  ok(coachB === 0 && tipB.hidden === true && tipB.text === '', 'friend sees no trace of the coach', { coachB, tipB });
  ok(B.hintCalls === 0, 'friend browser never calls the hint endpoint', B.hintCalls);
  await B.screenshot({ path: `${SHOTS}/04-friend-no-coach.png` });

  await B.keyboard.press('h');
  await sleep(500);
  ok((await count(B, '.sq.coach-from')) === 0 && (await B.evaluate(() => window.__cb.coach)) === false, 'friend pressing the secret key gets nothing');
  ok(B.hintCalls === 0, 'still no hint requests from the friend', B.hintCalls);

  // the H key toggles it off and back on for the owner
  await A.keyboard.press('h');
  await sleep(400);
  ok((await count(A, '.sq.coach-from')) === 0 && (await A.$eval('#coachTip', (el) => el.hidden)) === true, 'H hides the coach');
  await A.keyboard.press('h');
  await A.waitForSelector('.sq.coach-from', { timeout: 8000 });
  ok((await count(A, '.sq.coach-from')) === 1, 'H brings it back');

  // ---- the suggestion disappears on the opponent's turn
  await move(A, B, 'f1', 'c4', 3, 'Bc4');
  await sleep(400);
  ok((await count(A, '.sq.coach-from')) === 0 && (await A.evaluate(() => window.__cb.hint)) === null, "owner's suggestion clears on the opponent turn");

  // ---- finish the game: 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7#
  await move(B, A, 'b8', 'c6', 4, 'Nc6');
  await A.waitForSelector('.sq.coach-from', { timeout: 8000 });
  await move(A, B, 'd1', 'h5', 5, 'Qh5');
  await move(B, A, 'g8', 'f6', 6, 'Nf6');
  await A.waitForSelector('.sq.coach-from', { timeout: 8000 });
  await A.screenshot({ path: `${SHOTS}/05-owner-coach-mate-in-one.png` });
  await move(A, B, 'h5', 'f7', 7, 'Qxf7');

  await A.waitForFunction(() => window.__cb.room.status === 'checkmate', { timeout: 8000 });
  const overlayA = await A.$eval('#boardOverlay', (el) => ({ hidden: el.hidden, text: el.textContent.replace(/\s+/g, ' ').trim() }));
  ok(overlayA.hidden === false && /checkmate/i.test(overlayA.text), 'checkmate announced on the owner screen', overlayA);
  const overlayB = await B.$eval('#boardOverlay', (el) => el.textContent.replace(/\s+/g, ' ').trim());
  ok(/checkmate/i.test(overlayB), 'checkmate announced on the friend screen', overlayB);
  const movesB = await B.$$eval('#moveList .mv', (els) => els.map((e) => e.textContent.replace(/^\d+\./, ' ').trim()));
  const pliesB = movesB.join(' ').split(/\s+/).filter(Boolean);
  ok(pliesB.length === 7 && pliesB.at(-1).includes('#'), 'move list ends with the mating move', pliesB);
  ok((await count(A, '.sq.coach-from')) === 0, 'no suggestion offered once the game is over');

  // the end-of-game celebration
  const cheerA = await A.$eval('#boardOverlay .cheer', (el) => ({ text: el.textContent.trim(), dir: el.getAttribute('dir') }));
  const ownerWins = [...LINES.ownerWin, ...LINES.ownerWinFast, ...LINES.ownerWinLong];
  const ownerWinsEn = [...LINES_EN.ownerWin, ...LINES_EN.ownerWinFast, ...LINES_EN.ownerWinLong];
  const english = await A.evaluate(() => document.documentElement.lang);
  ok(cheerA.text.length > 0 && cheerA.dir === (english === 'ar' ? 'rtl' : 'ltr'), 'the owner gets a celebration on the board, in their language', { cheerA, english });
  ok(english === 'ar' ? ownerWins.includes(cheerA.text) : ownerWinsEn.includes(cheerA.text), 'it comes from the owner-wins pool (this was a quick mate)', cheerA.text);
  const cheerB = await B.$eval('#boardOverlay .cheer', (el) => el.textContent.trim());
  const friendPool = english === 'ar' ? [...LINES.friendLoss, ...LINES.friendDraw] : [...LINES_EN.friendLoss, ...LINES_EN.friendDraw];
  ok(friendPool.includes(cheerB), 'the friend gets their own line instead', cheerB);
  ok(cheerB !== cheerA.text, 'the two screens do not show the same line');
  const noHelp = ['مساعد', 'ساعد', 'يساعد', 'مساعدة', 'assist', 'helper', 'hint', 'coach', 'cheat', 'غش', 'ذكاء', 'bot'];
  ok(!noHelp.some((w) => (cheerA.text + cheerB).toLowerCase().includes(w.toLowerCase())), 'neither line mentions help');

  // a chat message must not reroll the line
  await B.evaluate(() => document.querySelector('#sideTabs [data-side="chat"]').click());
  await sleep(250);
  await B.type('#chatInput', 'gg');
  await B.click('#chatForm button');
  await sleep(700);
  const cheerAgain = await A.$eval('#boardOverlay .cheer', (el) => el.textContent.trim());
  ok(cheerAgain === cheerA.text, 'the line stays put while the table talks', cheerAgain);

  // and the rematch button on the overlay works
  ok((await A.$('#overlayRematch')) !== null, 'the overlay offers its own rematch button');
  await A.click('#overlayRematch');
  await sleep(500);
  ok((await A.$eval('#overlayRematch', (el) => el.disabled)) === true, 'it says waiting once one side has asked');
  await A.screenshot({ path: `${SHOTS}/06-owner-checkmate.png` });
  await B.screenshot({ path: `${SHOTS}/07-friend-checkmate.png` });

  // ---- direct calls to the hidden endpoint
  const callHint = (page) =>
    page.evaluate(async () => {
      const code = location.hash.replace('#', '');
      const res = await fetch(`/api/rooms/${code}/hint`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      return { status: res.status, body: await res.text() };
    });
  const friendHint = await callHint(B);
  ok(friendHint.status === 403 && !/move/.test(friendHint.body), 'friend calling the hint endpoint directly is refused', friendHint);
  const ownerLateHint = await callHint(A);
  ok(ownerLateHint.status === 409, 'no hints after the game ends', ownerLateHint);

  // ---- chat landed already; the friend's message must be visible to the owner
  await A.waitForFunction(() => document.querySelector('#chatLog').textContent.includes('gg'), { timeout: 6000 });
  const chatA = await A.$eval('#chatLog', (el) => el.textContent);
  ok(chatA.includes('gg') && chatA.includes('Omar'), 'chat lands on the other screen', chatA);

  await B.click('#rematchBtn');
  await B.waitForFunction(() => window.__cb.room.status === 'playing' && window.__cb.room.moves.length === 0, { timeout: 8000 });
  ok((await A.$eval('#bottomPlayer .ptag', (el) => el.textContent)).includes('black'), 'colours swap after a rematch');
  ok((await A.$eval('#boardOverlay', (el) => el.hidden)) === true, 'the celebration clears when the new game starts');

  const M = await newPage({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await M.goto(`${BASE}/#${code}`, { waitUntil: 'domcontentloaded' });
  await M.screenshot({ path: `${SHOTS}/08a-phone-deeplink-home.png` });
  await M.type('#nameInput', 'Phone');
  await M.type('#passInput', 'phone-pass-1');
  await M.click('#joinBtn');
  await M.waitForSelector('#room.active', { timeout: 8000 });
  await sleep(600);
  const boardBox = await M.$eval('#board', (el) => {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) };
  });
  ok(boardBox.w === boardBox.h && boardBox.right <= 390, 'board is square and fits a phone screen', boardBox);
  await M.screenshot({ path: `${SHOTS}/08b-phone-room.png` });

  // ---- a stranger with a wrong code
  const X = await newPage();
  await X.goto(BASE, { waitUntil: 'domcontentloaded' });
  await X.type('#nameInput', 'Nobody');
  await X.type('#passInput', 'nobody-1');
  await X.type('#codeInput', 'ZZZZZ');
  await X.click('#joinBtn');
  await sleep(900);
  ok(/no room/i.test(await X.$eval('#homeHint', (el) => el.textContent)), 'unknown room code is refused');
} catch (err) {
  console.error('crashed', err.message);
  fails.push('crash: ' + err.message);
} finally {
  await browser.close();
  srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  console.log('server log tail:\n' + log.slice(-1200));
  process.exit(1);
}
