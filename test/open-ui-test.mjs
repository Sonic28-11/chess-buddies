// Open play in a real browser: the random queue finds the other person, a bot
// answers on its own, and the study coach can be switched on by anyone.
//
//   node test/open-ui-test.mjs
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
const PORT = Number(process.env.TEST_PORT || 8097);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-open-ui-test');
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
  return new Promise((r) => setTimeout(r, 1200));
}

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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await startServer();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
  });

  async function page(viewport) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport(viewport);
    p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
    return p;
  }

  const phone = await page({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const desk = await page({ width: 1180, height: 900, deviceScaleFactor: 2 });

  // ---- both accounts sign in and come back to the home screen
  for (const [p, name, pw] of [
    [phone, 'Rana', 'rana-pass-1'],
    [desk, 'Tarek', 'tarek-pass-1'],
  ]) {
    await p.goto(BASE, { waitUntil: 'domcontentloaded' });
    await p.type('#nameInput', name);
    await p.type('#passInput', pw);
    await p.click('#createBtn');
    await p.waitForSelector('#room.active', { timeout: 12000 });
    await p.click('#leaveBtn');
    await p.waitForSelector('#home.active', { timeout: 6000 });
  }

  const home = await phone.evaluate(() => ({
    random: !!document.querySelector('#randomBtn'),
    bots: [...document.querySelectorAll('#botSeg [data-bot]')].map((b) => b.dataset.bot),
    coach: document.querySelector('#coachSwitch') && !document.querySelector('#coachSwitch').hidden,
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  }));
  ok(home.random === true, 'the home card offers a random opponent', home);
  ok(home.bots.join(',') === 'easy,medium,strong', 'and three bot strengths', home.bots);
  ok(home.coach === true, 'and the study coach switch for a normal account', home);
  ok(home.overflow === true, 'all of it fits a 390px phone', home);

  // ---- the random queue puts the two of them in one room
  await phone.click('#randomBtn');
  await phone.waitForFunction(() => /looking for someone/.test(document.querySelector('#queueHint').textContent), { timeout: 6000 });
  await desk.click('#randomBtn');
  await Promise.all([
    phone.waitForSelector('#room.active', { timeout: 15000 }),
    desk.waitForSelector('#room.active', { timeout: 15000 }),
  ]);
  await phone.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 12000 });
  await desk.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 12000 });
  const paired = await Promise.all([
    phone.evaluate(() => ({ code: window.__cb.code, me: window.__cb.me.name, color: window.__cb.room.you.color })),
    desk.evaluate(() => ({ code: window.__cb.code, me: window.__cb.me.name, color: window.__cb.room.you.color })),
  ]);
  ok(paired[0].code === paired[1].code, 'both land in the same room', paired);
  ok(paired[0].color !== paired[1].color, 'on opposite colours', paired);
  const white = paired[0].color === 'w' ? phone : desk;
  await white.click('[data-sq="e2"]');
  await white.click('[data-sq="e4"]');
  await phone.waitForFunction(() => window.__cb.room.moves.length >= 1, { timeout: 8000 });
  await desk.waitForFunction(() => window.__cb.room.moves.length >= 1, { timeout: 8000 });
  ok(true, 'and the game starts for real');
  await phone.screenshot({ path: `${SHOTS}/30-random-matched-phone.png` });

  await phone.click('#leaveBtn');
  await desk.click('#leaveBtn');
  await phone.waitForSelector('#home.active', { timeout: 6000 });
  await desk.waitForSelector('#home.active', { timeout: 6000 });

  // ---- a bot answers by itself
  await phone.click('#botSeg [data-bot="easy"]');
  await phone.waitForSelector('#room.active', { timeout: 12000 });
  await phone.waitForFunction(() => window.__cb.room && window.__cb.room.status === 'playing', { timeout: 8000 });
  const botSeat = await phone.evaluate(() => ({
    black: window.__cb.room.players.b && window.__cb.room.players.b.name,
    colour: window.__cb.room.you.color,
  }));
  ok(/^bot-/.test(botSeat.black), 'the bot is seated opposite', botSeat);
  ok(botSeat.colour === 'w', 'the player has white by default', botSeat.colour);
  await phone.click('[data-sq="d2"]');
  await phone.click('[data-sq="d4"]');
  await phone.waitForFunction(() => window.__cb.room.moves.length >= 2, { timeout: 15000 });
  const reply = await phone.evaluate(() => window.__cb.room.moves.map((m) => m.san));
  ok(reply.length === 2 && reply[1], 'the bot moves back without a reload', reply);
  await phone.screenshot({ path: `${SHOTS}/31-bot-room-phone.png` });

  // ---- the study coach, switched on from the home card
  await phone.click('#leaveBtn');
  await phone.waitForSelector('#home.active', { timeout: 6000 });
  await phone.click('#coachToggle');
  await phone.waitForFunction(() => window.__cb.me && window.__cb.me.coach === true, { timeout: 8000 });
  const switched = await phone.evaluate(() => ({
    coach: window.__cb.me.coach,
    mode: window.__cb.me.coachMode,
    stored: localStorage.getItem('cb.coach'),
  }));
  ok(switched.coach === true && switched.mode === 'study', 'a normal account can switch the study coach on', switched);

  await phone.click('#botSeg [data-bot="easy"]');
  await phone.waitForSelector('#room.active', { timeout: 12000 });
  await phone.waitForSelector('.sq.coach-from', { timeout: 15000 }).catch(() => {});
  const tip = await phone.evaluate(() => ({
    hint: window.__cb.hint,
    text: document.querySelector('#coachTip').textContent.trim(),
    hidden: document.querySelector('#coachTip').hidden,
  }));
  ok(tip.hint && tip.hint.from && tip.hint.depth >= 8, 'the study coach suggests a real move', tip.hint);
  ok(tip.hidden === false && tip.text.includes(tip.hint.san), 'and it is drawn under the board', tip.text);
  const why = await phone.evaluate(() => ({
    hidden: document.querySelector('#coachWhy').hidden,
    text: document.querySelector('#coachWhy').textContent.trim(),
  }));
  ok(why.hidden === false && why.text.length > 10, 'with a plain sentence on why the move is good', why);
  await phone.screenshot({ path: `${SHOTS}/32-study-coach-phone.png` });

  await browser.close();
}

try {
  await main();
} catch (err) {
  console.error('crashed', err.message);
  fails.push('crash: ' + err.message);
} finally {
  if (srv) srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  process.exit(1);
}
