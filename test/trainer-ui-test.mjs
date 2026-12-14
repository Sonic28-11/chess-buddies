// The trainer has to work with a thumb: tap the piece, tap the square, and the
// board answers. This drives the real page in a phone-sized window.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { Chess } from '../lib/chess.js';
import { PUZZLES } from '../public/puzzles.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8151);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-trainer-test');
const SHOTS = path.join(os.tmpdir(), 'chess-buddies-trainer-shots');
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
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(BASE, { waitUntil: 'networkidle2' });
await page.evaluate(async () => {
  await fetch('/api/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ username: 'TrainerTest', password: 'trainer-pass-1' }),
  });
});
await page.reload({ waitUntil: 'networkidle2' });
await page.evaluate(() => window.__cb.openTab('learn'));
await page.click('#learnBtn');
await page.waitForSelector('.pz-board .pz-sq', { timeout: 8000 });

const title = await page.$eval('.pz-title', (el) => el.textContent);
ok(/مسائل/.test(title), 'the trainer sits at the top of the learn sheet', title);
const squares = await page.$$eval('.pz-board .pz-sq', (els) => els.length);
ok(squares === 64, 'the puzzle board draws all 64 squares', squares);

// ---- the first puzzle, solved the right way
const first = PUZZLES[0];
await page.click(`.pz-board [data-square="${first.from}"]`);
const marked = await page.$$eval('.pz-board .pz-sq.sel', (els) => els.length);
ok(marked === 1, 'tapping a piece marks it', marked);
const dots = await page.$$eval('.pz-board .pz-sq.target', (els) => els.length);
ok(dots > 0, 'the squares it can reach are shown', dots);
await page.screenshot({ path: path.join(SHOTS, 'trainer-picked.png') });
await page.click(`.pz-board [data-square="${first.to}"]`);
await sleep(500);
const solvedState = await page.evaluate(() => ({
  status: document.querySelector('.pz-status').textContent,
  statusClass: document.querySelector('.pz-status').className,
  why: document.querySelector('.pz-why').hidden ? '' : document.querySelector('.pz-why-text').textContent,
  name: document.querySelector('.pz-why-name').textContent,
  progress: document.querySelector('.pz-progress').textContent,
  next: document.querySelector('.pz-next').hidden === false,
}));
ok(solvedState.statusClass.includes('good'), 'a right answer is called right', solvedState.status);
ok(solvedState.why.length > 20, 'Eslam explains the move', solvedState.why);
ok(/إسلام/.test(solvedState.name), 'the explanation is signed by Eslam', solvedState.name);
ok(/1 من/.test(solvedState.progress), 'progress counts the solve', solvedState.progress);
ok(solvedState.next, 'the next puzzle is offered');
await page.screenshot({ path: path.join(SHOTS, 'trainer-correct.png') });

const saved = await page.evaluate(async () => (await (await fetch('/api/puzzles', { credentials: 'same-origin' })).json()).solved);
ok(saved.includes(first.id), 'the solve is saved to the account', saved);

// ---- the next one, answered wrong first
await page.click('.pz-next');
await sleep(400);
const second = PUZZLES[1];
const game = new Chess(second.fen);
const legal = game.moves({ verbose: true }).filter((m) => m.from === second.from && m.to !== second.to);
const wrongTo = legal.length ? legal[0].to : null;
ok(!!wrongTo, 'there is a plausible wrong move to try', wrongTo);
await page.click(`.pz-board [data-square="${second.from}"]`);
await page.click(`.pz-board [data-square="${wrongTo}"]`);
await sleep(900);
const wrongState = await page.evaluate(() => ({
  status: document.querySelector('.pz-status').textContent,
  statusClass: document.querySelector('.pz-status').className,
  reveal: document.querySelector('.pz-reveal').hidden === false,
  boardBack: document.querySelectorAll('.pz-board .pz-sq img').length,
}));
ok(wrongState.statusClass.includes('bad'), 'a wrong move says so', wrongState.status);
ok(wrongState.status.length > 20, 'and it gives him something to think about', wrongState.status);
ok(wrongState.reveal, 'the answer is one tap away', wrongState.reveal);
await page.screenshot({ path: path.join(SHOTS, 'trainer-wrong.png') });

// the board goes back so he can try again
const backToStart = new Chess(second.fen).board().flat().filter(Boolean).length;
ok(wrongState.boardBack === backToStart, 'the board returns to the position he was given', { got: wrongState.boardBack, want: backToStart });

// ---- asking for the answer
await page.click('.pz-reveal');
await sleep(400);
const revealed = await page.evaluate(() => ({
  why: document.querySelector('.pz-why').hidden ? '' : document.querySelector('.pz-why-text').textContent,
  next: document.querySelector('.pz-next').hidden === false,
  progress: document.querySelector('.pz-progress').textContent,
}));
ok(revealed.why.length > 20, 'showing the answer explains it too', revealed.why);
ok(revealed.next, 'and then it moves on');
ok(/1 من/.test(revealed.progress), 'a revealed puzzle does not count as solved', revealed.progress);

// ---- and the progress survives a reload
await page.reload({ waitUntil: 'networkidle2' });
await page.evaluate(() => window.__cb.openTab('learn'));
await page.click('#learnBtn');
await page.waitForSelector('.pz-progress', { timeout: 8000 });
await sleep(800);
const afterReload = await page.$eval('.pz-progress', (el) => el.textContent);
ok(/1 من/.test(afterReload), 'the count is still there after a reload', afterReload);

const box = await page.evaluate(() => {
  const el = document.querySelector('.pz-card');
  const r = el.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) };
});
ok(box.w > 300 && box.w <= 390, 'the trainer fits the phone width', box);
ok(box.right <= 390, 'nothing spills off the right edge', box);
// the signed-out calls before the test signs in answer 401 on purpose
const realErrors = errors.filter((e) => !/status of 401/.test(e));
ok(realErrors.length === 0, 'no console errors', realErrors.slice(0, 3));

await page.screenshot({ path: path.join(SHOTS, 'trainer-reload.png') });
console.log('screenshots in ' + SHOTS);
await browser.close();
srv.kill();
await sleep(200);
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
