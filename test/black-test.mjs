// Owner plays black: the coach must follow the owner's colour, not white.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
import { Chess } from '../lib/chess.js';

const PORT = Number(process.env.TEST_PORT || 8093);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-black-test');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'chess-buddies-shots');
fs.rmSync(DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stdout.on('data', () => {});
srv.stderr.on('data', (d) => process.stderr.write(d));

let pass = 0;
const fails = [];
const ok = (c, l, x) => {
  if (c) {
    pass++;
    console.log('  ok   ' + l);
  } else {
    fails.push(l);
    console.log(`  FAIL ${l}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 300) : ''}`);
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await sleep(1100);
const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
});
const newPage = async () => {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1180, height: 900 });
  page.on('pageerror', (e) => console.log('    [pageerror]', e.message.slice(0, 200)));
  return page;
};

try {
  // owner creates the room and picks black
  const A = await newPage();
  await A.goto(`${BASE}/?key=${ownerKey}`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await A.type('#nameInput', 'Sonic28_11');
  await A.type('#passInput', 'owner-pass-1');
  await A.click('.seg-btn[data-color="b"]');
  await A.click('#createBtn');
  await A.waitForSelector('#room.active', { timeout: 8000 });
  const code = await A.$eval('#codeLabel', (el) => el.textContent.trim());
  const tagA = await A.$eval('#bottomPlayer .ptag', (el) => el.textContent);
  ok(/black/.test(tagA), 'owner created the room as black', tagA);
  ok((await A.evaluate(() => window.__cb.me && window.__cb.me.coach)) === true, 'the owner account signed in with the coach on');
  await A.screenshot({ path: `${SHOTS}/09-owner-as-black-waiting.png` });

  // friend joins as white
  const B = await newPage();
  await B.goto(BASE, { waitUntil: 'domcontentloaded' });
  await B.type('#nameInput', 'Omar');
  await B.type('#passInput', 'omar-pass-1');
  await B.type('#codeInput', code);
  await B.click('#joinBtn');
  await B.waitForFunction(() => window.__cb && window.__cb.room && window.__cb.room.status === 'playing', { timeout: 9000 });
  const tagB = await B.$eval('#bottomPlayer .ptag', (el) => el.textContent);
  ok(/white/.test(tagB), 'friend took white', tagB);

  // white opens, then black gets the coach
  await B.click('[data-sq="e2"]');
  await B.click('[data-sq="e4"]');
  await A.waitForFunction(() => window.__cb.room.moves.length === 1, { timeout: 9000 });
  await A.waitForSelector('.sq.coach-from', { timeout: 10000 });

  const hint = await A.evaluate(() => window.__cb.hint);
  const fen = await A.evaluate(() => window.__cb.room.fen);
  const board = new Chess(fen);
  const moving = board.get(hint.from);
  ok(moving && moving.color === 'b', 'the suggestion moves a black piece on black\'s turn', { hint, piece: moving });

  const fromSq = await A.$eval('.sq.coach-from', (el) => el.dataset.sq);
  const toSq = await A.$eval('.sq.coach-to', (el) => el.dataset.sq);
  ok(fromSq === hint.from && toSq === hint.to, 'the glow sits on the suggested squares', { fromSq, toSq, hint });

  const bottomLeft = await A.$eval('#board .sq', (el) => el.dataset.sq);
  ok(bottomLeft === 'h1', 'the board is flipped for the black player', bottomLeft);

  const tip = await A.$eval('#coachTip', (el) => ({ text: el.textContent.trim(), hidden: el.hidden }));
  ok(tip.hidden === false && tip.text.includes(hint.san), 'the line reads the suggested move for black', tip);
  await A.screenshot({ path: `${SHOTS}/10-owner-as-black-coach.png` });

  // and the suggestion is actually playable
  await A.click(`[data-sq="${hint.from}"]`);
  await A.click(`[data-sq="${hint.to}"]`);
  await A.waitForFunction(() => window.__cb.room.moves.length === 2, { timeout: 9000 });
  const played = await A.evaluate(() => window.__cb.room.moves.at(-1));
  ok(played.san === hint.san, 'playing the suggestion works and is recorded', played);
  await A.screenshot({ path: `${SHOTS}/11-owner-as-black-after-move.png` });

  // friend's view of the same moment has nothing
  ok((await B.$$eval('.sq.coach-from', (e) => e.length)) === 0, 'friend still sees nothing');

  // a rematch keeps the coach on the right side after colours swap
  await A.evaluate(() => document.querySelector('#resignBtn').click());
  await A.evaluate(() => document.querySelector('#resignBtn').click());
  await A.waitForFunction(() => window.__cb.room.status === 'resigned', { timeout: 8000 });
  await A.evaluate(() => document.querySelector('#rematchBtn').click());
  await B.evaluate(() => document.querySelector('#rematchBtn').click());
  await A.waitForFunction(() => window.__cb.room.status === 'playing' && window.__cb.room.moves.length === 0, { timeout: 9000 });
  const after = await A.evaluate(() => window.__cb.room.you.color);
  ok(after === 'w', 'after the rematch the owner is white', after);
  await A.waitForSelector('.sq.coach-from', { timeout: 10000 });
  const hint2 = await A.evaluate(() => window.__cb.hint);
  const b2 = new Chess(await A.evaluate(() => window.__cb.room.fen));
  ok(b2.get(hint2.from)?.color === 'w', 'the coach follows the owner to white', hint2);
} catch (err) {
  console.error('crashed', err.message);
  fails.push('crash: ' + err.message);
} finally {
  await browser.close();
  srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
