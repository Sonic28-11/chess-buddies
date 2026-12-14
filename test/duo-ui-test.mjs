// The lesson screen, driven the way a thumb drives it: a path of lessons, one
// lesson played to the end, the right answer turning green, the wrong one
// turning red with the move that was right, and the XP landing on the account.
//
//   node test/duo-ui-test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { PUZZLES } from '../public/puzzles.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8156);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-duo-ui');
const SHOTS = path.join(os.tmpdir(), 'chess-buddies-duo-shots');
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
await sleep(1400);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('cb.lang', 'ar');
  localStorage.setItem('cb.theme', 'marble');
});
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(BASE, { waitUntil: 'networkidle2' });
await page.evaluate(async () => {
  await fetch('/api/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ username: 'DuoUi', password: 'duo-ui-pass-1' }),
  });
});
await page.reload({ waitUntil: 'networkidle2' });

// ---- the path
await page.click('[data-tab="learn"]');
await page.waitForSelector('#duoPath .duo-node', { timeout: 8000 });
await sleep(500);
const pathState = await page.evaluate(() => ({
  nodes: document.querySelectorAll('#duoPath .duo-node').length,
  units: [...document.querySelectorAll('#duoPath .duo-unit-title')].map((e) => e.textContent.trim()),
  current: document.querySelectorAll('#duoPath .duo-node[data-state="current"]').length,
  locked: document.querySelectorAll('#duoPath .duo-node[data-state="locked"]').length,
  start: document.querySelector('.duo-start')?.textContent.replace(/\s+/g, ' ').trim() || '',
  hud: [...document.querySelectorAll('.duo-chip')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
  solved: document.querySelector('.duo-sub')?.textContent || '',
  dir: document.querySelector('#duoPath')?.getAttribute('dir'),
  overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  glyphBoxes: [...document.querySelectorAll('#duoPath')].some((e) => /\uFFFD|\u25A1/.test(e.textContent)),
}));
ok(pathState.nodes === 21, 'the path has twenty-one lessons', pathState.nodes);
ok(pathState.units.length === 7 && pathState.units.every((u) => /[\u0600-\u06FF]/.test(u)), 'seven stages, named in Arabic', pathState.units);
ok(pathState.current === 1 && pathState.locked === 20, 'one lesson is open and the rest are locked', pathState);
ok(/ابدأ/.test(pathState.start) && /\+10 XP/.test(pathState.start), 'the open lesson says what starting pays', pathState.start);
ok(pathState.hud.length === 3 && pathState.hud.some((c) => /∞/.test(c)), 'the header carries the streak, the XP and unlimited hearts', pathState.hud);
ok(/288/.test(pathState.solved), 'and how much of the tactics set is solved', pathState.solved);
ok(pathState.dir === 'rtl', 'the path reads right to left', pathState.dir);
ok(pathState.overflow, 'and fits a 390px phone with no sideways scroll', pathState);
ok(!pathState.glyphBoxes, 'no missing glyphs in the path', pathState.glyphBoxes);
await page.screenshot({ path: `${SHOTS}/01-path.png` });

// a locked lesson refuses to open
await page.click('#duoPath .duo-node[data-state="locked"]');
await sleep(300);
const lockedNotice = await page.evaluate(() => ({
  open: !document.getElementById('lessonRoot').hidden,
  notice: document.querySelector('.duo-notice')?.textContent || '',
}));
ok(!lockedNotice.open && /قبله/.test(lockedNotice.notice), 'a locked lesson says to finish the one before it', lockedNotice);

// ---- the lesson
await page.click('#duoPath .duo-node[data-state="current"]');
await page.waitForSelector('.duo-lesson', { timeout: 6000 });
await sleep(400);
const concept = await page.evaluate(() => ({
  hasX: !!document.querySelector('.duo-x'),
  hasBar: !!document.querySelector('.duo-bar span'),
  hasHearts: /∞/.test(document.querySelector('.duo-hearts')?.textContent || ''),
  hasEnergy: !!document.querySelector('.duo-energy svg'),
  tag: document.querySelector('.duo-tag')?.textContent.replace(/\s+/g, ' ').trim() || '',
  prompt: document.querySelector('.duo-prompt')?.textContent.trim() || '',
  bubble: document.querySelector('.duo-bubble')?.textContent.trim() || '',
  coords: document.querySelectorAll('.duo-coords span').length,
  face: !!document.querySelector('.duo-face'),
  bulb: !!document.querySelector('.duo-bulb'),
  main: document.querySelector('.duo-main')?.textContent.trim() || '',
  mainDisabled: document.querySelector('.duo-main')?.disabled,
  promptSize: parseFloat(getComputedStyle(document.querySelector('.duo-prompt')).fontSize),
  mainHeight: document.querySelector('.duo-main')?.getBoundingClientRect().height || 0,
  overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
}));
ok(concept.hasX && concept.hasBar && concept.hasHearts && concept.hasEnergy, 'the lesson bar has the close, the progress bar, hearts and energy', concept);
ok(/تمرين/.test(concept.tag), 'the first step is a problem, not an idea', concept.tag);
ok(/[\u0600-\u06FF]/.test(concept.prompt) && concept.promptSize >= 20, 'the prompt is a big Arabic headline', [concept.prompt, concept.promptSize]);
ok(concept.face && concept.bubble.length > 10, 'Eslam is there with the board in words', concept.bubble);
ok(concept.coords === 16, 'the board carries its files and ranks', concept.coords);
ok(concept.main === 'المتابعة' && concept.mainDisabled, 'continue stays grey until the problem is solved', concept);
ok(concept.mainHeight >= 48, 'and it is thumb-sized', concept.mainHeight);
ok(concept.bulb, 'the hint bulb is there', concept.bulb);
await page.screenshot({ path: `${SHOTS}/02-first-problem.png` });

const drill = await page.evaluate(() => ({
  prompt: document.querySelector('.duo-prompt')?.textContent.trim() || '',
  tag: document.querySelector('.duo-tag')?.textContent.replace(/\s+/g, ' ').trim() || '',
  squares: document.querySelectorAll('.duo-sq').length,
  pieces: document.querySelectorAll('.duo-sq img').length,
  disabled: document.querySelector('.duo-main')?.disabled,
  bar: document.querySelector('.duo-bar span')?.style.width,
}));
ok(drill.squares === 64 && drill.pieces >= 1, 'the basics stage opens with a board and one piece to move', drill);
ok(/حرّك|قدّم|انط|خد/.test(drill.prompt) && /تمرين/.test(drill.tag), 'it is a movement problem, not a tactic', drill);
ok(drill.disabled === true, 'continue stays grey until the piece has moved', drill.disabled);
await page.screenshot({ path: `${SHOTS}/03-drill.png` });

// hint bulb explains what the drill wants
await page.click('[data-act="hint"]');
await sleep(250);
const drillHint = await page.evaluate(() => document.querySelector('.duo-bubble')?.textContent.trim() || '');
ok(/المربعات المضيئة/.test(drillHint), 'the bulb explains the drill in words', drillHint);
await page.screenshot({ path: `${SHOTS}/04-hint.png` });

// move the piece to a square it can reach
const pieceSquare = await page.evaluate(() => {
  const white = [...document.querySelectorAll('.duo-sq img')].find((i) => (i.getAttribute('src') || '').includes('/w'));
  return white ? white.closest('.duo-sq').dataset.square : '';
});
await page.click(`.duo-sq[data-square="${pieceSquare}"]`);
await sleep(200);
const reachTargets = await page.evaluate(() => [...document.querySelectorAll('.duo-sq.target')].map((c) => c.dataset.square));
ok(reachTargets.length > 0, 'tapping the piece lights the squares it can reach', reachTargets.slice(0, 4));
await page.click(`.duo-sq[data-square="${reachTargets[0]}"]`);
await sleep(200);
await page.click('[data-act="main"]');
await sleep(450);
const drillDone = await page.evaluate(() => ({
  sheet: document.querySelector('.duo-sheet')?.dataset.state,
  title: document.querySelector('.duo-sheet-title')?.textContent.trim(),
  why: document.querySelector('.duo-sheet-why')?.textContent.trim() || '',
}));
ok(drillDone.sheet === 'ok' && /دي هي/.test(drillDone.title), 'any square the piece can reach counts as right', drillDone);
ok(/[\u0600-\u06FF]/.test(drillDone.why) && drillDone.why.length > 12, 'and Eslam says how that piece travels', drillDone.why);
await page.screenshot({ path: `${SHOTS}/05-drill-right.png` });

// ---- the tactics that follow
await page.click('.duo-sheet [data-act="next"]');
await sleep(400);
// Problems from the first tap: walk the movement problems until the first
// engine position shows up.
for (let i = 0; i < 8; i += 1) {
  const isPuzzle = await page.evaluate(() => /قم بحل اللغز/.test(document.querySelector('.duo-prompt')?.textContent || ''));
  if (isPuzzle) break;
  const sq = await page.evaluate(() => {
    const w = [...document.querySelectorAll('.duo-sq img')].find((x) => (x.getAttribute('src') || '').includes('/w'));
    return w ? w.closest('.duo-sq').dataset.square : '';
  });
  if (!sq) break;
  await page.click(`.duo-sq[data-square="${sq}"]`);
  await sleep(150);
  const to = await page.evaluate(() => document.querySelector('.duo-sq.target')?.dataset.square || '');
  if (!to) break;
  await page.click(`.duo-sq[data-square="${to}"]`);
  await sleep(150);
  await page.click('[data-act="main"]');
  await sleep(400);
  await page.click('.duo-sheet [data-act="next"]');
  await sleep(400);
}
const boardStep = await page.evaluate(() => ({
  prompt: document.querySelector('.duo-prompt')?.textContent.trim() || '',
  squares: document.querySelectorAll('.duo-sq').length,
  disabled: document.querySelector('.duo-main')?.disabled,
  bar: document.querySelector('.duo-bar span')?.style.width,
}));
ok(/قم بحل اللغز/.test(boardStep.prompt), 'then a real position asks for the move', boardStep.prompt);

// hint bulb draws the move
await page.click('[data-act="hint"]');
await sleep(250);
const hint = await page.evaluate(() => ({
  arrow: !!document.querySelector('.duo-arrow'),
  bubble: document.querySelector('.duo-bubble')?.textContent.trim() || '',
  used: !!document.querySelector('.duo-bulb.used'),
}));
ok(hint.arrow, 'the bulb draws the move on the board', hint.arrow);
ok(hint.used && hint.bubble.length > 5, 'and turns itself on', hint);
await page.screenshot({ path: `${SHOTS}/04-hint.png` });

const pool = PUZZLES.filter((p) => p.level === 1).slice(0, 4);
const first = pool[0];
await page.click(`.duo-sq[data-square="${first.from}"]`);
await sleep(150);
const targets = await page.evaluate(() => document.querySelectorAll('.duo-sq.target').length);
ok(targets > 0, 'tapping a piece shows where it can go', targets);
await page.click(`.duo-sq[data-square="${first.to}"]`);
await sleep(200);
const ready = await page.evaluate(() => ({ disabled: document.querySelector('.duo-main')?.disabled, moved: document.querySelectorAll('.duo-sq.moved').length }));
ok(ready.disabled === false && ready.moved >= 1, 'a chosen move lights the squares and wakes the button', ready);
await page.click('[data-act="main"]');
await sleep(450);
const right = await page.evaluate(() => ({
  sheet: document.querySelector('.duo-sheet')?.dataset.state,
  title: document.querySelector('.duo-sheet-title')?.textContent.trim(),
  why: document.querySelector('.duo-sheet-why')?.textContent.trim() || '',
  button: document.querySelector('.duo-sheet .duo-main')?.textContent.trim(),
  bar: document.querySelector('.duo-bar span')?.style.width,
}));
ok(right.sheet === 'ok' && /دي هي/.test(right.title), 'a right move opens the green sheet', right);
ok(/[\u0600-\u06FF]/.test(right.why) && right.why.length > 15, 'with Eslam explaining why', right.why);
ok(right.button === 'المتابعة', 'and one button to carry on', right.button);
ok(parseFloat(right.bar) > parseFloat(boardStep.bar), 'the progress bar moved on', [boardStep.bar, right.bar]);
await page.screenshot({ path: `${SHOTS}/05-correct.png` });

// ---- a wrong answer, on the next choice step
await page.click('.duo-sheet [data-act="next"]');
await sleep(400);
const choice = await page.evaluate(() => ({
  tiles: [...document.querySelectorAll('.duo-choice')].map((b) => b.textContent.trim()),
  disabled: document.querySelector('.duo-main')?.disabled,
}));
ok(choice.tiles.length === 3, 'a choice step lays out three moves', choice.tiles);
await page.evaluate(() => document.querySelector('.duo-choice[data-right="0"]')?.click());
await sleep(200);
await page.click('[data-act="main"]');
await sleep(450);
const wrong = await page.evaluate(() => ({
  sheet: document.querySelector('.duo-sheet')?.dataset.state,
  title: document.querySelector('.duo-sheet-title')?.textContent.trim(),
  sub: document.querySelector('.duo-sheet-sub')?.textContent.trim(),
}));
ok(wrong.sheet === 'bad' && /مش دي/.test(wrong.title), 'a wrong move opens the red sheet', wrong);
ok(/الإجابة الصح/.test(wrong.sub) && wrong.sub.length > 14, 'and shows the move that was right', wrong.sub);
await page.screenshot({ path: `${SHOTS}/06-wrong.png` });

// ---- finish the lesson
let ex = 3;
for (let guard = 0; guard < 14; guard++) {
  const state = await page.evaluate(() => ({
    finished: !!document.querySelector('.duo-complete'),
    sheet: !!document.querySelector('.duo-sheet'),
    kind: document.querySelector('.duo-board') ? 'board' : document.querySelector('.duo-choices') ? 'choice' : 'concept',
  }));
  if (state.finished) break;
  if (state.sheet) { await page.click('.duo-sheet [data-act="next"]'); await sleep(320); continue; }
  if (state.kind === 'concept') { await page.click('[data-act="main"]'); await sleep(320); continue; }
  if (state.kind === 'board') {
    const p = pool[ex - 1] || pool[0];
    await page.click(`.duo-sq[data-square="${p.from}"]`);
    await sleep(120);
    await page.click(`.duo-sq[data-square="${p.to}"]`);
    await sleep(150);
    await page.click('[data-act="main"]');
    await sleep(420);
    ex += 1;
    continue;
  }
  const san = await page.evaluate(() => document.querySelector('.duo-choice[data-right="1"]')?.textContent || '');
  await page.evaluate((txt) => {
    const tile = [...document.querySelectorAll('.duo-choice')].find((b) => b.textContent.trim() === txt);
    if (tile) tile.click();
  }, san);
  await sleep(220);
  await page.click('[data-act="main"]');
  await sleep(420);
}
const done = await page.evaluate(() => ({
  finished: !!document.querySelector('.duo-complete'),
  title: document.querySelector('.duo-done-title')?.textContent.trim(),
  sub: document.querySelector('.duo-done-sub')?.textContent.trim(),
  stats: [...document.querySelectorAll('.duo-stat b')].map((e) => e.textContent.trim()),
  streak: document.querySelector('.duo-streak-line')?.textContent.replace(/\s+/g, ' ').trim(),
  overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
}));
ok(done.finished && /خلصت الدرس/.test(done.title), 'the lesson ends on its own screen', done);
ok(done.stats.length === 2 && /10/.test(done.stats[0]) && /%/.test(done.stats[1]), 'with the XP earned and the accuracy', done.stats);
ok(/ورا بعض/.test(done.streak), 'and the streak it kept', done.streak);
ok(done.overflow, 'the complete screen fits a phone', done.overflow);
await page.screenshot({ path: `${SHOTS}/07-complete.png` });

// ---- back on the path
await page.click('[data-act="finish"]');
await sleep(700);
const after = await page.evaluate(() => ({
  closed: document.getElementById('lessonRoot').hidden,
  states: [...document.querySelectorAll('#duoPath .duo-node')].map((n) => n.dataset.state),
  hud: [...document.querySelectorAll('.duo-chip b')].map((e) => e.textContent.trim()),
  solved: document.querySelector('.duo-sub')?.textContent || '',
  lockedBody: document.body.classList.contains('duo-locked'),
}));
ok(after.closed && !after.lockedBody, 'finishing returns to the path and frees the page', after);
ok(after.states[0] === 'done' && after.states[1] === 'current', 'the lesson just played is ticked and the next one opens', after.states.slice(0, 3));
ok(after.hud[1] !== '0' && after.hud[0] === '1', 'the XP and the streak landed on the header', after.hud);
ok(/[1-9]/.test(after.solved), 'and the tactics set counted the positions the lesson solved', after.solved);
await page.screenshot({ path: `${SHOTS}/08-path-after.png` });

const server = await page.evaluate(async () => (await fetch('/api/learn', { credentials: 'same-origin' })).json());
ok(server.xp > 0 && server.done && server.done.u1l1, 'the server kept the lesson, so it survives a new phone', server);

// ---- English still reads, and nothing is a blank
await page.click('#langBtn');
await sleep(700);
await page.evaluate(() => window.__cb.openTab('learn'));
await sleep(500);
const en = await page.evaluate(() => ({
  dir: document.querySelector('#duoPath')?.getAttribute('dir'),
  start: document.querySelector('.duo-start')?.textContent.replace(/\s+/g, ' ').trim() || '',
  units: [...document.querySelectorAll('.duo-unit-title')].map((e) => e.textContent.trim()),
}));
ok(en.dir === 'ltr' && /start/i.test(en.start) && en.units.every((u) => /[a-z]/i.test(u)), 'the same path reads in English', en);
await page.screenshot({ path: `${SHOTS}/09-path-english.png` });

const realErrors = errors.filter((e) => !/401|Unauthorized/.test(e));
ok(realErrors.length === 0, 'no console errors while all of that happened', realErrors.slice(0, 3));

console.log(`\n${pass} passed, ${fails.length} failed`);
console.log('screenshots: ' + SHOTS);
await browser.close();
srv.kill();
if (fails.length) {
  console.log(fails.map((f) => '  - ' + f).join('\n'));
  process.exit(1);
}
