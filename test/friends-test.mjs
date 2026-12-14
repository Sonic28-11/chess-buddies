// Two people, two browsers: add each other as friends, then send a challenge
// and end up on the same board. Also the phone layout, which is the one that
// matters.
//
//   node test/friends-test.mjs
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
const PORT = Number(process.env.TEST_PORT || 8099);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-friends-test');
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
  return new Promise((r) => setTimeout(r, 1000));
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
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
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

  // ---- two people sign in ------------------------------------------------
  for (const [p, name, pass] of [
    [phone, 'Islam', 'islam-pass-1'],
    [desk, 'Omar', 'omar-pass-1'],
  ]) {
    await p.goto(BASE, { waitUntil: 'domcontentloaded' });
    await p.type('#nameInput', name);
    await p.type('#passInput', pass);
    await p.click('#createBtn');
    await p.waitForSelector('#room.active', { timeout: 9000 });
    await p.click('#leaveBtn');
    await p.waitForSelector('#home.active', { timeout: 5000 });
  }
  ok(true, 'both accounts sign in and land back on the home screen');

  const signedIn = await phone.evaluate(() => ({
    social: !document.querySelector('#socialBox').hidden,
    who: document.querySelector('#whoName').textContent,
    auth: document.querySelector('#authBox').hidden,
  }));
  ok(signedIn.social && signedIn.who === 'Islam' && signedIn.auth, 'the friends box is there for a signed-in account', signedIn);

  const emptyNote = await phone.$eval('#friendList', (el) => el.textContent.trim());
  ok(/no friends yet/i.test(emptyNote), 'and says there are no friends yet', emptyNote);
  await phone.screenshot({ path: path.join(SHOTS, 'friends-empty-phone.png') });

  // ---- add each other ----------------------------------------------------
  await phone.evaluate(() => window.__cb.openTab('friends'));
  await phone.click('#addFriendBtn');
  await phone.waitForSelector('#addFriendRow:not([hidden])', { timeout: 3000 });
  await phone.type('#friendInput', 'Oma');
  await phone.waitForFunction(() => document.querySelector('#findResults [data-add]'), { timeout: 6000 });
  const found = await phone.$eval('#findResults', (el) => el.textContent.trim());
  ok(/Omar/.test(found), 'typing part of a name finds the account', found);
  await phone.screenshot({ path: path.join(SHOTS, 'friends-find-phone.png') });

  await phone.click('#findResults [data-add="Omar"]');
  await phone.waitForFunction(() => /waiting for Omar/i.test(document.querySelector('#sentList').textContent), { timeout: 6000 });
  ok(true, 'asking adds a waiting line on the sender side');

  await desk.waitForFunction(() => /wants to be friends/i.test(document.querySelector('#reqList').textContent), { timeout: 12000 });
  ok(true, 'the request arrives on the other side without a reload');
  await desk.screenshot({ path: path.join(SHOTS, 'friends-request-desktop.png') });

  await desk.evaluate(() => window.__cb.openTab('friends'));
  await desk.click('#reqList [data-accept="Islam"]');
  await desk.waitForFunction(() => document.querySelectorAll('#friendList .friend-row').length === 1, { timeout: 6000 });
  const friendName = await desk.$eval('#friendList .fname', (el) => el.textContent);
  ok(friendName === 'Islam', 'accepting puts the friend in the list', friendName);

  await phone.waitForFunction(() => document.querySelectorAll('#friendList .friend-row').length === 1, { timeout: 12000 });
  ok(true, 'and the sender sees the friendship too');

  const bothWays = await phone.evaluate(async () => (await (await fetch('/api/social')).json()).friends);
  ok(bothWays.length === 1 && bothWays[0].name === 'Omar', 'the friendship is on both accounts on the server', bothWays);
  await phone.screenshot({ path: path.join(SHOTS, 'friends-phone.png') });

  // ---- challenge ---------------------------------------------------------
  await phone.evaluate(() => window.__cb.openTab('play'));
  await phone.click('#timeSeg .seg-btn[data-time="5"]');
  await phone.evaluate(() => window.__cb.openTab('friends'));
  await phone.click('#friendList [data-challenge="Omar"]');
  await phone.waitForFunction(() => /challenge sent to Omar/i.test(document.querySelector('#sentList').textContent), { timeout: 6000 });
  ok(true, 'a challenge goes out with the time control on the home card');

  await desk.waitForSelector('#challengeBar:not([hidden])', { timeout: 12000 });
  const barText = await desk.$eval('#chText', (el) => el.textContent);
  ok(/Islam challenges you/.test(barText) && /5 min/.test(barText), 'the challenge shows up with who and how long', barText);
  await desk.screenshot({ path: path.join(SHOTS, 'challenge-bar-desktop.png') });

  await desk.click('#chAccept');
  await desk.waitForSelector('#room.active', { timeout: 9000 });
  const deskState = await desk.evaluate(() => ({
    code: window.__cb.code,
    status: window.__cb.room.status,
    me: window.__cb.room.you.color,
    white: window.__cb.room.players.w && window.__cb.room.players.w.name,
    black: window.__cb.room.players.b && window.__cb.room.players.b.name,
    time: window.__cb.room.timeControl.minutes,
  }));
  ok(deskState.status === 'playing' && deskState.time === 5, 'accepting starts a real game with that clock', deskState);
  ok(deskState.white === 'Islam' && deskState.black === 'Omar', 'the challenger keeps white and the other side is seated', deskState);

  // the sender is walked into the same board by the poll, no reload
  await phone.waitForSelector('#room.active', { timeout: 14000 });
  const phoneState = await phone.evaluate(() => ({ code: window.__cb.code, me: window.__cb.room.you.color, status: window.__cb.room.status }));
  ok(phoneState.code === deskState.code, 'the sender lands on the same board', phoneState);
  ok(phoneState.me === 'w' && phoneState.status === 'playing', 'and is white, as chosen', phoneState);

  // ---- the board it made still plays ------------------------------------
  await phone.click('[data-sq="e2"]');
  await phone.waitForSelector('.sq.sel', { timeout: 3000 });
  await phone.click('[data-sq="e4"]');
  await desk.waitForFunction(() => window.__cb.room.moves.length >= 1, { timeout: 9000, polling: 50 });
  ok(true, 'white can move on the challenged board');
  await phone.screenshot({ path: path.join(SHOTS, 'challenge-board-phone.png') });

  const chat = await desk.evaluate(() => window.__cb.room.chat.filter((m) => m.system).map((m) => m.text));
  ok(chat.some((t) => /challenged/.test(t)), 'the table says who challenged whom', chat);

  // ---- a challenge can be turned down -----------------------------------
  await desk.click('#leaveBtn');
  await desk.waitForSelector('#home.active', { timeout: 5000 });
  await phone.click('#leaveBtn');
  await phone.waitForSelector('#home.active', { timeout: 5000 });
  await desk.evaluate(() => window.__cb.openTab('friends'));
  await desk.click('#friendList [data-challenge="Islam"]');
  await phone.waitForSelector('#challengeBar:not([hidden])', { timeout: 12000 });
  const chText = await phone.$eval('#chText', (el) => el.textContent);
  ok(/Omar challenges you/.test(chText), 'the other way round works too', chText);
  await phone.screenshot({ path: path.join(SHOTS, 'challenge-bar-phone.png') });
  await phone.click('#chDecline');
  await phone.waitForFunction(() => document.querySelector('#challengeBar').hidden, { timeout: 6000 });
  ok(true, 'turning one down closes the bar');
  await desk.waitForFunction(() => !/challenge sent/i.test(document.querySelector('#sentList').textContent), { timeout: 12000 });
  ok(true, 'and the sender stops waiting');

  // ---- it is still there after a reload ---------------------------------
  await phone.reload({ waitUntil: 'domcontentloaded' });
  await phone.waitForFunction(() => document.querySelectorAll('#friendList .friend-row').length === 1, { timeout: 9000 });
  const afterReload = await phone.evaluate(() => ({
    who: document.querySelector('#whoName').textContent,
    friend: document.querySelector('#friendList .fname').textContent,
  }));
  ok(afterReload.who === 'Islam' && afterReload.friend === 'Omar', 'a reload keeps the account and the friend', afterReload);
  await phone.screenshot({ path: path.join(SHOTS, 'friends-reloaded-phone.png') });

  // the coach is still only the owner's
  const hint = await phone.evaluate(async () => {
    const r = await fetch('/api/rooms/AAAAA/hint', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    return r.status;
  });
  ok(hint === 404 || hint === 403, 'a friend still cannot reach the coach', hint);

  await browser.close();
}

try {
  await main();
} catch (err) {
  fails.push('threw: ' + err.message);
  console.log('FAIL  threw', err.stack);
} finally {
  if (srv) {
    const dead = new Promise((r) => srv.once('exit', r));
    srv.kill();
    await dead;
  }
}

console.log(`\n${pass} passed, ${fails.length} failed`);
console.log(`screenshots in ${SHOTS}`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
