// The teacher on screen: he is in the room, he has a face, and he talks.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const PORT = Number(process.env.TEST_PORT || 8104);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-teacher-ui');
const SHOTS = process.env.SHOTS || os.tmpdir();
fs.rmSync(DATA_DIR, { recursive: true, force: true });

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
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
});
const page = await (await browser.createBrowserContext()).newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto(BASE, { waitUntil: 'domcontentloaded' });

await page.evaluate(() => document.querySelector('#langBtn').click());
await sleep(400);
const btn = await page.evaluate(() => {
  const b = document.querySelector('#teacherBtn');
  return b ? b.textContent.trim() : null;
});
ok(btn === 'العب مع المهندس', 'the home card offers a game with the teacher, in Arabic', btn);

await page.type('#nameInput', 'Talia');
await page.type('#passInput', 'talia-pass-1');
await page.evaluate(() => document.querySelector('#teacherBtn').click());
await page.waitForSelector('#room.active', { timeout: 20000 });
await page.waitForFunction(() => {
  const s = document.querySelector('#teacherStrip');
  return s && !s.hidden && document.querySelector('#teacherLine').textContent.trim().length > 20;
}, { timeout: 20000 });

const greeted = await page.evaluate(() => ({
  strip: !document.querySelector('#teacherStrip').hidden,
  line: document.querySelector('#teacherLine').textContent.trim(),
  name: document.querySelector('.teacher-name').textContent.trim(),
  face: (() => {
    const img = document.querySelector('#teacherFace');
    return { src: img.getAttribute('src'), loaded: img.complete && img.naturalWidth > 0, w: img.naturalWidth };
  })(),
  seat: document.querySelector('#topPlayer .pname').textContent.trim(),
  seatFace: (() => {
    const f = document.querySelector('#topPlayer .pface');
    return f ? { src: f.getAttribute('src'), loaded: f.complete && f.naturalWidth > 0 } : null;
  })(),
  dotHidden: getComputedStyle(document.querySelector('#topPlayer .dot')).display,
  chat: document.querySelector('#chatLog').innerText.replace(/\s+/g, ' ').trim(),
  overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
}));
ok(greeted.strip && /[\u0600-\u06FF]/.test(greeted.line), 'he greets the player in Egyptian Arabic as soon as the game opens', greeted.line);
ok(greeted.name === 'المهندس', 'and introduces himself by name', greeted.name);
ok(greeted.face.loaded && greeted.face.src === '/teacher-avatar.png', 'his own picture is drawn beside him', greeted.face);
ok(greeted.seatFace && greeted.seatFace.loaded && greeted.seatFace.src === '/teacher-avatar.png', 'and on his seat at the board', greeted.seatFace);
ok(greeted.dotHidden === 'none', 'where the plain online dot used to be', greeted.dotHidden);
ok(greeted.seat === 'المهندس', 'his seat on the board carries the same name', greeted.seat);
ok(/[\u0600-\u06FF]/.test(greeted.chat), 'the greeting is in the table talk too', greeted.chat.slice(0, 80));
ok(greeted.overflow, 'the room still fits a 390px phone');

// play a move and read what he says about it
await page.click('[data-sq="e2"]');
await page.click('[data-sq="e4"]');
await page.waitForFunction(() => {
  const msgs = [...document.querySelectorAll('#chatLog .msg.teacher')];
  return msgs.length >= 2;
}, { timeout: 25000 }).catch(() => {});
await sleep(400);
const after = await page.evaluate(() => {
  const msgs = [...document.querySelectorAll('#chatLog .msg.teacher')].map((m) => {
    const clone = m.cloneNode(true);
    const who = clone.querySelector('.who');
    if (who) who.remove();
    return clone.textContent.replace(/\s+/g, ' ').trim();
  });
  return {
    count: msgs.length,
    last: msgs[msgs.length - 1] || '',
    strip: document.querySelector('#teacherLine').textContent.trim(),
    hasMini: !!document.querySelector('#chatLog .msg.teacher .teacher-mini'),
  };
});
ok(after.count >= 2, 'he comments on the move the player made', after.count);
ok(/[\u0600-\u06FF]/.test(after.last), 'in Arabic', after.last);
ok(!/null|undefined/.test(after.last), 'and never a missing value', after.last);
ok(after.last === after.strip, 'and the same words sit over the board', { strip: after.strip, last: after.last });
ok(after.hasMini, 'with his face in the chat bubble');
await page.screenshot({ path: `${SHOTS}/50-teacher-ar.png` });

// the same game in English
await page.evaluate(() => document.querySelector('#langBtn').click());
await sleep(600);
const english = await page.evaluate(() => ({
  line: document.querySelector('#teacherLine').textContent.trim(),
  name: document.querySelector('.teacher-name').textContent.trim(),
  arabic: /[\u0600-\u06FF]/.test(document.querySelector('#teacherLine').textContent),
}));
ok(!english.arabic && english.name === 'the Engineer', 'switching to English switches him too', english);
await page.screenshot({ path: `${SHOTS}/51-teacher-en.png` });

await browser.close();
srv.kill();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
