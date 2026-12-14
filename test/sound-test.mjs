// The table's sounds, checked the way a phone hears them: the module loads, the
// right sound is picked for each kind of move, the first tap unlocks audio, the
// mute choice sticks across a reload, and a real move in a real room makes a
// sound.
//
//   node test/sound-test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8166);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-sound');
const SHOTS = path.join(os.tmpdir(), 'chess-buddies-sound-shots');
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

let browser;
async function main() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`${BASE}/`);
      if (r.ok) break;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }

  browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      // A phone with the person's finger on it: audio is allowed once they touch.
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
    ],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    // The session probe answers 401 until the account exists, which is expected.
    if (m.type() === 'error' && !/401|Unauthorized/.test(m.text())) errors.push(m.text());
  });
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('cb.lang', 'ar');
  });

  const fileResp = await page.goto(`${BASE}/sfx.js`, { waitUntil: 'domcontentloaded' });
  ok(fileResp && fileResp.status() === 200, 'the sound module is served', fileResp && fileResp.status());
  const ctype = fileResp && (fileResp.headers()['content-type'] || '');
  ok(/javascript/.test(ctype), 'served as javascript', ctype);

  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(400);

  const exported = await page.evaluate(async () => {
    const m = await import('/sfx.js');
    return Object.keys(m).sort();
  });
  for (const name of ['play', 'soundForMove', 'setMuted', 'isMuted', 'unlock', 'ready', 'played']) {
    ok(exported.includes(name), `module exports ${name}`, exported);
  }

  const picks = await page.evaluate(async () => {
    const { soundForMove } = await import('/sfx.js');
    return {
      plain: soundForMove({ san: 'Nf3' }),
      capture: soundForMove({ san: 'Nxe5', capture: 'p' }),
      check: soundForMove({ san: 'Bb5+', check: true }),
      mate: soundForMove({ san: 'Qh7#', check: true, mate: true }),
      castle: soundForMove({ san: 'O-O' }),
      promote: soundForMove({ san: 'e8=Q', promotion: 'q' }),
    };
  });
  ok(picks.plain === 'move', 'a quiet move clicks', picks.plain);
  ok(picks.capture === 'capture', 'a capture knocks', picks.capture);
  ok(picks.check === 'check', 'a check chimes', picks.check);
  ok(picks.mate === 'gameover', 'mate plays the end phrase, not the chime', picks.mate);
  ok(picks.castle === 'castle', 'castling is two knocks', picks.castle);
  ok(picks.promote === 'promote', 'a promotion runs up', picks.promote);

  // Each sound, rendered offline and measured: loud enough to hear, and as long
  // as the gesture it is meant to be.
  const shapes = await page.evaluate(async () => {
    const { renderPeak } = await import('/sfx.js');
    const out = {};
    for (const name of ['move', 'capture', 'castle', 'check', 'promote', 'gameover', 'lowtime']) {
      out[name] = await renderPeak(name);
    }
    return out;
  });
  ok(shapes.move && shapes.move.peak > 0.08, 'the move click is audible', shapes.move);
  ok(shapes.move && shapes.move.ms >= 25 && shapes.move.ms <= 140, 'the move click is short', shapes.move);
  ok(shapes.capture && shapes.capture.peak > shapes.move.peak, 'a capture is harder than a move', { capture: shapes.capture, move: shapes.move });
  ok(shapes.castle && shapes.castle.ms > shapes.move.ms + 40, 'a castle is two knocks', shapes.castle);
  ok(shapes.check && shapes.check.ms > 150, 'a check rings on', shapes.check);
  ok(shapes.promote && shapes.promote.ms > 200, 'a promotion is a run', shapes.promote);
  ok(shapes.gameover && shapes.gameover.ms > 400, 'the end phrase is the longest', shapes.gameover);
  ok(shapes.lowtime && shapes.lowtime.peak < shapes.move.peak, 'the clock tick stays under the moves', shapes.lowtime);

  const before = await page.evaluate(async () => {
    const m = await import('/sfx.js');
    return { ready: m.ready(), muted: m.isMuted() };
  });
  ok(before.muted === false, 'sound starts on', before.muted);
  ok(before.ready === false, 'audio is locked before the first touch', before.ready);

  // The first touch on the page is what a phone needs.
  await page.mouse.click(200, 300);
  await sleep(250);
  const afterTouch = await page.evaluate(async () => {
    const m = await import('/sfx.js');
    return { ready: m.ready(), played: m.play('move') };
  });
  ok(afterTouch.ready === true, 'the first tap unlocks audio', afterTouch);
  ok(afterTouch.played === true, 'a sound actually plays after the unlock', afterTouch.played);

  const logged = await page.evaluate(async () => (await import('/sfx.js')).played());
  ok(logged.includes('move'), 'the played log records it', logged);

  const muteOn = await page.evaluate(async () => {
    const m = await import('/sfx.js');
    m.setMuted(true);
    return { played: m.play('capture'), stored: localStorage.getItem('chessSound') };
  });
  ok(muteOn.played === false, 'muted means nothing plays', muteOn);
  ok(muteOn.stored === 'off', 'the mute is written down', muteOn.stored);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(400);
  const stillMuted = await page.evaluate(async () => (await import('/sfx.js')).isMuted());
  ok(stillMuted === true, 'the mute survives a reload', stillMuted);

  // The switch in the look tab, and the speaker in the room.
  await page.click('.tab[data-tab="look"]');
  await sleep(250);
  const seg = await page.$$eval('#soundSeg .seg-btn', (els) => els.map((e) => e.dataset.sound));
  ok(seg.join(',') === 'on,off', 'the look tab has an on/off row', seg);
  ok(
    await page.$eval('#soundSeg .seg-btn[data-sound="off"]', (e) => e.classList.contains('active')),
    'the row shows the stored choice',
  );
  await page.click('#soundSeg .seg-btn[data-sound="on"]');
  await sleep(200);
  const turnedOn = await page.evaluate(async () => ({
    muted: (await import('/sfx.js')).isMuted(),
    stored: localStorage.getItem('chessSound'),
    on: document.querySelector('#soundSeg .seg-btn[data-sound="on"]').classList.contains('active'),
  }));
  ok(turnedOn.muted === false && turnedOn.stored === 'on' && turnedOn.on, 'tapping on turns them on', turnedOn);
  await page.screenshot({ path: path.join(SHOTS, 'sound-row.png') });

  // A real room: Eslam takes the other chair, and the first move clicks.
  await page.evaluate(async () => {
    await fetch('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username: 'SoundTest', password: 'sound-test-pass-1' }),
    });
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(600);
  await page.click('.tab[data-tab="eslam"]');
  await sleep(200);
  await page.click('#eslamBtn');
  await sleep(1500);
  const room = await page.evaluate(() => ({
    code: document.querySelector('#codeLabel')?.textContent.trim(),
    speaker: !!document.querySelector('#soundBtn'),
    pressed: document.querySelector('#soundBtn')?.getAttribute('aria-pressed'),
  }));
  ok(room.code && room.code !== '·····', 'a game started', room.code);
  ok(room.speaker === true, 'the room has its speaker button', room.speaker);
  ok(room.pressed === 'true', 'it reads as on', room.pressed);

  const countBefore = await page.evaluate(async () => (await import('/sfx.js')).played().length);
  await page.click('[data-sq="e2"]');
  await sleep(200);
  await page.click('[data-sq="e4"]');
  await sleep(1200);
  const afterMove = await page.evaluate(async () => (await import('/sfx.js')).played());
  ok(afterMove.length > countBefore, 'his own move makes a sound', { before: countBefore, after: afterMove });
  ok(afterMove.includes('move'), 'it is the move click', afterMove);

  await sleep(2500);
  const afterBot = await page.evaluate(async () => (await import('/sfx.js')).played());
  ok(afterBot.length > afterMove.length, "Eslam's reply makes its own sound", afterBot);

  await page.click('#soundBtn');
  await sleep(200);
  const silenced = await page.evaluate(async () => ({
    muted: (await import('/sfx.js')).isMuted(),
    pressed: document.querySelector('#soundBtn')?.getAttribute('aria-pressed'),
  }));
  ok(silenced.muted === true && silenced.pressed === 'false', 'the speaker button mutes the table', silenced);
  await page.screenshot({ path: path.join(SHOTS, 'room-speaker.png') });

  ok(errors.length === 0, 'no errors on the page', errors.slice(0, 3));
}

main()
  .catch((e) => {
    fails.push('threw: ' + e.message);
    console.error(e);
  })
  .finally(async () => {
    if (browser) await browser.close().catch(() => {});
    srv.kill('SIGTERM');
    console.log(`\n${pass} passed, ${fails.length} failed`);
    if (fails.length) {
      for (const f of fails) console.log(' - ' + f);
      process.exit(1);
    }
  });
