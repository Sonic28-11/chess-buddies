// The archive tab and the replay sheet, on a phone-sized window.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8191);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-archive-ui');
const SHOTS = path.join(os.tmpdir(), 'chess-buddies-archive-shots');
fs.rmSync(DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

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

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await sleep(1500);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
await page.evaluateOnNewDocument(() => localStorage.setItem('cb.lang', 'ar'));
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !/status of 401/.test(m.text())) errors.push(m.text()); });

await page.goto(BASE, { waitUntil: 'networkidle2' });
// sign in, then play a short game against the computer and resign it
const played = await page.evaluate(async () => {
  await fetch('/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ username: 'ArchiveUI', password: 'archive-pass-1' }) });
  const room = await (await fetch('/api/bot', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ color: 'w', level: 'easy', time: 5 }) })).json();
  await fetch(`/api/rooms/${room.code}/move`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ from: 'e2', to: 'e4' }) });
  await fetch(`/api/rooms/${room.code}/resign`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: '{}' });
  return room.code;
});
ok(!!played, 'a game was played and resigned', played);

await page.reload({ waitUntil: 'networkidle2' });
await page.evaluate(() => window.__cb.openTab('archive'));
await page.waitForSelector('.arc-row', { timeout: 8000 });
const rows = await page.$$eval('.arc-row', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
ok(rows.length === 1, 'the finished game is in the archive', rows);
ok(/خسرت|كسبت|تعادل/.test(rows[0]), 'the row says how it went', rows[0]);
await page.screenshot({ path: path.join(SHOTS, 'archive-list.png') });

await page.click('.arc-row');
await page.waitForSelector('.replay .rp-board', { timeout: 8000 });
await sleep(300);
const opened = await page.evaluate(() => ({
  squares: document.querySelectorAll('.replay .rp-sq').length,
  pieces: document.querySelectorAll('.replay .rp-sq img').length,
  count: document.querySelector('.rp-count').textContent,
  moves: document.querySelectorAll('.rp-move').length,
  notes: document.querySelector('.rp-notes').textContent.slice(0, 40),
}));
ok(opened.squares === 64, 'the replay draws a board', opened.squares);
ok(opened.pieces === 32, 'the replay starts at the opening position', opened.pieces);
ok(opened.moves >= 1, 'the moves are listed', opened.moves);
ok(opened.notes.length > 0, 'the notes area says something either way', opened.notes);
await page.screenshot({ path: path.join(SHOTS, 'archive-replay.png') });

// stepping forward
await page.click('[data-step="end"]');
await sleep(200);
const atEnd = await page.evaluate(() => ({
  count: document.querySelector('.rp-count').textContent,
  now: document.querySelectorAll('.rp-move.now').length,
  e2: document.querySelector('.replay .rp-sq[data-square="e2"] img') !== null,
  e4: document.querySelector('.replay .rp-sq[data-square="e4"] img') !== null,
}));
ok(atEnd.now === 1, 'the last move is marked', atEnd.now);
ok(!atEnd.e2 && atEnd.e4, 'the board actually changed: the pawn left e2 for e4', atEnd);
await page.click('[data-step="start"]');
await sleep(200);
const backToStart = await page.evaluate(() => document.querySelectorAll('.replay .rp-sq img').length);
ok(backToStart === 32, 'it steps back to the start', backToStart);

const box = await page.evaluate(() => {
  const el = document.querySelector('.rp-board');
  const r = el.getBoundingClientRect();
  const sheet = document.querySelector('.replay').getBoundingClientRect();
  return { w: Math.round(r.width), right: Math.round(r.right), sheetRight: Math.round(sheet.right) };
});
ok(box.w <= 390 && box.right <= 390 && box.sheetRight <= 390, 'the replay fits a 390px phone', box);

await page.click('.replay-close');
await sleep(200);
const closed = await page.evaluate(() => document.querySelectorAll('.replay').length);
ok(closed === 0, 'close puts it away', closed);

ok(errors.length === 0, 'no console errors', errors.slice(0, 3));
console.log('screenshots in ' + SHOTS);
await browser.close();
srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
