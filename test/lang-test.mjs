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
  ok(arabic.brand === 'نادي الشطرنج', 'the site name is the Arabic one in Arabic', arabic.brand);
  ok(await page.title() === 'نادي الشطرنج', 'and so is the browser tab', await page.title());
  ok(/[\u0600-\u06FF]/.test(arabic.create), 'the home card is in Arabic', arabic);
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

  // the tab title and the server's own words follow the language too
  const chrome = await page.evaluate(async () => {
    const i18n = await import('/i18n.js');
    return {
      title: document.title,
      illegal: i18n.errText('illegal move'),
      notTurn: i18n.errText('not your turn'),
      unknown: i18n.errText('some new server message'),
    };
  });
  ok(chrome.title === 'نادي الشطرنج', 'the browser tab keeps the Arabic name in a room too', chrome.title);
  ok(/[\u0600-\u06FF]/.test(chrome.illegal) && /[\u0600-\u06FF]/.test(chrome.notTurn), 'server errors come back in Arabic', chrome);
  ok(chrome.unknown === 'some new server message', 'a message with no translation is left alone', chrome.unknown);

  // ---- the coach explains itself, in the language on screen
  const why = await page.evaluate(async () => {
    const { explainMove } = await import('/teach.js');
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    return {
      ar: explainMove(start, { from: 'g1', to: 'f3' }, 'ar'),
      en: explainMove(start, { from: 'g1', to: 'f3' }, 'en'),
      illegal: explainMove(start, { from: 'e2', to: 'e5' }, 'ar'),
    };
  });
  ok(/[\u0600-\u06FF]/.test(why.ar) && /الحصان/.test(why.ar), 'the why under a move is written in Arabic', why.ar);
  ok(/knight/i.test(why.en), 'and in English when English is chosen', why.en);
  ok(why.illegal === '', 'an illegal move gets no explanation', why.illegal);

  // ---- the curriculum sheet, in Arabic, from the home card
  await page.click('#leaveBtn');
  await page.waitForSelector('#home.active', { timeout: 8000 });
  await page.evaluate(() => window.__cb.openTab('learn'));
  await page.click('#learnBtn');
  await page.waitForSelector('#learn:not([hidden])', { timeout: 6000 });
  const learn = await page.evaluate(() => {
    const areas = [...document.querySelectorAll('#learnBody .learn-area-head')].map((e) => e.textContent.trim());
    const cards = [...document.querySelectorAll('#learnBody .learn-card')];
    return {
      areas,
      cards: cards.length,
      arabicCards: cards.filter((c) => /[\u0600-\u06FF]/.test(c.textContent)).length,
      first: cards[0] ? cards[0].querySelector('h3').textContent.trim() : '',
      dir: document.querySelector('#learnBody').dir,
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
    };
  });
  ok(learn.areas.length === 3 && learn.areas.every((a) => /[\u0600-\u06FF]/.test(a)), 'the curriculum has its three areas in Arabic', learn.areas);
  ok(learn.cards >= 9 && learn.arabicCards === learn.cards, 'every lesson card is in Arabic', learn);
  ok(learn.dir === 'rtl', 'and the sheet reads right to left', learn.dir);
  ok(learn.overflow === true, 'the sheet fits a 390px phone', learn.overflow);
  await page.screenshot({ path: `${SHOTS}/42-arabic-learn.png` });
  await page.click('#learnClose');
  await page.waitForFunction(() => document.querySelector('#learn').hidden === true, { timeout: 4000 });
  ok(true, 'and it closes again');

  // back into a room for the reload check below
  await page.evaluate(() => window.__cb.openTab('play'));
  await page.click('#createBtn');
  await page.waitForSelector('#room.active', { timeout: 12000 });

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
