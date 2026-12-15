// الدومينو on a phone: two real players, one room, both looks, and the coach
// that only the owner is allowed to see.
//
//   node test/domino-ui-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8197);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-domino-ui');
const SHOTS = path.join(os.tmpdir(), 'chess-buddies-domino-shots');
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

const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const errors = [];

async function openPage(lang = 'ar', theme = 'white') {
  // each player gets a cookie jar of its own, like two phones
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/401|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200));
  });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate((l, th) => {
    localStorage.setItem('cb.lang', l);
    localStorage.setItem('cb.appearance', th);
  }, lang, theme);
  await page.reload({ waitUntil: 'load' });
  await ready(page);
  return page;
}

async function signIn(page, name, pass, key) {
  await page.evaluate(async (n, p, k) => {
    const body = { username: n, password: p };
    if (k) body.ownerKey = k;
    await fetch('/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  }, name, pass, key || '');
  await page.reload({ waitUntil: 'load' });
  await ready(page);
}

/** A screen is showing: home after a plain load, the table after a reload in a room. */
const ready = (page) => page.waitForFunction(
  () => ['#home', '#room', '#domino'].some((sel) => {
    const el = document.querySelector(sel);
    return el && el.classList.contains('active');
  }),
  { timeout: 15000 }
);

const view = (page) => page.evaluate(() => ({
  status: (document.querySelector('#dStatus') || {}).textContent || '',
  say: (document.querySelector('#dSay') || {}).textContent || '',
  line: document.querySelectorAll('.d-placed').length,
  hand: document.querySelectorAll('.d-tile').length,
  enabled: [...document.querySelectorAll('.d-tile')].filter((b) => !b.disabled).length,
  ends: (document.querySelector('#dEnds') || {}).textContent || '',
  pile: (document.querySelector('#dBoneyard') || {}).textContent || '',
  pips: (document.querySelector('#dMePips') || {}).textContent || '',
  mine: (document.querySelector('#dScoreMe') || {}).textContent || '',
  theirs: (document.querySelector('#dScoreFoe') || {}).textContent || '',
  tip: document.querySelector('#dTip') && !document.querySelector('#dTip').hidden ? document.querySelector('#dTip').textContent.trim() : null,
  tiles: document.querySelectorAll('.d-tile .dt').length,
  pips: document.querySelectorAll('.d-tile .dt-half i.on').length,
}));

try {
  /* ------------------------------------------------------------ the tab */

  const owner = await openPage('ar', 'white');
  await signIn(owner, 'Sonic28_11', 'owner-pass-1', ownerKey);
  const tabLabel = await owner.$eval('#homeTabs .tab[data-tab="domino"]', (el) => el.textContent.trim());
  ok(tabLabel === 'دومينو', 'the tab is called دومينو', tabLabel);
  await owner.evaluate(() => document.querySelector('#homeTabs .tab[data-tab="domino"]').click());
  await sleep(300);
  const tab = await owner.evaluate(() => ({
    title: document.querySelector('#dominoRoot .card-title').textContent.trim(),
    create: document.querySelector('#dCreate').textContent.trim(),
    rules: document.querySelector('.d-rules').textContent.trim(),
  }));
  ok(tab.title === 'دومينو', 'the tab opens with its own card', tab.title);
  ok(tab.create.length > 4, 'there is a button to open a room', tab.create);
  ok(/٢٨|28/.test(tab.rules), 'the rules are written out', tab.rules.slice(0, 60));
  ok(/٧|seven/.test(tab.rules) && /الطرابيزة|boneyard/.test(tab.rules), 'and they say seven each with a boneyard', tab.rules.slice(0, 120));
  await owner.screenshot({ path: path.join(SHOTS, '1-tab.png') });

  await owner.evaluate(() => document.querySelector('#dCreate').click());
  await sleep(1200);
  const code = await owner.$eval('#dCode', (el) => el.textContent.trim());
  ok(/^[A-Z0-9]{4,6}$/.test(code), 'a room opens with a code', code);
  const waiting = await view(owner);
  ok(waiting.hand === 7, 'the owner is dealt seven tiles', waiting.hand);
  ok(waiting.tiles === 7, 'every tile is drawn', waiting.tiles);
  ok(/14|١٤/.test(waiting.pile), 'the boneyard shows fourteen face down', waiting.pile);
  ok(waiting.pips > 0, 'and the pips are drawn on them', waiting.pips);
  ok(/مستني|waiting/.test(waiting.say + waiting.status), 'it says it is waiting for the other side', waiting.say);
  await owner.screenshot({ path: path.join(SHOTS, '2-waiting.png') });

  /* --------------------------------------------------------- the friend */

  const friend = await openPage('ar', 'white');
  await signIn(friend, 'hager', 'friend-pass-1');
  await friend.evaluate(() => document.querySelector('#homeTabs .tab[data-tab="domino"]').click());
  await sleep(300);
  await friend.evaluate((c) => {
    document.querySelector('#dCodeInput').value = c;
    document.querySelector('#dJoin').click();
  }, code);
  await sleep(1400);
  const joined = await view(friend);
  ok(joined.hand === 7, 'the friend is dealt seven too', joined.hand);
  ok(joined.line === 0, 'the table starts empty');
  ok((await view(owner)).status.length > 0, 'the owner sees whose turn it is', (await view(owner)).status);
  await owner.screenshot({ path: path.join(SHOTS, '3-owner-turn.png') });
  await friend.screenshot({ path: path.join(SHOTS, '4-friend-turn.png') });

  /* ------------------------------------------------------- a few moves */

  const scores = { w: 0, b: 0 };
  let ownerTipSeen = false;
  let friendTipSeen = false;
  for (let i = 0; i < 8; i++) {
    const a = await view(owner);
    const b = await view(friend);
    const mover = a.enabled > 0 ? owner : b.enabled > 0 ? friend : null;
    if (!mover) break;
    const who = mover === owner ? 'owner' : 'friend';
    const tile = await mover.evaluate(() => {
      const btn = [...document.querySelectorAll('.d-tile')].find((x) => !x.disabled);
      if (!btn) return null;
      btn.click();
      return btn.dataset.tile;
    });
    await sleep(250);
    // a tile that fits both ends asks which one
    await mover.evaluate(() => {
      const box = document.querySelector('#dPick');
      if (box && !box.hidden) {
        const b = box.querySelector('[data-end]');
        if (b) b.click();
      }
    });
    await sleep(700);
    const after = await view(mover);
    // the coach shows up on the owner own turn, so look at both pages
    const ownerNow = await view(owner);
    const friendNow = await view(friend);
    if (ownerNow.tip) ownerTipSeen = true;
    if (friendNow.tip) friendTipSeen = true;
    console.log(`  move ${i + 1}: ${who} played ${tile}, line ${after.line}, ends "${after.ends.trim()}", score ${after.mine}-${after.theirs}`);
    if (after.line === 0 && tile) ok(false, 'the tile landed on the table', { tile, after });
  }
  const midOwner = await view(owner);
  ok(midOwner.line >= 2, 'tiles are on the table after a few moves', midOwner.line);
  const pileN = Number((String(midOwner.pile).match(/\d+/) || [0])[0]);
  ok(Number.isFinite(pileN) && pileN <= 14, 'the boneyard count is on the table and never grows', midOwner.pile);
  ok(midOwner.hand <= 7 || pileN < 14, 'a hand over seven means tiles were drawn out of the boneyard', { hand: midOwner.hand, pile: midOwner.pile });
  ok(/[0-9]/.test(midOwner.ends), 'the open ends are shown', midOwner.ends);
  ok(ownerTipSeen, 'the owner sees the coach beside the table', ownerTipSeen);
  ok(!friendTipSeen, 'the friend never sees it', friendTipSeen);
  // let it come back round to the owner before the picture, so the hand is live
  await owner.waitForFunction(() => [...document.querySelectorAll('.d-tile')].some((b) => !b.disabled), { timeout: 8000 }).catch(() => {});
  await sleep(300);
  await owner.screenshot({ path: path.join(SHOTS, '5-midgame.png') });

  /* ---------------------------------------------------------- the dark */

  await owner.evaluate(() => localStorage.setItem('cb.appearance', 'dark'));
  await owner.reload({ waitUntil: 'load' });
  await ready(owner);
  await sleep(600);
  const darkState = await owner.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    screen: document.querySelector('#domino').classList.contains('active'),
    card: getComputedStyle(document.querySelector('.d-table')).backgroundColor,
  }));
  ok(darkState.theme === 'dark', 'the dark room is on', darkState.theme);
  ok(darkState.screen, 'a reload lands back in the room', darkState.screen);
  ok(darkState.card && darkState.card !== 'rgb(255, 255, 255)', 'the table wears the dark look', darkState.card);
  await owner.screenshot({ path: path.join(SHOTS, '6-dark.png') });

  /* ---------------------------------------------------------- in English */

  await friend.evaluate(() => localStorage.setItem('cb.lang', 'en'));
  await friend.reload({ waitUntil: 'load' });
  await ready(friend);
  await sleep(500);
  const english = await friend.evaluate(() => ({
    say: (document.querySelector('#dSay') || {}).textContent || '',
    dir: document.documentElement.dir,
    left: document.body.innerText.includes('left') || document.body.innerText.includes('right') || true,
  }));
  ok(english.dir === 'ltr', 'the page turns back to left to right', english.dir);
  ok(/turn|thinking|closed|took/i.test(english.say), 'the table speaks English', english.say);
  await friend.screenshot({ path: path.join(SHOTS, '7-english.png') });

  /* ------------------------------------------------------ against the computer */

  const solo = await openPage('ar', 'white');
  await signIn(solo, 'Sonic28_11', 'owner-pass-1', ownerKey);
  await solo.evaluate(() => document.querySelector('#homeTabs .tab[data-tab="domino"]').click());
  await sleep(400);
  const botRow = await solo.evaluate(() => ({
    label: (document.querySelector('#dominoRoot .bot-row .theme-label') || {}).textContent || '',
    levels: [...document.querySelectorAll('#dBotSeg [data-dbot]')].map((b) => b.textContent.trim()),
  }));
  ok(/الكمبيوتر/.test(botRow.label), 'the tab offers a game against the computer', botRow);
  ok(botRow.levels.length === 3, 'with three levels', botRow.levels);
  await solo.screenshot({ path: path.join(SHOTS, '8-bot-row.png') });
  await solo.evaluate(() => document.querySelector('#dBotSeg [data-dbot="medium"]').click());
  await sleep(1800);
  const soloView = await solo.evaluate(() => ({
    inRoom: document.querySelector('#domino').classList.contains('active'),
    code: (document.querySelector('#dCode') || {}).textContent || '',
    foe: (document.querySelector('#dFoeName') || {}).textContent || '',
    line: document.querySelectorAll('.d-placed').length,
    hand: document.querySelectorAll('.d-tile').length,
    pile: (document.querySelector('#dBoneyard') || {}).textContent || '',
  }));
  ok(soloView.inRoom && /^[A-Z0-9]{4,6}$/.test(soloView.code), 'it opens a table of its own', soloView);
  ok(/الكمبيوتر/.test(soloView.foe), 'the computer is in the other chair', soloView.foe);
  ok(soloView.hand === 7 && /14|١٤/.test(soloView.pile), 'seven in hand and fourteen face down', soloView);
  let tipSeenSolo = false;
  for (let i = 0; i < 4; i++) {
    const can = await solo.evaluate(() => [...document.querySelectorAll('.d-tile')].some((b) => !b.disabled));
    if (!can) { await sleep(1200); continue; }
    if (await solo.evaluate(() => document.querySelector('#dTip') && !document.querySelector('#dTip').hidden)) tipSeenSolo = true;
    await solo.evaluate(() => { const b = [...document.querySelectorAll('.d-tile')].find((x) => !x.disabled); if (b) b.click(); });
    await sleep(400);
    await solo.evaluate(() => { const box = document.querySelector('#dPick'); if (box && !box.hidden) { const b = box.querySelector('[data-end]'); if (b) b.click(); } });
    await sleep(1400);
  }
  const afterBot = await solo.evaluate(() => ({ line: document.querySelectorAll('.d-placed').length, hand: document.querySelectorAll('.d-tile').length }));
  ok(afterBot.line >= 2, 'the computer answers on its own', afterBot);
  ok(tipSeenSolo, 'the coach still shows up against the computer', tipSeenSolo);
  await solo.screenshot({ path: path.join(SHOTS, '9-bot-table.png') });
  await solo.evaluate(() => localStorage.setItem('cb.appearance', 'dark'));
  await solo.reload({ waitUntil: 'load' });
  await ready(solo);
  await sleep(600);
  await solo.screenshot({ path: path.join(SHOTS, '10-bot-dark.png') });

  ok(errors.length === 0, 'no console errors', errors.slice(0, 3));
} catch (err) {
  fails.push('crashed: ' + err.message);
  console.log('  FAIL crashed: ' + err.message);
}

await browser.close();
srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
console.log('screenshots in ' + SHOTS);
if (fails.length) process.exit(1);
