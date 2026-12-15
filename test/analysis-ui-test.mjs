// The analysis tab, on a phone-sized window, in both looks.
//
// One real game goes through the whole page: the PGN is pasted, Stockfish runs
// in the browser, the summary and the habits are drawn in Arabic, a training
// position is answered and the engine's reply appears. Then the same page is
// opened in the dark room and in English to make sure nothing is hard-wired to
// one look or one language.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8195);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-analysis-ui');
const SHOTS = path.join(os.tmpdir(), 'chess-buddies-analysis-shots');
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
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
page.on('console', (m) => {
  if (m.type() === 'error' && !/401|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200));
});

const FOOLS = `[Event "Live Chess"]
[Site "Chess.com"]
[White "leo28_11"]
[Black "tester"]
[Result "0-1"]
[TimeControl "600+5"]

1. f3 {[%clk 0:09:58]} e5 2. g4 {[%clk 0:09:55]} Qh4# 0-1`;

async function openAnalysis() {
  await page.waitForSelector('#homeTabs .tab[data-tab="analysis"]');
  await page.click('#homeTabs .tab[data-tab="analysis"]');
  await page.waitForSelector('#anPgn', { visible: true });
}

async function runGame() {
  await page.evaluate((text) => {
    const box = document.querySelector('#anPgn');
    box.value = text;
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }, FOOLS);
  await page.click('#anGo');
  await page.waitForSelector('#anSummary:not([hidden])', { timeout: 120000 });
  await sleep(300);
}

try {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(() => {
    localStorage.setItem('cb.lang', 'ar');
    localStorage.setItem('cb.appearance', 'white');
  });
  await page.reload({ waitUntil: 'load' });

  /* ------------------------------------------------------------ the tab */

  const tabLabel = await page.$eval('#homeTabs .tab[data-tab="analysis"]', (el) => el.textContent.trim());
  ok(tabLabel === 'تحليل', 'the tab is called تحليل in Arabic', tabLabel);
  await openAnalysis();
  ok(await page.$eval('.an-src', (el) => !!el), 'the source switch is there');
  const panes = await page.$$eval('.an-pane', (list) => list.map((p) => ({ pane: p.dataset.pane, hidden: p.hidden })));
  ok(panes.find((p) => p.pane === 'pgn') && !panes.find((p) => p.pane === 'pgn').hidden, 'PGN is the open pane');
  ok(panes.find((p) => p.pane === 'chesscom') && panes.find((p) => p.pane === 'chesscom').hidden, 'chess.com is behind the switch');
  await page.click('.an-src [data-src="chesscom"]');
  await sleep(150);
  const userBox = await page.$eval('#anUser', (el) => el.value);
  ok(userBox.length > 1, 'his chess.com name is filled in already', userBox);
  await page.click('.an-src [data-src="pgn"]');
  await sleep(150);

  /* --------------------------------------------------------- the analysis */

  const started = Date.now();
  await runGame();
  const took = Date.now() - started;
  ok(took < 90000, 'the engine got through the game on a phone-sized window', `${took}ms`);
  await page.screenshot({ path: path.join(SHOTS, '1-summary-white.png') });

  const summary = await page.evaluate(() => ({
    acc: (document.querySelector('.an-acc-num') || {}).textContent || '',
    label: (document.querySelector('.an-acc-label') || {}).textContent || '',
    counts: [...document.querySelectorAll('.an-counts li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
    moves: document.querySelectorAll('.an-move').length,
    marks: [...document.querySelectorAll('.an-move-mark')].map((m) => m.textContent.trim()).filter(Boolean),
    patterns: [...document.querySelectorAll('.an-pattern-name')].map((p) => p.textContent.trim()),
    advice: [...document.querySelectorAll('.an-advice li')].map((li) => li.textContent.trim()),
    graph: !!document.querySelector('.an-graph svg'),
    site: !!document.querySelector('.an-site'),
  }));
  ok(/\d+\.\d%/.test(summary.acc), 'there is an accuracy figure', summary.acc);
  ok(summary.label === 'الدقة', 'and it is labelled in Arabic', summary.label);
  ok(summary.moves === 4, 'every move of the game is listed', summary.moves);
  ok(summary.marks.includes('??'), 'the losing move is marked', summary.marks);
  ok(summary.patterns.length >= 1, 'a habit is named', summary.patterns);
  ok(summary.advice.length >= 1, 'and there is something to practise', summary.advice);
  ok(summary.graph, 'the eval line is drawn');
  ok(!summary.site, 'no chess.com number when the game was pasted');

  /* ------------------------------------------------------------- training */

  await page.click('.an-start');
  await sleep(400);
  const training = await page.evaluate(() => ({
    prompt: (document.querySelector('#anPrompt') || {}).textContent || '',
    squares: document.querySelectorAll('.an-sq').length,
    pieces: document.querySelectorAll('.an-sq img').length,
    visible: !document.querySelector('#anTrain').hidden,
  }));
  ok(training.visible, 'the training card opens');
  ok(training.prompt.includes('النقلة'), 'it asks about a move in Arabic', training.prompt);
  ok(training.squares === 64 && training.pieces >= 20, 'a real position is on the board', training);
  await page.screenshot({ path: path.join(SHOTS, '2-training-white.png'), fullPage: true });

  await page.evaluate(() => {
    document.querySelector('#anMove').value = 'a3';
    document.querySelector('#anWhy').value = 'بطلع بيدق';
  });
  await page.click('#anReveal');
  await page.waitForSelector('#anSay:not([hidden])', { timeout: 60000 });
  const said = await page.$eval('#anSay', (el) => el.textContent.trim());
  ok(/المحرك/.test(said), 'the engine speaks after him, not before', said);
  ok(said.includes('بطلع بيدق'), 'it keeps what he said', said);
  ok(await page.$eval('#anNext', (el) => !el.hidden), 'there is a next position');
  await page.screenshot({ path: path.join(SHOTS, '3-reveal-white.png'), fullPage: true });

  /* ------------------------------------------------------------- the dark */

  await page.evaluate(() => {
    localStorage.setItem('cb.appearance', 'dark');
  });
  await page.reload({ waitUntil: 'load' });
  await openAnalysis();
  await sleep(400);
  const stored = await page.evaluate(() => ({
    patterns: document.querySelectorAll('.an-pattern').length,
    theme: document.documentElement.dataset.theme,
    colour: getComputedStyle(document.querySelector('.an-card')).backgroundColor,
  }));
  ok(stored.theme === 'dark', 'the dark room is on', stored.theme);
  ok(stored.patterns >= 1, 'the habits he built are still there after a reload', stored.patterns);
  ok(stored.colour && stored.colour !== 'rgb(255, 255, 255)', 'the card wears the dark look', stored.colour);
  await page.screenshot({ path: path.join(SHOTS, '4-summary-dark.png'), fullPage: true });

  await runGame();
  await page.screenshot({ path: path.join(SHOTS, '5-summary-dark-fresh.png') });
  const darkGraph = await page.$eval('.an-graph svg', (el) => el.getBoundingClientRect().width > 100);
  ok(darkGraph, 'the eval line fills the card in the dark too');

  /* ----------------------------------------------------------- in English */

  await page.evaluate(() => localStorage.setItem('cb.lang', 'en'));
  await page.reload({ waitUntil: 'load' });
  await openAnalysis();
  await sleep(300);
  const english = await page.evaluate(() => ({
    tab: document.querySelector('#homeTabs .tab[data-tab="analysis"]').textContent.trim(),
    sub: document.querySelector('.an-card .card-sub').textContent.trim(),
    dir: document.documentElement.dir,
  }));
  ok(english.tab === 'analysis', 'the tab is analysis in English', english.tab);
  ok(/engine/i.test(english.sub), 'the page explains itself in English', english.sub);
  ok(english.dir === 'ltr', 'the page turns back to left to right', english.dir);
  await page.screenshot({ path: path.join(SHOTS, '6-english.png') });

  ok(errors.length === 0, 'no console errors', errors.slice(0, 3));
} catch (err) {
  fails.push('crashed: ' + err.message);
  console.log('  FAIL crashed: ' + err.message);
  try {
    await page.screenshot({ path: path.join(SHOTS, 'crash.png') });
  } catch {
    /* the page is gone */
  }
}

await browser.close();
srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
console.log('screenshots in ' + SHOTS);
if (fails.length) process.exit(1);
