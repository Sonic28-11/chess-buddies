// Her table, on a phone: when her game ends his line sits over the board for a
// few seconds and then goes, a win brings the party, and none of it takes a
// click away from the result card, the rematch button or the chat.
//
//   node test/gogo-ui-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const PORT = Number(process.env.TEST_PORT || 8151);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-gogo-ui');
const SHOTS = process.env.SHOTS || '/downloads/gogo-ui';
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
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 400) : ''}`);
  }
}

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await sleep(1500);

// ---- two accounts and a room, made the way the site makes them ------------
function person() {
  return { cookie: '' };
}
async function call(method, pathname, body, who) {
  const headers = { 'content-type': 'application/json' };
  if (who && who.cookie) headers.cookie = who.cookie;
  const res = await fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (who) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (set.length) who.cookie = set.map((c) => c.split(';')[0]).join('; ');
  }
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

// the two of them sign in through the page, the way they would; these two
// handles are only for sending moves from the test itself
const gogo = person();
const ali = person();

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
});

async function herPage() {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('cb.lang', 'ar');
  });
  page.on('pageerror', (e) => console.log('    [pageerror]', e.message.slice(0, 200)));
  return page;
}

async function signIn(page, name, password, code) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#nameInput', { timeout: 10000 });
  await page.type('#nameInput', name);
  await page.type('#passInput', password);
  if (code) {
    await page.type('#codeInput', code);
    await page.click('#joinBtn');
  } else {
    await page.click('#createBtn');
  }
  await page.waitForSelector('#room.active', { timeout: 12000 });
  await sleep(500);
}

const HERS = await herPage();
const HIS = await herPage();

// she opens the table herself, as she would on her phone
await signIn(HERS, 'Gogo', 'gogo-pass-1');
const firstCode = await HERS.$eval('#codeLabel', (el) => el.textContent.trim());
ok(/^[A-Z0-9]{5}$/.test(firstCode), 'she can open a table from her phone', firstCode);

// the handles the test uses to send moves for both of them
await call('POST', '/api/session', { name: 'Gogo', password: 'gogo-pass-1' }, gogo);
await call('POST', '/api/session', { name: 'Ali', password: 'ali-pass-1' }, ali);
await call('POST', `/api/rooms/${firstCode}/join`, {}, ali);

// he joins the same table on his own screen, so the other side is a real one
await HIS.setViewport({ width: 1180, height: 900 });
await signIn(HIS, 'Ali', 'ali-pass-1', firstCode);

async function openRoom(code) {
  for (const page of [HERS, HIS]) {
    await page.goto(`${BASE}/#${code}`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#room.active', { timeout: 12000 });
  }
  await sleep(400);
}

async function boardState(page) {
  return page.evaluate(() => {
    const banner = document.querySelector('#vipBanner');
    const party = document.querySelector('#vipParty');
    const chat = document.querySelector('#chatLog');
    const again = document.querySelector('#overlayRematch');
    const style = banner ? getComputedStyle(banner) : null;
    const rect = banner && !banner.hidden ? banner.getBoundingClientRect() : null;
    const hit = rect
      ? document.elementFromPoint(Math.round(rect.left + rect.width / 2), Math.round(rect.top + rect.height / 2))
      : null;
    let againHit = null;
    if (again) {
      const r = again.getBoundingClientRect();
      const el = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
      againHit = el ? el.id || el.className || el.tagName : null;
    }
    return {
      bannerShown: !!(banner && !banner.hidden),
      bannerText: banner ? banner.innerText.replace(/\s+/g, ' ').trim() : '',
      bannerPointer: style ? style.pointerEvents : null,
      bannerZ: style ? Number(style.zIndex) : null,
      bannerRect: rect ? { x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) } : null,
      bannerHitId: hit ? hit.id || hit.className || hit.tagName : null,
      partyShown: !!(party && !party.hidden),
      partyPieces: party ? party.children.length : 0,
      partyPointer: party ? getComputedStyle(party).pointerEvents : null,
      chatText: chat ? chat.innerText.replace(/\s+/g, ' ').trim() : '',
      againText: again ? again.innerText.trim() : null,
      againHit,
      overlayShown: !document.querySelector('#boardOverlay').hidden,
      board: (() => {
        const r = document.querySelector('#board').getBoundingClientRect();
        const holder = document.querySelector('#boardHolder').getBoundingClientRect();
        return {
          w: Math.round(r.width),
          h: Math.round(r.height),
          bannerTopInBoard: rect ? Math.round(rect.top - holder.top) : null,
          holderTop: Math.round(holder.top),
        };
      })(),
    };
  });
}

// ---- a win: she keeps the game, he resigns --------------------------------
console.log('\na win');
const code = firstCode;
await openRoom(code);
await call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' }, gogo);
await sleep(300);
await call('POST', `/api/rooms/${code}/resign`, {}, ali);
await sleep(2200);
const win = await boardState(HERS);
await HERS.screenshot({ path: `${SHOTS}/phone-win-banner.png` });
ok(win.bannerShown, 'his line is over the board when she wins', win);
ok(win.bannerText.includes('إسلام'), 'it is signed with his name', win.bannerText);
ok(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(win.bannerText), 'and it carries an emoji', win.bannerText);
ok(win.bannerPointer === 'none', 'the line never takes a click', win.bannerPointer);
ok(win.bannerZ >= 6, 'it sits above the result card', win.bannerZ);
ok(win.partyShown && win.partyPieces >= 20, 'a win brings balloons, hearts and confetti', win);
ok(win.partyPointer === 'none', 'the party takes no clicks either', win.partyPointer);
ok(win.againText !== null && win.againHit === 'overlayRematch', 'the rematch button is still the thing under the finger', win.againHit);
ok(win.bannerHitId !== 'vipBanner', 'the line does not sit between her and the board', win.bannerHitId);
ok(win.chatText.length > 0 && win.chatText.includes('جوجو'), 'the chat keeps the whole line', win.chatText.slice(-160));
ok(win.board.bannerTopInBoard !== null && win.board.bannerTopInBoard < 20, 'the line sits at the top edge of the board, not over the middle of it', win.board);
ok(win.board.bannerTopInBoard + win.bannerRect.h < win.board.h * 0.45, 'and it takes less than half the board', { banner: win.bannerRect, board: win.board });

const hisView = await boardState(HIS);
ok(!hisView.bannerShown && !hisView.partyShown, 'the other player sees none of it', { banner: hisView.bannerShown, party: hisView.partyShown });

await sleep(6000);
const gone = await boardState(HERS);
ok(!gone.bannerShown, 'the line clears itself after a few seconds', gone.bannerShown);
ok(!gone.partyShown, 'and so does the party', gone.partyShown);

// ---- a loss: no party, still a word over the board ------------------------
console.log('\na loss');
const room2 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
const code2 = room2.data.code;
await call('POST', `/api/rooms/${code2}/join`, {}, ali);
await openRoom(code2);
for (const [who, from, to] of [
  [gogo, 'f2', 'f3'],
  [ali, 'e7', 'e5'],
  [gogo, 'g2', 'g4'],
  [ali, 'd8', 'h4'],
]) {
  await call('POST', `/api/rooms/${code2}/move`, { from, to }, who);
  await sleep(120);
}
await sleep(1600);
const loss = await boardState(HERS);
await HERS.screenshot({ path: `${SHOTS}/phone-loss-banner.png` });
ok(loss.bannerShown, 'she gets a word after a loss too', loss.bannerText);
ok(!loss.partyShown, 'but no party for a loss', loss.partyShown);
ok(loss.bannerPointer === 'none', 'and it still takes no clicks', loss.bannerPointer);
ok(loss.againHit === 'overlayRematch', 'the rematch button is still reachable', loss.againHit);
ok(loss.chatText.includes('جوجو'), 'the chat has the whole thing', loss.chatText.slice(-160));

// ---- a good game she did not win ----------------------------------------
console.log('\na good game she did not win');
const room3 = await call('POST', '/api/rooms', { color: 'w', time: 5 }, gogo);
const code3 = room3.data.code;
await call('POST', `/api/rooms/${code3}/join`, {}, ali);
await openRoom(code3);
for (const [who, from, to] of [
  [gogo, 'e2', 'e4'],
  [ali, 'e7', 'e5'],
  [gogo, 'f1', 'c4'],
  [ali, 'g8', 'f6'],
  [gogo, 'b1', 'c3'],
  [ali, 'f6', 'e4'],
  [gogo, 'c3', 'e4'],
  [ali, 'b8', 'c6'],
  [gogo, 'd2', 'd3'],
]) {
  const mv = await call('POST', `/api/rooms/${code3}/move`, { from, to }, who);
  if (mv.status !== 200) ok(false, `move ${from}${to}`, mv.data);
  await sleep(100);
}
await call('POST', `/api/rooms/${code3}/draw`, {}, gogo);
await call('POST', `/api/rooms/${code3}/draw`, {}, ali);
await sleep(1600);
const good = await boardState(HERS);
await HERS.screenshot({ path: `${SHOTS}/phone-good-banner.png` });
ok(good.bannerShown, 'a good game gets a word too', good.bannerText);
ok(!good.partyShown, 'no party without a win', good.partyShown);
ok(good.bannerPointer === 'none', 'and no click taken', good.bannerPointer);

const said = await call('GET', `/api/rooms/${code3}`, undefined, gogo);
const tone = (said.data.chat || []).filter((m) => m.kind === 'gogo').pop();
ok(tone && tone.tone === 'good', 'the server calls it a good game', tone && tone.tone);

await browser.close();
srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
console.log(`shots in ${SHOTS}`);
if (fails.length) process.exit(1);
