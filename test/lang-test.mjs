// The language switch: English and Arabic, both whole, and the board itself
// never turns around.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const PORT = Number(process.env.TEST_PORT || 8096);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-lang-test');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'chess-buddies-shots');
fs.rmSync(DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

let srv = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

async function main() {
  srv = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stderr.on('data', (d) => process.stderr.write(d));
  await sleep(1300);

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
  });
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));

  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  const english = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    brand: document.querySelector('.brand h1').textContent.trim(),
    create: document.querySelector('#createBtn').textContent.trim(),
    lang: document.querySelector('#langBtn').textContent.trim(),
  }));
  ok(english.dir === 'ltr' && english.brand === 'Chess Club', 'English is the default', english);
  ok(english.lang === 'العربية', 'and the switch offers Arabic', english.lang);

  await page.click('#langBtn');
  await sleep(400);
  const arabic = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    brand: document.querySelector('.brand h1').textContent.trim(),
    create: document.querySelector('#createBtn').textContent.trim(),
    random: document.querySelector('#randomBtn').textContent.trim(),
    bot: [...document.querySelectorAll('#botSeg [data-bot]')].map((b) => b.textContent.trim()),
    seat: [...document.querySelectorAll('#seatSeg [data-color]')].map((b) => b.textContent.trim()),
    look: document.querySelector('#themeSeg [data-theme="walnut"]').textContent.trim(),
    foot: document.querySelector('.foot').textContent.trim(),
    stored: localStorage.getItem('cb.lang'),
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  }));
  ok(arabic.dir === 'rtl' && arabic.lang === 'ar', 'switching to Arabic turns the page right to left', arabic);
  ok(/[\u0600-\u06FF]/.test(arabic.brand) && /[\u0600-\u06FF]/.test(arabic.create), 'the home card is in Arabic', arabic);
  ok(/[\u0600-\u06FF]/.test(arabic.random) && arabic.bot.every((b) => /[\u0600-\u06FF]/.test(b)), 'the open-play block too', arabic);
  ok(arabic.seat.every((b) => /[\u0600-\u06FF]/.test(b)) && /[\u0600-\u06FF]/.test(arabic.look), 'the pickers too', arabic);
  ok(arabic.stored === 'ar', 'and the choice is remembered', arabic.stored);
  ok(arabic.overflow === true, 'Arabic still fits a 390px phone', arabic);
  await page.screenshot({ path: `${SHOTS}/40-arabic-home.png` });

  // ---- into a room, in Arabic, with the board still the right way round
  await page.type('#nameInput', 'Rana');
  await page.type('#passInput', 'rana-pass-1');
  await page.click('#createBtn');
  await page.waitForSelector('#room.active', { timeout: 12000 });
  await sleep(500);
  const room = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    copy: document.querySelector('#copyBtn').textContent.trim(),
    leave: document.querySelector('#leaveBtn').textContent.trim(),
    moves: document.querySelector('.moves-head').textContent.trim(),
    chat: document.querySelector('.panel-head').textContent.trim(),
    send: document.querySelector('#chatForm button').textContent.trim(),
    resign: document.querySelector('#resignBtn').textContent.trim(),
    firstSquare: document.querySelector('#board .sq').dataset.sq,
    files: [...document.querySelectorAll('#coords .cf')].map((e) => e.textContent).join(''),
    boardDir: getComputedStyle(document.querySelector('#board')).direction,
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  }));
  ok(room.dir === 'rtl' && /[\u0600-\u06FF]/.test(room.copy) && /[\u0600-\u06FF]/.test(room.moves), 'the room chrome is Arabic', room);
  ok(/[\u0600-\u06FF]/.test(room.chat) && /[\u0600-\u06FF]/.test(room.send) && /[\u0600-\u06FF]/.test(room.resign), 'and so are the panels and buttons', room);
  ok(room.boardDir === 'ltr' && room.firstSquare === 'a8' && room.files === 'abcdefgh', 'the board keeps its own order in Arabic', room);
  ok(room.overflow === true, 'the room fits a 390px phone in Arabic', room);
  await page.screenshot({ path: `${SHOTS}/41-arabic-room.png` });

  // ---- the choice survives a reload, and switching back is whole again
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#room.active', { timeout: 12000 });
  const afterReload = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    moves: document.querySelector('.moves-head').textContent.trim(),
  }));
  ok(afterReload.dir === 'rtl' && /[\u0600-\u06FF]/.test(afterReload.moves), 'Arabic survives a reload', afterReload);
  await page.click('#leaveBtn');
  await page.waitForSelector('#home.active', { timeout: 8000 });
  await page.click('#langBtn');
  await sleep(400);
  const back = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    create: document.querySelector('#createBtn').textContent.trim(),
    moves: document.querySelector('.moves-head').textContent.trim(),
    stored: localStorage.getItem('cb.lang'),
  }));
  ok(back.dir === 'ltr' && back.create === 'Create a room', 'switching back to English is whole again', back);
  ok(back.stored === 'en', 'and the choice follows', back.stored);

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
