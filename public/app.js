import { Chess } from '/vendor/chess.js';
import { LINES, pickLine, pickQueenLine, pickGogoHello } from '/lines.js';
import { gogoLine } from '/gogo-lines.js';
import { t, errText, applyLang, setLang, readLang, getLang, minutes, minutesEach } from '/i18n.js';
import { explainMove } from '/teach.js';
import { pieceImg, pieceSrc, pieceElement } from '/pieces.js';
import { openReplay } from '/replay.js';
import { mountPath, repaintLesson, isLessonOpen } from '/duo.js';
import { sfx } from '/sfx.js';
import { mountAnalysis, repaintAnalysis } from '/analysis.js';
import { mountDominoTab, dominoApply, repaintDomino, wireDomino, enterDominoScreen } from '/domino.js';

const $ = (sel) => document.querySelector(sel);
const FILES = 'abcdefgh';
const TIMES = [1, 3, 5, 10, 15, 30, 0];
const INCS = [0, 2, 5];
// Two looks for the whole site: a white room and the dark room. The lessons
// wear the same one, so nothing on any screen is a third colour.
const THEMES = ['white', 'dark'];
const THEME_LABEL = { white: 'white', dark: 'dark' };
const THEME_CHROME = { white: '#ffffff', dark: '#0a1712' };
// Old lesson-colour names still arrive in a stored choice or a link.
const PALETTE_ALIAS = { day: 'white', marble: 'white', royal: 'white', emerald: 'white', walnut: 'dark', club: 'dark', white: 'white', dark: 'dark' };

const S = {
  me: null,
  name: localStorage.getItem('cb.name') || '',
  code: null,
  room: null,
  rev: 0,
  selected: null,
  targets: [],
  hint: null,
  hintFor: null,
  coach: localStorage.getItem('cb.coach') === '1',
  queueTimer: null,
  color: localStorage.getItem('cb.color') || 'w',
  theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'white',
  time: (() => {
    const raw = localStorage.getItem('cb.time');
    const stored = raw === null || raw === '' ? NaN : Number(raw);
    return TIMES.includes(stored) ? stored : 10;
  })(),
  inc: (() => {
    const raw = localStorage.getItem('cb.inc');
    const stored = raw === null || raw === '' ? NaN : Number(raw);
    return INCS.includes(stored) ? stored : 0;
  })(),
  eslamLevel: (() => {
    const raw = localStorage.getItem('cb.eslamLevel');
    return raw === 'easy' || raw === 'medium' || raw === 'strong' ? raw : 'medium';
  })(),
  ws: null,
  wsOk: false,
  polling: false,
  promoResolve: null,
  resignArmed: 0,
  toastTimer: null,
  keepAlive: null,
  cheerKey: null,
  cheer: null,
  // the last line of hers that has already been put over the board
  vipSeen: null,
  vipTimer: null,
  vipPartyTimer: null,
  moveSeen: null,
  queenTimer: null,
  hintCooldownUntil: 0,
  // one of Eslam's comments, being looked at on the board
  review: null,
  // clocks
  skew: 0,
  clockTimer: null,
  // board
  gridFlip: null,
  coordsFlip: null,
  // friends and challenges
  social: null,
  socialTimer: null,
  people: [],
  enteredFrom: null,
};

/* -------------------------------------------------------------------- api */

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(errText(data.error || res.statusText || 'request failed'));
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function toast(text, ms = 2200) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(S.toastTimer);
  S.toastTimer = setTimeout(() => {
    el.hidden = true;
  }, ms);
}

// Everything the app itself drew, redrawn after a language switch.
function repaint() {
  applyLang();
  paintTime();
  paintEslamLevel();
  paintTheme();
  wireSound();
  paintSound();
  renderLearn();
  repaintAnalysis();
  repaintDomino();
  if (isLessonOpen()) repaintLesson();
  if (S.room) render();
}

/* ------------------------------------------------------------------ learn */

// The teaching system lives in duo.js: a path of lessons, and a lesson you
// play through. This only gives it the box on the اتعلم tab.
function renderLearn() {
  const body = $('#duoPath');
  if (!body) return;
  mountPath(body);
}

function showScreen(which) {
  if (which === 'home') checkResume();
  $('#home').classList.toggle('active', which === 'home');
  $('#room').classList.toggle('active', which === 'room');
  const domino = $('#domino');
  if (domino) domino.classList.toggle('active', which === 'domino');
  if (which === 'domino') enterDominoScreen();
  if (typeof renderChallengeBar === 'function') renderChallengeBar();
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

wireDomino({
  apply: (state) => {
    if (state && state.game === 'domino') {
      S.code = state.code;
      // the code goes in the address bar, so a reload lands back at the table
      if (location.hash !== '#' + state.code) history.replaceState(null, '', '#' + state.code);
      showScreen('domino');
      applyState(state);
      connectSocket();
      startPolling();
    }
  },
  toast: (text) => toast(text),
  leave: () => {
    S.code = null;
    S.room = null;
    showScreen('home');
  },
});

/* ------------------------------------------------------------------- boot */

async function boot() {
  setLang(readLang());
  const langBtn = $('#langBtn');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      setLang(getLang() === 'ar' ? 'en' : 'ar');
      repaint();
    });
  }
  const urlKey = new URLSearchParams(location.search).get('key');
  if (urlKey) {
    localStorage.setItem('cb.pendingKey', urlKey);
    const clean = new URL(location.href);
    clean.searchParams.delete('key');
    history.replaceState(null, '', clean.pathname + clean.search + clean.hash);
  }
  paintPalette();
  wireSound();
  paintSound();
  paintBrand();
  wireRedesign();
  $('#nameInput').value = S.name;
  $('#nameInput').addEventListener('input', () => {
    S.name = $('#nameInput').value;
  });

  $('#createBtn').addEventListener('click', () => guard(() => createRoom()));
  const randomBtn = $('#randomBtn');
  if (randomBtn) randomBtn.addEventListener('click', () => guard(() => findRandom()));
  const botSeg = $('#botSeg');
  if (botSeg) {
    botSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bot]');
      if (!btn) return;
      guard(() => playBot(btn.dataset.bot));
    });
  }
  for (const b of document.querySelectorAll('#homeTabs .tab')) {
    b.addEventListener('click', () => openTab(b.dataset.tab));
  }
  const retry = $('#wakingRetry');
  if (retry) retry.addEventListener('click', () => location.reload());
  const resumeBtn = $('#resumeBtn');
  if (resumeBtn) resumeBtn.addEventListener('click', resumeGame);
  const teacherBtn = $('#teacherBtn');
  if (teacherBtn) teacherBtn.addEventListener('click', () => playTeacher().catch((err) => toast(err.message)));
  const eslamSeg = $('#eslamSeg');
  if (eslamSeg) {
    eslamSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-eslam]');
      if (!btn) return;
      S.eslamLevel = btn.dataset.eslam;
      localStorage.setItem('cb.eslamLevel', S.eslamLevel);
      paintEslamLevel();
    });
  }
  const eslamBtn = $('#eslamBtn');
  if (eslamBtn) eslamBtn.addEventListener('click', () => guard(() => playEslam()));
  const coachToggle = $('#coachToggle');
  if (coachToggle) {
    coachToggle.addEventListener('change', () => guard(() => setCoachMode(coachToggle.checked)));
  }
  $('#signOutBtn').addEventListener('click', () => signOut());
  $('#leaveBtn').addEventListener('click', () => leaveRoom());
  for (const id of ['#passInput', '#keyInput']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') guard(() => joinFromInput());
    });
  }

  const seg = $('#seatSeg');
  if (seg) {
    const paint = () => {
      for (const btn of seg.querySelectorAll('.seg-btn')) {
        btn.classList.toggle('active', btn.dataset.color === S.color);
      }
    };
    seg.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      S.color = btn.dataset.color;
      localStorage.setItem('cb.color', S.color);
      paint();
    });
    paint();
  }

  const timeSeg = $('#timeSeg');
  timeSeg.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    const next = Number(btn.dataset.time);
    if (!TIMES.includes(next)) return;
    S.time = next;
    localStorage.setItem('cb.time', String(S.time));
    paintTime();
  });
  const incSeg = $('#incSeg');
  if (incSeg) {
    incSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const next = Number(btn.dataset.inc);
      if (!INCS.includes(next)) return;
      S.inc = next;
      localStorage.setItem('cb.inc', String(S.inc));
      paintTime();
    });
  }
  paintTime();
  paintEslamLevel();
  paintTheme();
  for (const box of ['#themeSeg', '#themeDots']) {
    const el = $(box);
    if (!el) continue;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-theme]');
      if (!btn) return;
      applyTheme(btn.dataset.theme, true);
    });
  }

  $('#addFriendBtn').addEventListener('click', () => {
    const row = $('#addFriendRow');
    row.hidden = !row.hidden;
    if (!row.hidden) $('#friendInput').focus();
  });
  $('#findBtn').addEventListener('click', () => guard(() => findPeople()));
  $('#friendInput').addEventListener('input', () => {
    clearTimeout(S.findTimer);
    S.findTimer = setTimeout(() => findPeople(), 220);
  });
  $('#friendInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      guard(() => findPeople());
    }
  });

  const socialBoxEl = $('#socialBox');
  socialBoxEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const d = btn.dataset;
    if (d.add) guard(() => socialAction('/api/friends/request', { name: d.add }));
    else if (d.accept) guard(() => socialAction('/api/friends/accept', { name: d.accept }));
    else if (d.decline) guard(() => socialAction('/api/friends/decline', { name: d.decline }));
    else if (d.cancelRequest) guard(() => socialAction('/api/friends/decline', { name: d.cancelRequest }));
    else if (d.unfriend) guard(() => socialAction('/api/friends/remove', { name: d.unfriend }));
    else if (d.challenge) guard(() => sendChallenge(d.challenge));
    else if (d.cancelChallenge) guard(() => socialAction('/api/challenges/decline', { id: d.cancelChallenge }));
  });

  $('#chAccept').addEventListener('click', () => guard(() => acceptChallenge($('#chAccept').dataset.id)));
  $('#chDecline').addEventListener('click', () => guard(() => socialAction('/api/challenges/decline', { id: $('#chDecline').dataset.id })));

  $('#joinBtn').addEventListener('click', () => guard(() => joinFromInput()));
  $('#codeInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') guard(() => joinFromInput());
  });
  $('#nameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') guard(() => createRoom());
  });

  $('#board').addEventListener('click', (e) => {
    const sq = e.target.closest('[data-sq]');
    if (sq) onSquareClick(sq.dataset.sq);
  });

  $('#copyBtn').addEventListener('click', copyLink);
  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    sendChat();
  });
  const quickRow = $('#quickRow');
  if (quickRow) {
    quickRow.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quick]');
      if (btn) sayQuick(btn.dataset.quick);
    });
  }
  $('#resignBtn').addEventListener('click', resign);
  $('#drawBtn').addEventListener('click', () => gentle('draw'));
  $('#takebackBtn').addEventListener('click', () => gentle('takeback'));
  $('#rematchBtn').addEventListener('click', rematch);

  document.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'h' || e.key === 'H') toggleCoach();
  });

  const bottom = $('#bottomPlayer');
  let pressTimer = null;
  const startPress = () => {
    clearTimeout(pressTimer);
    pressTimer = setTimeout(toggleCoach, 650);
  };
  const cancelPress = () => clearTimeout(pressTimer);
  bottom.addEventListener('pointerdown', startPress);
  bottom.addEventListener('pointerup', cancelPress);
  bottom.addEventListener('pointerleave', cancelPress);
  bottom.addEventListener('pointercancel', cancelPress);

  const woke = await wakeUp();
  if (!woke) await loadMe();
  paintAuth();
  if (S.me) checkResume();
  if (S.me) {
    loadSocial();
    startSocialPolling();
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && S.me) loadSocial();
  });
  if (!S.me && localStorage.getItem('cb.pendingKey')) {
    $('#homeHint').classList.add('ok');
    $('#homeHint').textContent = t('home.signInForCoach');
  }

  const deepLink = (location.hash.replace('#', '') || new URLSearchParams(location.search).get('room') || '').toUpperCase();
  if (deepLink) {
    $('#codeInput').value = deepLink;
    if (S.me) {
      try {
        const st = await api('POST', `/api/rooms/${deepLink}/join`, {});
        enterRoom(deepLink, st);
        return;
      } catch (err) {
        if (err.status === 404) $('#homeHint').textContent = t('home.notLive');
      }
    } else {
      $('#homeHint').classList.add('ok');
      $('#homeHint').textContent = t('home.needName', { code: deepLink });
    }
  }
  showScreen('home');
}

function paintTime() {
  const seg = $('#timeSeg');
  if (!seg) return;
  for (const btn of seg.querySelectorAll('.seg-btn')) {
    btn.classList.toggle('active', Number(btn.dataset.time) === S.time);
  }
  for (const btn of document.querySelectorAll('#incSeg .seg-btn')) {
    btn.classList.toggle('active', Number(btn.dataset.inc) === S.inc);
  }
  const note = $('#timeNote');
  if (note) {
    if (S.time === 0) note.textContent = t('time.noneNote');
    else note.textContent = minutesEach(S.time) + (S.inc ? ` · ${t('time.incShort', { n: S.inc })}` : '');
    for (const btn of document.querySelectorAll('#timeSeg .seg-btn[data-time]')) {
      const n = Number(btn.dataset.time);
      btn.textContent = n === 0 ? t('time.none') : minutes(n);
    }
  }
}

function paintEslamLevel() {
  for (const btn of document.querySelectorAll('#eslamSeg .seg-btn[data-eslam]')) {
    btn.classList.toggle('active', btn.dataset.eslam === S.eslamLevel);
  }
}

// One switch for the whole site. The lessons read the same choice, so the
// white room and the dark room are the only two looks anywhere.
function applyTheme(next, announce) {
  const theme = THEMES.includes(next) ? next : 'white';
  S.theme = theme;
  document.documentElement.dataset.theme = theme;
  if (theme === 'white') document.documentElement.dataset.duoPalette = 'day';
  else delete document.documentElement.dataset.duoPalette;
  try {
    localStorage.setItem('cb.appearance', theme);
    localStorage.removeItem('cb.duoPalette');
    localStorage.setItem('cb.theme', theme);
  } catch {
    /* private mode: the look just does not survive a reload */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_CHROME[theme]);
  paintTheme();
  paintPalette();
  if (announce) toast(t(`theme.${theme}`));
}

// The lesson room's colours. Daylight is what he picked, so it is what he gets
// unless he says otherwise; 'dark' is the room as it first shipped.
// The lesson room wears the site's look: white gets the daylight lesson room,
// dark gets the dark one. A ?palette= link from before still lands on one of
// the two instead of breaking.
function paintPalette() {
  const fromUrl = new URLSearchParams(location.search).get('palette');
  if (fromUrl !== null) {
    const mapped = PALETTE_ALIAS[fromUrl] || 'white';
    const clean = new URL(location.href);
    clean.searchParams.delete('palette');
    history.replaceState(null, '', clean.pathname + clean.search + clean.hash);
    applyTheme(mapped, false);
    return;
  }
  if (S.theme === 'white') document.documentElement.dataset.duoPalette = 'day';
  else delete document.documentElement.dataset.duoPalette;
}

// The sounds are made in the browser (see /sfx.js), so there is nothing to
// load and nothing to license. Two places switch them: the room's speaker
// button, and the sounds row in the look tab. Both write the same choice, and
// the choice survives the visit.
function wireSound() {
  if (wireSound.done) return;
  wireSound.done = true;
  const seg = $('#soundSeg');
  if (seg) {
    seg.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sound]');
      if (!btn) return;
      const off = btn.dataset.sound === 'off';
      sfx.setMuted(off);
      if (!off) {
        sfx.unlock();
        sfx.play('move');
      }
      paintSound();
    });
  }
  const top = $('#soundBtn');
  if (top) {
    top.addEventListener('click', () => {
      const off = !sfx.isMuted();
      sfx.setMuted(off);
      if (!off) {
        sfx.unlock();
        sfx.play('move');
      }
      paintSound();
    });
  }
}

function paintSound() {
  const off = sfx.isMuted();
  for (const b of document.querySelectorAll('#soundSeg .seg-btn')) {
    b.classList.toggle('active', (b.dataset.sound === 'off') === off);
  }
  const top = $('#soundBtn');
  if (top) {
    top.classList.toggle('off', off);
    top.setAttribute('aria-pressed', String(!off));
    top.title = off ? t('sound.offTitle') : t('sound.onTitle');
    top.textContent = off ? '\u{1F507}' : '\u{1F50A}';
  }
}

function paintTheme() {
  for (const btn of document.querySelectorAll('#themeSeg .theme-btn')) {
    btn.classList.toggle('active', btn.dataset.theme === S.theme);
    btn.setAttribute('aria-pressed', String(btn.dataset.theme === S.theme));
  }
  for (const dot of document.querySelectorAll('#themeDots .theme-dot')) {
    dot.classList.toggle('active', dot.dataset.theme === S.theme);
    dot.setAttribute('aria-pressed', String(dot.dataset.theme === S.theme));
  }
}

// The mark on the home screen is a knight from the same set, so the set is
// visible before a game starts.
function paintBrand() {
  const mark = $('#brandMark');
  if (mark) mark.innerHTML = pieceImg('n', 'w');
}

async function guard(fn) {
  try {
    await fn();
  } catch (err) {
    if (err.status === 401 && S.me) {
      // a session that expired, not a rejected sign-in
      S.me = null;
      paintAuth();
      $('#homeHint').textContent = t('home.signInAgain');
    } else if (err.status === 404) {
      $('#homeHint').textContent = t('home.noRoom');
    } else {
      $('#homeHint').textContent = err.message;
    }
    toast(err.message);
  }
}

const TABS = ['play', 'eslam', 'learn', 'analysis', 'domino', 'archive', 'friends', 'look'];

/** One section at a time, so nothing crowds anything else. */
function openTab(name) {
  const tab = TABS.includes(name) ? name : 'play';
  S.tab = tab;
  for (const b of document.querySelectorAll('#homeTabs .tab')) {
    b.classList.toggle('active', b.dataset.tab === tab);
    b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false');
  }
  for (const panel of document.querySelectorAll('.tab-panel')) {
    panel.hidden = panel.dataset.panel !== tab;
  }
  if (tab === 'archive') renderArchive();
  if (tab === 'learn') renderLearn();
  if (tab === 'analysis') mountAnalysis();
  if (tab === 'domino') mountDominoTab();
  window.scrollTo(0, 0);
}

/** Every finished game this account played, newest first. */
async function renderArchive() {
  const body = $('#archiveBody');
  if (!body) return;
  if (!S.me) {
    body.textContent = t('arc.signIn');
    return;
  }
  let games = [];
  try {
    const data = await api('GET', '/api/games');
    games = data.games || [];
  } catch {
    body.textContent = t('arc.failed');
    return;
  }
  if (!games.length) {
    body.textContent = t('arc.empty');
    return;
  }
  const frag = document.createDocumentFragment();
  for (const g of games) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'arc-row';
    const foe = g.foeKey ? t(g.foeKey) : g.foeBot ? t(`bot.${g.foeBot}`) : g.foeName || '—';
    const won = g.result && g.result.winner === g.you;
    const drew = !g.result || !g.result.winner;
    const badge = document.createElement('span');
    badge.className = `arc-badge ${drew ? 'draw' : won ? 'win' : 'loss'}`;
    badge.textContent = drew ? t('arc.draw') : won ? t('arc.youWon') : t('arc.youLost');
    const main = document.createElement('span');
    main.className = 'arc-main';
    main.textContent = t('arc.vs', { name: foe });
    const meta = document.createElement('span');
    meta.className = 'arc-meta';
    const when = new Date(g.ts).toLocaleDateString(getLang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
    const notesBit = g.teacher ? ' · ' + t('arc.hasNotes') : '';
    meta.textContent = `${when} · ${t('arc.moves', { n: g.moves })}${notesBit}`;
    row.append(badge, main, meta);
    row.addEventListener('click', async () => {
      try {
        const data = await api('GET', `/api/games/${encodeURIComponent(g.id)}`);
        openReplay(data.game);
      } catch (err) {
        toast(err.message);
      }
    });
    frag.appendChild(row);
  }
  body.replaceChildren(frag);
}

/** Wins, losses, draws and the rating, under the play card. */
function paintRecord() {
  const el = $('#recordLine');
  if (!el) return;
  const rec = S.social && S.social.record;
  if (!S.me || !rec) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.replaceChildren();
  const rating = document.createElement('span');
  rating.className = 'record-rating';
  rating.textContent = t('record.rating', { n: rec.rating });
  const line = document.createElement('span');
  line.textContent = t('record.line', { w: rec.wins, l: rec.losses, d: rec.draws });
  el.appendChild(rating);
  el.appendChild(line);
}

// Her welcome: her name, a few hearts and one line from Eslam. It is drawn
// from the account the server reported, never from anything the browser keeps.
function renderVipWelcome() {
  const card = $('#vipWelcome');
  if (!card) return;
  const on = !!(S.me && S.me.vip);
  card.hidden = !on;
  document.body.dataset.vip = on ? '1' : '';
  if (!on) return;
  const name = $('#vipName');
  if (name) name.textContent = S.me.name;
  const line = $('#vipLine');
  if (!line) return;
  // One line per language per day, so it does not flicker on every repaint.
  const day = new Date().toISOString().slice(0, 10);
  const key = `${getLang()}:${day}`;
  if (S.vipKey !== key) {
    S.vipKey = key;
    S.vipSeed = Math.floor(Date.now() / 86400000);
  }
  line.textContent = pickGogoHello(getLang(), S.vipSeed || 0);
}

function paintAuth() {
  const signed = !!S.me;
  $('#whoBox').hidden = !signed;
  renderVipWelcome();
  const friendsHint = $('#friendsHint');
  if (friendsHint) friendsHint.hidden = signed;
  $('#authBox').hidden = signed;
  $('#socialBox').hidden = !signed;
  if (signed) {
    $('#whoName').textContent = S.me.name;
  } else if (!$('#nameInput').value) {
    $('#nameInput').value = S.name;
  }
  const coachSwitch = $('#coachSwitch');
  if (coachSwitch) {
    const mine = signed && !S.me.isOwner;
    coachSwitch.hidden = !mine;
    const toggle = $('#coachToggle');
    if (toggle) toggle.checked = !!(S.me && S.me.coachMode === 'study');
  }
  paintSocial();
  if (!signed) {
    S.social = null;
    S.people = [];
    clearInterval(S.socialTimer);
    S.socialTimer = null;
  }
}

// The free host sleeps when nobody plays. When the first call cannot reach it,
// say so plainly and keep trying, instead of a blank screen.
function showWaking(on) {
  const box = $('#waking');
  if (!box) return;
  box.hidden = !on;
  const text = $('#wakingText');
  if (text) text.textContent = t('wake.text');
}

async function wakeUp(tries = 8) {
  try {
    S.me = await api('GET', '/api/me');
    S.name = S.me.name;
    localStorage.setItem('cb.name', S.me.name);
    return true;
  } catch (err) {
    if (err.status) return false;
  }
  showWaking(true);
  for (let i = 1; i < tries; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    try {
      S.me = await api('GET', '/api/me');
      S.name = S.me.name;
      localStorage.setItem('cb.name', S.me.name);
      showWaking(false);
      return true;
    } catch (err) {
      if (err.status) {
        showWaking(false);
        return true;
      }
    }
  }
  return false;
}

async function loadMe() {
  try {
    S.me = await api('GET', '/api/me');
    S.name = S.me.name;
    localStorage.setItem('cb.name', S.me.name);
  } catch {
    S.me = null;
  }
  return S.me;
}

async function signIn() {
  const username = ($('#nameInput').value || '').trim().slice(0, 24);
  const password = $('#passInput').value || '';
  const typedKey = ($('#keyInput').value || '').trim();
  const pendingKey = localStorage.getItem('cb.pendingKey') || '';
  if (!username) throw new Error('put a name in first');
  if (password.length < 4) throw new Error('a password needs at least 4 characters');

  const body = { username, password };
  const key = typedKey || pendingKey;
  if (key) body.ownerKey = key;

  try {
    const me = await api('POST', '/api/session', body);
    S.me = me;
    S.name = me.name;
    localStorage.setItem('cb.name', me.name);
    localStorage.removeItem('cb.pendingKey');
    $('#passInput').value = '';
    $('#keyInput').value = '';
    if (me.coach) {
      S.coach = true;
      localStorage.setItem('cb.coach', '1');
    }
    paintAuth();
    loadSocial();
    startSocialPolling();
    return me;
  } catch (err) {
    if (err.data && err.data.needsKey) {
      $('#keyBox').hidden = false;
      $('#homeHint').classList.remove('ok');
      $('#homeHint').textContent = t('home.ownerName');
    }
    throw err;
  }
}

async function ensureSignedIn() {
  if (S.me) return S.me;
  return signIn();
}

function leaveRoom() {
  if (S.ws) {
    try {
      S.ws.send(JSON.stringify({ type: 'bye' }));
      S.ws.close();
    } catch {
      /* already closed */
    }
  }
  S.ws = null;
  S.wsOk = false;
  clearInterval(S.keepAlive);
  if (S.queueTimer) {
    clearInterval(S.queueTimer);
    S.queueTimer = null;
  }
  api('POST', '/api/queue/leave', {}).catch(() => {});
  S.code = null;
  S.room = null;
  S.rev = 0;
  S.selected = null;
  S.targets = [];
  S.hint = null;
  S.hintFor = null;
  S.moveCount = null;
  S.gridFlip = null;
  S.lowTurn = null;
  S.lowWarned = false;
  S.lowSec = null;
  $('#pieces').replaceChildren();
  $('#board').replaceChildren();
  history.replaceState(null, '', location.pathname);
  showScreen('home');
  paintAuth();
  if (S.me) loadSocial();
}

async function signOut() {
  try {
    await api('POST', '/api/logout', {});
  } catch {
    /* already gone */
  }
  S.me = null;
  S.room = null;
  S.code = null;
  S.hint = null;
  S.selected = null;
  S.targets = [];
  S.social = null;
  S.people = [];
  clearInterval(S.socialTimer);
  S.socialTimer = null;
  localStorage.removeItem('cb.name');
  paintAuth();
  showScreen('home');
  history.replaceState(null, '', location.pathname);
  toast(t('toast.signedOut'));
}

async function createRoom() {
  await ensureSignedIn();
  const data = await api('POST', '/api/rooms', { color: S.color, time: S.time, inc: S.inc });
  const st = await api('GET', `/api/rooms/${data.code}`);
  enterRoom(data.code, st);
  toast(t('toast.roomCreated', { code: data.code }));
}

async function findRandom() {
  await ensureSignedIn();
  const data = await api('POST', '/api/queue', {});
  if (data.matched) return openMatched(data.matched);
  const hint = $('#queueHint');
  if (hint) hint.textContent = t('toast.looking');
  clearInterval(S.queueTimer);
  S.queueTimer = setInterval(async () => {
    try {
      const st = await api('GET', '/api/queue');
      if (st.matched) {
        clearInterval(S.queueTimer);
        S.queueTimer = null;
        await openMatched(st.matched);
      }
    } catch {
      /* the next tick tries again */
    }
  }, 2000);
}

async function openMatched(code) {
  const hint = $('#queueHint');
  if (hint) hint.textContent = '';
  const st = await api('POST', `/api/rooms/${code}/join`, {});
  enterRoom(code, st);
}

/** The game this account last sat down in, if it is still alive. */
async function checkResume() {
  const card = $('#resumeCard');
  if (!card) return;
  if (!S.me) {
    card.hidden = true;
    return;
  }
  try {
    const info = await api('GET', '/api/resume');
    if (!info || !info.code) {
      card.hidden = true;
      S.resume = null;
      return;
    }
    S.resume = info;
    const foe = info.opponentKey ? t(info.opponentKey) : info.opponent || '—';
    $('#resumeLine').textContent = info.status === 'waiting'
      ? t('resume.waiting', { name: foe, code: info.code })
      : t('resume.line', { name: foe, n: info.moves });
    card.hidden = false;
  } catch {
    card.hidden = true;
  }
}

async function resumeGame() {
  if (!S.resume || !S.resume.code) return;
  try {
    const st = await api('GET', `/api/rooms/${S.resume.code}`);
    enterRoom(S.resume.code, st);
  } catch (err) {
    toast(err.message);
    checkResume();
  }
}

async function playTeacher() {
  await ensureSignedIn();
  const data = await api('POST', '/api/teacher', { color: S.color === 'b' ? 'b' : 'w', time: S.time, inc: S.inc });
  const st = await api('GET', `/api/rooms/${data.code}`);
  enterRoom(data.code, st);
}

async function playBot(level) {
  await ensureSignedIn();
  const data = await api('POST', '/api/bot', { level, color: S.color, time: S.time, inc: S.inc });
  const st = await api('GET', `/api/rooms/${data.code}`);
  enterRoom(data.code, st);
  toast(t('toast.bot', { level: t(`bot.${level}`) }));
}

// Eslam as the opponent: the level picked above the button, no clock, and he
// talks through the whole game from the strip over the board.
async function playEslam() {
  await ensureSignedIn();
  const level = S.eslamLevel;
  const data = await api('POST', '/api/bot', { eslam: true, level, color: S.color });
  const st = await api('GET', `/api/rooms/${data.code}`);
  enterRoom(data.code, st);
  toast(t('toast.eslam', { level: t(`bot.${level}`) }));
}

async function setCoachMode(on) {
  const data = await api('POST', '/api/coach', { on: !!on });
  S.me = { ...(S.me || {}), coach: !!data.coach, coachMode: data.coachMode || false };
  if (data.coach) localStorage.setItem('cb.coach', '1');
  else localStorage.removeItem('cb.coach');
  S.coach = !!data.coach;
  toast(data.coach ? t('toast.studyOn') : t('toast.coachOff'));
  paintAuth();
}

async function joinFromInput() {
  const code = ($('#codeInput').value || '').trim().toUpperCase();
  if (code.length < 4) {
    $('#homeHint').textContent = t('home.codeLength');
    return;
  }
  await ensureSignedIn();
  const st = await api('POST', `/api/rooms/${code}/join`, {});
  enterRoom(code, st);
}

function enterRoom(code, state) {
  S.code = code;
  S.moveCount = null;
  S.gridFlip = null;
  history.replaceState(null, '', `#${code}`);
  $('#codeLabel').textContent = code;
  if (state && state.game === 'domino') {
    // A domino room has no board, no clocks and no moves: it draws itself.
    showScreen('domino');
    dominoApply(state);
    connectSocket();
    startPolling();
    clearInterval(S.clockTimer);
    return;
  }
  showScreen('room');
  applyState(state);
  connectSocket();
  startPolling();
  clearInterval(S.clockTimer);
  S.clockTimer = setInterval(tickClocks, 150);
}

/* ---------------------------------------------------------------- friends */

const socialBox = () => $('#socialBox');

function paintSocial() {
  const signed = !!S.me;
  const box = socialBox();
  if (box) box.hidden = !signed;
  if (!signed) {
    $('#friendList').replaceChildren();
    $('#reqList').replaceChildren();
    $('#sentList').replaceChildren();
    $('#findResults').replaceChildren();
    renderChallengeBar();
    return;
  }
  const social = S.social;
  if (!social) return;

  const rows = [];
  for (const f of social.friends) {
    const row = document.createElement('div');
    row.className = 'friend-row';
    const name = document.createElement('span');
    name.className = 'fname';
    name.textContent = f.name;
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'btn tiny';
    play.dataset.challenge = f.name;
    play.textContent = t('friends.challenge');
    const drop = document.createElement('button');
    drop.type = 'button';
    drop.className = 'ghost fdrop';
    drop.dataset.unfriend = f.name;
    drop.title = t('friends.remove');
    drop.textContent = '×';
    row.append(name, play, drop);
    rows.push(row);
  }
  if (!social.friends.length) {
    const empty = document.createElement('p');
    empty.className = 'social-empty';
    empty.textContent = t('friends.empty');
    rows.push(empty);
  }
  $('#friendList').replaceChildren(...rows);

  const reqs = social.incoming.map((r) => {
    const row = document.createElement('div');
    row.className = 'req-row';
    const text = document.createElement('span');
    text.className = 'req-text';
    text.textContent = t('friends.wants', { name: r.name });
    const yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'btn tiny';
    yes.dataset.accept = r.name;
    yes.textContent = t('friends.accept');
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'ghost';
    no.dataset.decline = r.name;
    no.textContent = t('friends.no');
    row.append(text, yes, no);
    return row;
  });
  $('#reqList').replaceChildren(...reqs);

  const sent = [];
  for (const o of social.outgoing) {
    const row = document.createElement('div');
    row.className = 'sent-row';
    const text = document.createElement('span');
    text.className = 'sent-text';
    text.textContent = t('friends.waitingOn', { name: o.name });
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'ghost';
    no.dataset.cancelRequest = o.name;
    no.textContent = t('friends.cancel');
    row.append(text, no);
    sent.push(row);
  }
  for (const c of social.challenges.outgoing) {
    if (c.state !== 'open') continue;
    const row = document.createElement('div');
    row.className = 'sent-row';
    const text = document.createElement('span');
    text.className = 'sent-text';
    text.textContent = t('toast.challengeSent', { name: c.to, time: timeWords(c.time) });
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'ghost';
    no.dataset.cancelChallenge = c.id;
    no.textContent = t('friends.cancel');
    row.append(text, no);
    sent.push(row);
  }
  $('#sentList').replaceChildren(...sent);

  renderFindResults();
  renderChallengeBar();
}

function timeWords(minutes) {
  return minutes ? `${minutes} min` : 'no clock';
}

function renderFindResults() {
  const rows = S.people.map((p) => {
    const row = document.createElement('div');
    row.className = 'find-row';
    const name = document.createElement('span');
    name.className = 'fname';
    name.textContent = p.name;
    const act = document.createElement('button');
    act.type = 'button';
    act.className = p.friend ? 'ghost' : 'btn tiny';
    if (p.friend) {
      act.textContent = t('friends.friend');
      act.disabled = true;
    } else if (p.incoming) {
      act.textContent = t('friends.accept');
      act.dataset.accept = p.name;
    } else if (p.outgoing) {
      act.textContent = t('friends.asked');
      act.disabled = true;
    } else {
      act.textContent = t('friends.addBtn');
      act.dataset.add = p.name;
    }
    row.append(name, act);
    return row;
  });
  $('#findResults').replaceChildren(...rows);
}

// The bar shows up wherever he is, so a challenge is never missed.
function renderChallengeBar() {
  const bar = $('#challengeBar');
  if (!bar) return;
  const incoming = (S.social && S.social.challenges.incoming) || [];
  const onHome = $('#home').classList.contains('active');
  const next = S.me && onHome && incoming.length ? incoming[0] : null;
  bar.hidden = !next;
  if (!next) return;
  $('#chText').textContent = t('toast.challenged', { name: next.from, time: timeWords(next.time) });
  $('#chAccept').dataset.id = next.id;
  $('#chDecline').dataset.id = next.id;
}

async function loadSocial() {
  if (!S.me) return null;
  try {
    S.social = await api('GET', '/api/social');
    paintSocial();
    paintRecord();
    await followAcceptedChallenge();
  } catch (err) {
    if (err.status === 401) {
      S.me = null;
      S.social = null;
      paintAuth();
    }
  }
  return S.social;
}

// The other side accepted: the board is already made, so walk into it.
async function followAcceptedChallenge() {
  if (!S.social || S.code) return;
  const ready = S.social.challenges.outgoing.find((c) => c.state === 'accepted' && c.roomCode);
  if (!ready || S.enteredFrom === ready.id) return;
  S.enteredFrom = ready.id;
  try {
    const st = await api('GET', `/api/rooms/${ready.roomCode}`);
    enterRoom(ready.roomCode, st);
    toast(t('toast.saidYes', { name: ready.to }));
  } catch {
    S.enteredFrom = null;
  }
}

function startSocialPolling() {
  clearInterval(S.socialTimer);
  S.socialTimer = setInterval(() => {
    if (S.me && !document.hidden) loadSocial();
  }, 4000);
}

async function socialAction(path, body) {
  try {
    S.social = await api('POST', path, body);
    paintSocial();
    // a search result can now be stale ("add" for someone who just said yes)
    if (path.includes('/friends/')) {
      if (($('#friendInput').value || '').trim().length >= 2) findPeople();
      else {
        S.people = [];
        renderFindResults();
      }
    }
  } catch (err) {
    toast(err.message);
  }
}

async function sendChallenge(name) {
  const mine = (S.social && S.social.challenges.outgoing) || [];
  if (mine.some((c) => c.to === name && c.state === 'open')) {
    toast(t('toast.alreadyWaiting', { name }));
    return;
  }
  await socialAction('/api/challenges', { name, time: S.time, inc: S.inc, color: S.color });
  const still = (S.social && S.social.challenges.outgoing) || [];
  if (still.some((c) => c.to === name && c.state === 'open')) {
    toast(t('toast.challengeSent', { name, time: timeWords(S.time) }));
  }
}

async function findPeople() {
  const q = ($('#friendInput').value || '').trim();
  if (q.length < 2) {
    S.people = [];
    renderFindResults();
    return;
  }
  try {
    const data = await api('GET', `/api/people?q=${encodeURIComponent(q)}`);
    S.people = data.people;
  } catch {
    S.people = [];
  }
  renderFindResults();
}

async function acceptChallenge(id) {
  try {
    const data = await api('POST', '/api/challenges/accept', { id });
    S.social = data;
    const st = await api('GET', `/api/rooms/${data.code}`);
    enterRoom(data.code, st);
    toast(t('toast.boardReady'));
  } catch (err) {
    toast(err.message);
    loadSocial();
  }
}

/* ------------------------------------------------------------------ state */

function applyState(st) {
  if (!st || !st.you) return;
  if (st.game === 'domino') {
    if (S.room && st.rev < S.rev) return;
    S.room = st;
    S.rev = st.rev;
    S.code = st.code;
    dominoApply(st);
    return;
  }
  if (S.room && st.rev < S.rev) return;
  const prev = S.room;
  const sameRoom = !!(prev && prev.code === st.code);
  if (!sameRoom) S.moveSeen = null;
  const fenChanged = !prev || prev.fen !== st.fen;
  if (!S.room || S.room.code !== st.code) coachUsed.clear();
  S.room = st;
  S.rev = st.rev;
  // One sound per thing that actually happened: a move that landed, or the
  // game ending without a move (a resignation, a flag fall, a draw).
  if (sameRoom && prev) {
    const fresh = st.moves.length - prev.moves.length;
    if (fresh > 0) {
      sfx.play(sfx.soundForMove(st.moves[st.moves.length - 1]));
    } else if (prev.status === 'playing' && st.status !== 'playing' && st.status !== 'waiting') {
      sfx.play('gameover');
    }
  }
  if (typeof st.serverNow === 'number') S.skew = Date.now() - st.serverNow;
  if (fenChanged) {
    S.selected = null;
    S.targets = [];
    S.hint = null;
    S.hintFor = null;
    S.resignArmed = 0;
  }
  // a move that lands while someone is looking back brings them to the board
  if (S.review && (!sameRoom || st.moves.length !== S.review.movesLen)) S.review = null;
  render();
  noteQueen(st);
  tickClocks();
  // Not only when the position changes: the opponent joining flips waiting ->
  // playing with the same fen, and that is the owner's very first turn.
  maybeHint();
}

/* --------------------------------------------------------------- material */

// Points, and the pieces behind them. Every capture in the move list is worth
// the usual amount, so the number on a card and the little pieces under it are
// one fact: what that player has taken from the other side. The leader's number
// is the gold one. It comes straight from the move list, so it lands on the
// capture, reads the same for spectators, and clears on a rematch.
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const CAPTURE_ORDER = { q: 0, r: 1, b: 2, n: 3, p: 4 };

// Which card a colour sits in. Spectators keep white at the bottom.
function cardForColor(color) {
  const flip = S.room && S.room.you.color === 'b';
  const bottomColor = flip ? 'b' : 'w';
  return color === bottomColor ? $('#bottomPlayer') : $('#topPlayer');
}

function capturesFor(r, color) {
  const taken = [];
  for (const m of r.moves) {
    if (m.capture && m.color === color) taken.push(m.capture);
  }
  return taken.sort((a, b) => (CAPTURE_ORDER[a] ?? 9) - (CAPTURE_ORDER[b] ?? 9));
}

function pointsFor(taken) {
  return taken.reduce((sum, type) => sum + (VALUE[type] || 0), 0);
}

function renderMaterial(r) {
  const taken = { w: capturesFor(r, 'w'), b: capturesFor(r, 'b') };
  const points = { w: pointsFor(taken.w), b: pointsFor(taken.b) };
  for (const color of ['w', 'b']) {
    const other = color === 'w' ? 'b' : 'w';
    const card = cardForColor(color);
    if (!card) continue;
    const badge = card.querySelector('.padv');
    if (badge) {
      const own = points[color];
      badge.hidden = own <= 0;
      badge.textContent = own > 0 ? String(own) : '';
      badge.classList.toggle('ahead', own > points[other]);
      if (own > 0) badge.setAttribute('aria-label', `${own} points of material taken`);
      else badge.removeAttribute('aria-label');
    }
    const box = card.querySelector('.ptaken');
    if (!box) continue;
    if (!taken[color].length) {
      box.replaceChildren();
      box.hidden = true;
      continue;
    }
    box.replaceChildren(
      ...taken[color].map((type) => {
        const img = document.createElement('img');
        img.className = 'tk';
        img.src = pieceSrc(type, other);
        img.alt = '';
        img.draggable = false;
        return img;
      })
    );
    box.hidden = false;
    box.title = t('toast.takenFrom', { who: colorName(other) });
  }
}

/* ------------------------------------------------------------ the queen */

// When a queen comes off the board the whole table hears about it: a line
// cheering whoever took it and ribbing whoever lost it, over the board for a
// few seconds. Only for a move that arrives while you are watching, never on
// a reload or when you walk into a game already in progress.
function noteQueen(r) {
  const n = r.moves.length;
  const prev = S.moveSeen;
  S.moveSeen = n;
  if (prev === null || prev === undefined || n <= prev) return;
  for (let i = prev; i < n; i++) {
    const m = r.moves[i];
    if (!m || m.capture !== 'q') continue;
    const other = m.color === 'w' ? 'b' : 'w';
    const taker = playerName(r.players[m.color], colorName(m.color));
    const loser = playerName(r.players[other], colorName(other));
    // Both browsers pick the same line, so the table laughs at the same joke.
    const seed = [...`${r.code}:${i}`].reduce((a, c) => a + c.charCodeAt(0), 0);
    showQueen(pickQueenLine(taker, loser, seed, getLang()));
    break;
  }
}

function showQueen(text) {
  const el = $('#queenBanner');
  if (!el) return;
  el.textContent = text;
  el.setAttribute('dir', getLang() === 'ar' ? 'rtl' : 'ltr');
  el.hidden = false;
  el.classList.remove('pop');
  void el.offsetWidth; // restart the pop on a second queen in the same game
  el.classList.add('pop');
  clearTimeout(S.queenTimer);
  S.queenTimer = setTimeout(() => {
    el.hidden = true;
  }, 5200);
}

/* ----------------------------------------------------------------- clock */

function clockOn() {
  return !!(S.room && S.room.clock && S.room.clock.enabled);
}

function remaining(color) {
  const c = S.room && S.room.clock;
  if (!c || !c.enabled) return null;
  let left = Number(c[color] || 0);
  if (c.running && c.turn === color && c.at) left -= Math.max(0, Date.now() - S.skew - c.at);
  return Math.max(0, left);
}

function fmtClock(ms) {
  const left = Math.max(0, ms);
  if (left <= 0) return '0:00';
  const total = Math.ceil(left / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (left < 10000) {
    const tenths = Math.floor((left % 1000) / 100);
    return `${m}:${String(s).padStart(2, '0')}.${tenths}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function tickClocks() {
  const r = S.room;
  if (!r) return;
  const on = clockOn();
  for (const color of ['w', 'b']) {
    const card = cardForColor(color);
    const el = card && card.querySelector('.pclock');
    if (!el) continue;
    if (!on) {
      el.hidden = true;
      continue;
    }
    const left = remaining(color);
    el.hidden = false;
    el.textContent = fmtClock(left);
    el.classList.toggle('low', left > 0 && left <= 20000);
    el.classList.toggle('zero', left <= 0);
    el.classList.toggle('active', r.status === 'playing' && r.turn === color);
  }
  // The last ten seconds of his own clock tick out loud, once a second.
  const mine = r.you && r.you.color;
  if (on && r.status === 'playing' && mine) {
    const secs = Math.ceil(remaining(mine) / 1000);
    if (secs > 0 && secs <= 10) {
      if (secs !== S.lastTick) {
        S.lastTick = secs;
        sfx.play('lowtime');
      }
    } else {
      S.lastTick = null;
    }
  }
}

/* ----------------------------------------------------------------- socket */

function connectSocket() {
  if (!S.code || !S.me) return;
  if (S.ws && (S.ws.readyState === 0 || S.ws.readyState === 1)) return;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  let ws;
  try {
    ws = new WebSocket(`${proto}://${location.host}/ws`);
  } catch {
    startPolling();
    return;
  }
  S.ws = ws;
  ws.onopen = () => {
    S.wsOk = true;
    document.body.dataset.ws = 'open';
    ws.send(JSON.stringify({ type: 'hello', code: S.code }));
    // a quiet heartbeat so a free host that sleeps on idle sees traffic while
    // somebody is actually sitting at the board
    clearInterval(S.keepAlive);
    S.keepAlive = setInterval(() => {
      if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' }));
    }, 25000);
  };
  ws.onmessage = (ev) => {
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }
    if (msg.type === 'state') applyState(msg.state);
    if (msg.type === 'error' && msg.error === 'unknown session') {
      S.me = null;
      paintAuth();
    }
  };
  ws.onclose = () => {
    S.wsOk = false;
    S.ws = null;
    document.body.dataset.ws = 'closed';
    if (S.code) {
      startPolling();
      setTimeout(connectSocket, 1600);
    }
  };
  ws.onerror = () => {
    /* onclose handles recovery */
  };
}

async function startPolling() {
  if (S.polling) return;
  S.polling = true;
  while (S.code) {
    if (S.wsOk) {
      await sleep(1200);
      continue;
    }
    try {
      const st = await api('GET', `/api/rooms/${S.code}/state?rev=${S.rev}`);
      applyState(st);
    } catch (err) {
      if (err.status === 404) {
        toast(t('toast.roomGone'));
        S.code = null;
        showScreen('home');
        break;
      }
      if (err.status === 401) {
        S.me = null;
        S.code = null;
        paintAuth();
        showScreen('home');
        toast(t('toast.signInAgain'));
        break;
      }
      await sleep(2000);
    }
  }
  S.polling = false;
}

/* ---------------------------------------------------------------- render */

function render() {
  const r = S.room;
  if (!r) return;
  $('#codeLabel').textContent = r.code;
  renderStatus(r);
  renderTimeChip(r);
  renderPlayers(r);
  renderBoard();
  renderReviewBar();
  renderMoves(r);
  renderTeacher(r);
  renderChat(r);
  renderButtons(r);
  renderGentle(r);
  renderOverlay(r);
  renderVip(r);
}

/** A player's name the way the interface shows it. */
function playerName(p, fallback) {
  if (!p) return fallback;
  return p.nameKey ? t(p.nameKey) : p.name;
}

const DRAW_REASONS = {
  agreement: 'draw.agreement',
  'insufficient material': 'draw.material',
  'threefold repetition': 'draw.repetition',
  'fifty-move rule': 'draw.fifty',
  stalemate: 'draw.stalemate',
  draw: 'draw.draw',
};

function drawReason(reason) {
  return t(DRAW_REASONS[reason] || 'draw.draw');
}

function colorName(c) {
  return c === 'w' ? t('color.white') : t('color.black');
}

function renderTimeChip(r) {
  const chip = $('#timeChip');
  const count = r.timeControl ? r.timeControl.minutes : 0;
  if (count > 0) {
    chip.hidden = false;
    chip.textContent = minutes(count);
  } else {
    chip.hidden = false;
    chip.textContent = t('time.none');
  }
}

function renderStatus(r) {
  const el = $('#statusLabel');
  el.classList.remove('alert');
  if (r.status === 'waiting') {
    el.textContent = t('status.waitingOpponent');
    return;
  }
  if (r.status === 'playing') {
    const mine = r.you.color === r.turn;
    if (r.you.color === 'spectator') {
      el.innerHTML = t('status.toMove', { who: `<strong>${colorName(r.turn)}</strong>` });
      return;
    }
    el.innerHTML = mine ? `<strong>${t('status.yourMove')}</strong>` : t('status.toMove', { who: colorName(r.turn) });
    if (r.check) {
      el.classList.add('alert');
      el.innerHTML += mine ? ' · you are in check' : ' · check';
    }
    return;
  }
  const res = r.result || {};
  if (r.status === 'resigned') {
    el.textContent = res.winner === r.you.color ? t('status.youWinResign') : t('status.resigned');
  } else if (r.status === 'timeout') {
    el.textContent = t('status.timeout', { who: colorName(res.flag || (res.winner === 'w' ? 'b' : 'w')) });
  } else if (res.winner) {
    el.textContent = `${t(`overlay.${r.status === 'resigned' ? 'resignation' : r.status === 'checkmate' ? 'checkmate' : 'draw'}`)} — ${t('status.wins', { who: colorName(res.winner) })}`;
  } else {
    el.textContent = t('status.draw', { reason: drawReason(res.reason || r.status) });
  }
  el.classList.add('alert');
}

function renderPlayers(r) {
  const flip = r.you.color === 'b';
  const bottomColor = flip ? 'b' : 'w';
  const topColor = flip ? 'w' : 'b';
  fillCard($('#bottomPlayer'), r, bottomColor, r.you.color === bottomColor);
  fillCard($('#topPlayer'), r, topColor, r.you.color === topColor);
  renderMaterial(r);
}

function fillCard(el, r, color, isMe) {
  const p = r.players[color];
  el.querySelector('.pname').textContent = p ? playerName(p, t('card.waiting')) : t('card.waiting');
  // the teacher's seat shows his face instead of the plain online dot
  const isTeacher = !!(p && p.nameKey === 'teacher.name');
  let face = el.querySelector('.pface');
  if (isTeacher) {
    if (!face) {
      face = document.createElement('img');
      face.className = 'pface';
      face.setAttribute('alt', '');
      el.insertBefore(face, el.querySelector('.pname'));
    }
    if (face.getAttribute('src') !== TEACHER_AVATAR) face.setAttribute('src', TEACHER_AVATAR);
  } else if (face) {
    face.remove();
  }
  el.classList.toggle('has-face', isTeacher);
  el.classList.toggle('online', !!(p && p.online));
  el.classList.toggle('turn', r.status === 'playing' && r.turn === color);
  const tags = [colorName(color)];
  if (isMe) tags.push(t('tag.you'));
  if (r.status === 'playing' && r.turn === color) tags.push(t('tag.toMove'));
  el.querySelector('.ptag').textContent = tags.join(' · ');
}

/* ------------------------------------------------------------- the board */

function squareXY(name, flip) {
  const file = FILES.indexOf(name[0]);
  const rank = Number(name[1]);
  return { col: flip ? 7 - file : file, row: flip ? rank - 1 : 8 - rank };
}

function placePiece(el, name, flip, animate) {
  const img = el.firstElementChild;
  const want = pieceSrc(el.dataset.type, el.dataset.color);
  if (img && img.getAttribute('src') !== want) img.setAttribute('src', want);
  const { col, row } = squareXY(name, flip);
  if (!animate) el.classList.add('no-anim');
  el.style.transform = `translate3d(${col * 100}%, ${row * 100}%, 0)`;
  el.dataset.sq = name;
  if (animate) {
    // The piece lifts a touch as it travels, so a move reads as a move.
    el.classList.add('moving');
    clearTimeout(el.moveTimer);
    el.moveTimer = setTimeout(() => el.classList.remove('moving'), 260);
  }
  if (!animate) {
    void el.offsetWidth; // land it where it is before transitions come back
    el.classList.remove('no-anim');
  }
}

// Pieces live in their own layer and are moved by transform, so a move glides,
// a capture fades, and a phone composites it instead of re-laying-out 64 squares.
function syncPieces(grid, flip, lastMove) {
  const layer = $('#pieces');
  const alive = new Map();
  for (const el of layer.children) {
    if (el.dataset.dying === '1') continue;
    alive.set(el.dataset.sq, el);
  }

  const wanted = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = grid[row][col];
      if (sq) wanted.push({ type: sq.type, color: sq.color, name: FILES[col] + (8 - row) });
    }
  }

  const taken = new Set();
  const plan = new Map();

  // 1. a piece that did not move stays exactly where it is
  for (const w of wanted) {
    const el = alive.get(w.name);
    if (el && !taken.has(el) && el.dataset.type === w.type && el.dataset.color === w.color) {
      taken.add(el);
      plan.set(w, el);
    }
  }
  // 2. the piece that just moved glides from its old square
  for (const w of wanted) {
    if (plan.has(w) || !lastMove || lastMove.to !== w.name) continue;
    const el = alive.get(lastMove.from);
    if (el && !taken.has(el) && el.dataset.type === w.type && el.dataset.color === w.color) {
      taken.add(el);
      plan.set(w, el);
    }
  }
  // 3. anything else of the same kind and colour (the rook in a castling move)
  for (const w of wanted) {
    if (plan.has(w)) continue;
    let pick = null;
    for (const el of alive.values()) {
      if (taken.has(el) || el.dataset.type !== w.type || el.dataset.color !== w.color) continue;
      pick = el;
      break;
    }
    if (pick) {
      taken.add(pick);
      plan.set(w, pick);
    } else {
      plan.set(w, null);
    }
  }

  for (const [w, el] of plan) {
    if (!el) {
      const fresh = pieceElement(w.type, w.color);
      placePiece(fresh, w.name, flip, false);
      fresh.classList.add('appear');
      layer.appendChild(fresh);
      setTimeout(() => fresh.classList.remove('appear'), 260);
      continue;
    }
    placePiece(el, w.name, flip, true);
  }

  // whatever is left was taken: fade it out where it stood
  for (const el of alive.values()) {
    if (taken.has(el)) continue;
    el.dataset.dying = '1';
    el.classList.add('gone');
    setTimeout(() => el.remove(), 260);
  }
}

function renderBoard() {
  const r = S.room;
  if (!r) return;
  // Looking back at one of Eslam's comments shows the position the comment was
  // about, not the live one. Everything else on the screen stays as it is.
  const rv = S.review;
  const chess = new Chess(rv ? rv.fen : r.fen);
  const grid = chess.board();
  const flip = r.you.color === 'b';
  const myColor = r.you.color;
  const targets = new Map((rv ? [] : S.targets).map((t) => [t.to, t]));
  const hint = !rv && S.hint && S.hintFor === r.fen ? S.hint : null;
  // the same arrow the coach draws, used for the move Eslam would have played
  const arrow = hint || (rv && rv.bestFrom && rv.bestTo ? { from: rv.bestFrom, to: rv.bestTo } : null);
  const lastMove = rv ? rv.last : r.lastMove;

  const boardEl = $('#board');
  if (S.gridFlip !== flip || boardEl.children.length !== 64) {
    const rows = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const cols = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const frag = document.createDocumentFragment();
    for (const row of rows) {
      for (const col of cols) {
        const cell = document.createElement('div');
        cell.className = `sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
        cell.dataset.sq = FILES[col] + (8 - row);
        frag.appendChild(cell);
      }
    }
    boardEl.replaceChildren(frag);
    S.gridFlip = flip;
  }

  renderCoords(flip);

  const holder = $('#boardHolder');
  if (holder) {
    holder.classList.toggle('mate', r.status === 'checkmate');
    holder.classList.toggle('reviewing', !!rv);
  }

  for (const cell of boardEl.children) {
    const name = cell.dataset.sq;
    const file = FILES.indexOf(name[0]);
    const rank = Number(name[1]);
    const sq = grid[8 - rank][file];
    cell.classList.toggle('last', !!(lastMove && (lastMove.from === name || lastMove.to === name)));
    cell.classList.toggle('sel', S.selected === name);
    cell.classList.toggle('target', targets.has(name));
    cell.classList.toggle('capture', targets.has(name) && !!sq);
    cell.classList.toggle('check', !!(r.check && sq && sq.type === 'k' && sq.color === r.turn));
    // On a mate the mated king's square is the one that lights up.
    cell.classList.toggle('mated', !!(r.status === 'checkmate' && sq && sq.type === 'k' && sq.color === r.turn));
    cell.classList.toggle('coach-from', !!(hint && hint.from === name));
    cell.classList.toggle('coach-to', !!(hint && hint.to === name));
    cell.classList.toggle('mine', !!(sq && sq.color === myColor && r.status === 'playing'));
  }

  syncPieces(grid, flip, lastMove);

  const svg = $('#arrows');
  svg.replaceChildren();
  if (arrow) {
    const a = center(arrow.from, flip);
    const b = center(arrow.to, flip);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', a.x);
    line.setAttribute('y1', a.y);
    line.setAttribute('x2', b.x);
    line.setAttribute('y2', b.y);
    if (!hint) line.setAttribute('class', 'review-arrow');
    svg.appendChild(line);
  }
  renderReviewChip(rv, flip);

  const tip = $('#coachTip');
  const why = $('#coachWhy');
  if (hint && S.coach) {
    const score = hint.score;
    let suffix = '';
    if (hint.mateIn) suffix = ` · mate in ${Math.abs(hint.mateIn)}`;
    else if (typeof score === 'number') suffix = ` · ${score > 0 ? '+' : ''}${(score / 100).toFixed(1)}`;
    tip.textContent = `✦ ${hint.san}${suffix}`;
    tip.hidden = false;
    if (why) {
      const line = explainMove(r.fen, hint, getLang());
      why.textContent = line;
      why.hidden = !line;
      why.dir = getLang() === 'ar' ? 'rtl' : 'ltr';
    }
  } else {
    tip.textContent = '';
    tip.hidden = true;
    if (why) {
      why.textContent = '';
      why.hidden = true;
    }
  }
}

// The board names its squares: files along the bottom edge, ranks up the left
// one. The labels ride above the pieces so they stay readable, and they turn
// with the board when it is flipped.
function renderCoords(flip) {
  const box = $('#coords');
  if (!box) return;
  if (S.coordsFlip === flip && box.children.length === 16) return;
  const files = flip ? [...FILES].reverse() : [...FILES];
  const ranks = flip ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const frag = document.createDocumentFragment();
  files.forEach((name, i) => {
    const el = document.createElement('span');
    el.className = 'cf';
    el.textContent = name;
    el.style.left = `${(i + 0.5) * 12.5}%`;
    frag.appendChild(el);
  });
  ranks.forEach((name, i) => {
    const el = document.createElement('span');
    el.className = 'cr';
    el.textContent = name;
    el.style.top = `${(i + 0.5) * 12.5}%`;
    frag.appendChild(el);
  });
  box.replaceChildren(frag);
  S.coordsFlip = flip;
}

function center(square, flip) {
  const { col, row } = squareXY(square, flip);
  return { x: col + 0.5, y: row + 0.5 };
}

function renderMoves(r) {
  const el = $('#moveList');
  if (!r.moves.length) {
    el.innerHTML = `<span class="empty">${t('moves.empty')}</span>`;
    return;
  }
  const parts = [];
  for (let i = 0; i < r.moves.length; i += 2) {
    const n = i / 2 + 1;
    const w = r.moves[i];
    const b = r.moves[i + 1];
    const last = i + 2 >= r.moves.length;
    parts.push(`<span class="mv${last ? ' latest' : ''}"><i>${n}.</i> ${w.san}${b ? ` ${b.san}` : ''}</span>`);
  }
  el.innerHTML = parts.join('');
  el.scrollTop = el.scrollHeight;
}

// The avatar is one file: drop a new picture at this path and the teacher
// wears it everywhere, in the room and in the chat.
const TEACHER_AVATAR = '/teacher-avatar.png';

/** What the teacher says, in the language on screen. */
// A small joke, picked from the move itself so it does not change on a repaint
// and does not repeat for the same move.
function jokeFor(grade, san, name) {
  const pool = grade === 'mistake' ? 3 : grade === 'inaccuracy' ? 2 : 0;
  if (!pool) return '';
  let sum = 0;
  for (const ch of String(san || '')) sum += ch.charCodeAt(0);
  const which = (sum % pool) + 1;
  return t(`teacher.joke.${grade}.${which}`, { name });
}

// Every comment is built from the facts of the move in front of him: the
// piece, the square, what it now attacks or defends, what it left loose, and
// what the engine's move would have done. Nothing is a stored compliment, and
// a wording already used in this game is not used again until the pool runs out.
const PIECE_KEY = { p: 'piece.p', n: 'piece.n', b: 'piece.b', r: 'piece.r', q: 'piece.q', k: 'piece.k' };
const PIECE_WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const coachUsed = new Map();

function pieceWord(type) {
  return t(PIECE_KEY[type] || 'piece.p');
}

function seedOf(text) {
  let h = 2166136261;
  for (const ch of String(text || '')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** One wording out of a family, never the same one twice in a game. */
function say(family, count, vars, seed) {
  const used = coachUsed.get(family) || new Set();
  coachUsed.set(family, used);
  let n = (seedOf(`${seed}:${family}`) % count) + 1;
  for (let i = 0; i < count && used.has(n); i++) n = (n % count) + 1;
  if (used.size >= count) used.clear();
  used.add(n);
  return t(`${family}.${n}`, vars);
}

function moveClause(f, seed) {
  if (!f) return '';
  const vars = { piece: pieceWord(f.piece), from: f.from, to: f.to };
  if (f.mate) return say('coach.mate', 3, vars, seed);
  if (f.captured) return say('coach.capture', 3, { ...vars, captured: pieceWord(f.captured) }, seed);
  if (f.castle) return say('coach.castle', 2, vars, seed);
  if (f.promotion) return say('coach.promo', 2, vars, seed);
  if (f.check) return say('coach.check', 3, vars, seed);
  if (f.centre) return say('coach.centre', 3, vars, seed);
  if (f.home) return say('coach.develop', 3, vars, seed);
  return say('coach.quiet', 3, vars, seed);
}

function extraClauses(f, seed) {
  const out = [];
  if (!f) return out;
  const attacks = (f.attacks || []).slice().sort((x, y) => (PIECE_WORTH[y.type] || 0) - (PIECE_WORTH[x.type] || 0));
  if (attacks.length) {
    out.push(say('coach.attacks', 3, { piece: pieceWord(attacks[0].type), square: attacks[0].square }, seed));
  } else if ((f.defends || []).length) {
    out.push(say('coach.defends', 2, { piece: pieceWord(f.defends[0].type), square: f.defends[0].square }, seed));
  }
  const loose = (f.hanging || []).find((h) => h.undefended) || (f.hanging || [])[0];
  if (loose) out.push(say('coach.hanging', 3, { piece: pieceWord(loose.type), square: loose.square }, seed));
  return out;
}

function threatClause(th, seed) {
  if (!th) return '';
  if (th.kind === 'mate') return say('coach.threatMate', 1, { square: th.to }, seed);
  return say('coach.threatCapture', 1, {
    piece: pieceWord(th.piece),
    target: pieceWord(th.captured),
    square: th.to,
  }, seed);
}

function teacherText(m, who) {
  if (!m || !m.kind) return '';
  // The one account that gets her own lines. The case and the seed came from
  // the server, so both players read the same sentence.
  if (m.kind === 'gogo') return gogoLine(m.tone, getLang(), m.seed || 0).full;
  if (m.kind === 'hello') return t('teacher.hello');
  if (m.kind === 'sitting') return t('eslam.hello', { level: t(`bot.${m.level || 'medium'}`) });
  const seed = `${m.san}:${m.ts || 0}:${m.facts ? m.facts.to : ''}`;
  const facts = m.facts || null;
  if (m.kind === 'mine') {
    // the move itself is already named, so the line adds what it does rather
    // than saying the same square twice
    const parts = [say('coach.iPlay', 3, { san: m.san }, seed)];
    parts.push(...extraClauses(facts, seed));
    if (parts.length === 1) parts.push(moveClause(facts, seed));
    return parts.filter(Boolean).join(' ');
  }
  // A comment on his own move: verdict, what the move did, and what it cost.
  const parts = [];
  if (m.grade === 'good') parts.push(say('coach.verdictGood', 3, {}, seed));
  else if (m.grade === 'fine') parts.push(say('coach.verdictFine', 2, {}, seed));
  else if (m.grade === 'inaccuracy') parts.push(say('coach.verdictSoft', 3, {}, seed));
  else parts.push(say('coach.verdictBad', 3, {}, seed));
  const clause = moveClause(facts, seed);
  if (clause) parts.push(clause);
  parts.push(...extraClauses(facts, seed));
  if ((m.grade === 'inaccuracy' || m.grade === 'mistake') && m.best) {
    const why = moveClause(m.bestFacts, `${seed}:best`);
    parts.push(say('coach.best', 3, { san: m.best, why: why || '' }, seed));
  }
  const threat = threatClause(m.threat, seed);
  if (threat) parts.push(threat);
  const joke = jokeFor(m.grade, m.san, who);
  return `${joke ? joke + ' ' : ''}${parts.filter(Boolean).join(' ')}`;
}/** The last thing the teacher said, and his face, over the board. */
function renderTeacher(r) {
  const strip = $('#teacherStrip');
  if (!strip) return;
  const on = !!(r && (r.teacher || r.coach));
  strip.hidden = !on;
  if (!on) return;
  const face = $('#teacherFace');
  if (face && face.getAttribute('src') !== TEACHER_AVATAR) face.setAttribute('src', TEACHER_AVATAR);
  const nameEl = strip.querySelector('.teacher-name');
  if (nameEl) {
    nameEl.textContent = r && r.eslam
      ? `${t('teacher.name')} · ${t(`bot.${r.eslam.level || 'medium'}`)}`
      : t('teacher.name');
  }
  const said = [...(r.chat || [])].reverse().find((m) => m.teacher);
  const line = $('#teacherLine');
  const mine = r.you && r.you.name ? r.you.name : '';
  if (line) line.textContent = said ? teacherText(said, mine) : t('teacher.hello');
  renderEslamList(r, mine);
}

/* ---------------------------------------------------- the Eslam side tab */

let lastTeacherKey = null;
let lastTeacherCount = -1;

/** Every comment he made, lined up with the move it was about. */
function renderEslamList(r, mine) {
  const list = $('#eslamList');
  if (!list) return;
  const said = (r.chat || []).filter((m) => m.teacher);
  const shown = S.review ? S.review.ply : '-';
  const key = `${said.length}:${said.length ? said[said.length - 1].ts || '' : ''}:${shown}`;
  if (key === lastTeacherKey) return;
  const fresh = lastTeacherCount >= 0 && said.length > lastTeacherCount;
  lastTeacherKey = key;
  lastTeacherCount = said.length;
  list.replaceChildren();
  for (const m of said.slice(-20)) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'eslam-row';
    if (typeof m.ply !== 'number') row.classList.add('no-move');
    const label = document.createElement('b');
    label.className = 'eslam-mv';
    const num = typeof m.ply === 'number' ? Math.floor(m.ply / 2) + 1 : null;
    label.textContent = num ? `${num}. ${m.san || ''}` : m.san || '';
    const body = document.createElement('span');
    body.className = 'eslam-say';
    body.textContent = teacherText(m, mine);
    row.append(label, body);
    if (typeof m.ply === 'number') {
      const on = !!(S.review && S.review.ply === m.ply);
      row.classList.toggle('active', on);
      row.title = on ? t('review.close') : t('review.see');
      row.setAttribute('aria-pressed', on ? 'true' : 'false');
      row.addEventListener('click', () => {
        if (S.review && S.review.ply === m.ply) {
          clearReview();
          return;
        }
        showReview(m);
      });
    } else {
      row.disabled = true;
    }
    list.append(row);
  }
  // a new line is worth seeing: bring the tab forward once, not on every repaint
  if (fresh) {
    list.scrollTop = list.scrollHeight;
    setSideTab('eslam');
  }
}

/* ------------------------------------------- seeing the move he suggested */

/** The board as it stood before move `ply`, replayed from the move list. */
function fenBeforePly(r, ply) {
  const game = new Chess();
  for (let i = 0; i < ply; i++) {
    const m = r.moves[i];
    if (!m) return null;
    try {
      game.move({ from: m.from, to: m.to, promotion: m.promotion || undefined });
    } catch {
      return null;
    }
  }
  return game.fen();
}

/**
 * Show the position one of his comments was about, with the move he would have
 * played drawn on the board by the same arrow the coach uses. The move that was
 * actually played is highlighted underneath it.
 */
function showReview(m) {
  const r = S.room;
  if (!r) return;
  const ply = typeof m.ply === 'number' ? m.ply : null;
  if (ply === null) return;
  const fen = fenBeforePly(r, ply);
  if (!fen) {
    toast(t('review.noPosition'));
    return;
  }
  S.review = {
    ply,
    fen,
    last: r.moves[ply] || null,
    n: Math.floor(ply / 2) + 1,
    san: m.san || (r.moves[ply] ? r.moves[ply].san : ''),
    best: m.best || null,
    bestFrom: m.bestFrom || null,
    bestTo: m.bestTo || null,
    reason: m.reason || 'general',
    movesLen: r.moves.length,
  };
  S.selected = null;
  S.targets = [];
  renderBoard();
  renderReviewBar();
  renderEslamList(r, r.you && r.you.name ? r.you.name : '');
  renderOverlay(r);
}

/** Back to the live position. */
function clearReview() {
  if (!S.review) return;
  S.review = null;
  const r = S.room;
  renderBoard();
  renderReviewBar();
  if (r) {
    renderEslamList(r, r.you && r.you.name ? r.you.name : '');
    renderOverlay(r);
  }
}

/** The strip above the board: which move is being looked at, and the way out. */
function renderReviewBar() {
  const bar = $('#reviewBar');
  if (!bar) return;
  const rv = S.review;
  bar.hidden = !rv;
  if (!rv) return;
  const what = $('#reviewWhat');
  if (!what) return;
  const played = rv.n ? `${rv.n}. ${rv.san}` : rv.san;
  const head = rv.best ? t('review.wanted', { move: played, best: rv.best }) : t('review.played', { move: played });
  what.textContent = `${head} · ${t(`review.why.${rv.reason || 'general'}`)}`;
  what.dir = getLang() === 'ar' ? 'rtl' : 'ltr';
}

/** A short reason, pinned beside the arrow it belongs to. */
function renderReviewChip(rv, flip) {
  const chip = $('#reviewChip');
  if (!chip) return;
  if (!rv || !rv.bestFrom || !rv.bestTo) {
    chip.hidden = true;
    return;
  }
  const a = center(rv.bestFrom, flip);
  const b = center(rv.bestTo, flip);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // step off the line so the label sits beside the arrow instead of on it
  const off = 0.5;
  const x = (a.x + b.x) / 2 - (dy / len) * off;
  const y = (a.y + b.y) / 2 + (dx / len) * off;
  chip.textContent = t(`review.why.${rv.reason || 'general'}`);
  chip.dir = getLang() === 'ar' ? 'rtl' : 'ltr';
  chip.style.left = `${(x / 8) * 100}%`;
  chip.style.top = `${(y / 8) * 100}%`;
  chip.hidden = false;
}

/** Moves, Eslam and the table talk are three tabs, not three stacked panels. */
function setSideTab(name) {
  const tabs = document.querySelectorAll('#sideTabs [data-side]');
  if (!tabs.length) return;
  for (const btn of tabs) {
    const on = btn.dataset.side === name;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  }
  for (const panel of document.querySelectorAll('#room [data-side-panel]')) {
    panel.hidden = panel.dataset.sidePanel !== name;
  }
  localStorage.setItem('cb.sideTab', name);
}

/** Zen hides everything that is not the board, the two players and the clocks. */
function setZen(on) {
  const room = $('#room');
  if (!room) return;
  room.classList.toggle('zen', !!on);
  localStorage.setItem('cb.zen', on ? '1' : '0');
  const btn = $('#zenBtn');
  if (btn) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? t('zen.off') : t('zen.on');
  }
}

/** The three cards on the start screen, the side tabs and the Zen switch. */
function wireRedesign() {
  const startNow = $('#startNow');
  if (startNow) {
    startNow.addEventListener('click', () => {
      const randomBtn = $('#randomBtn');
      if (randomBtn) randomBtn.click();
      else $('#createBtn').click();
    });
  }
  const startFriend = $('#startFriend');
  if (startFriend) {
    startFriend.addEventListener('click', () => {
      const card = $('#createBtn');
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('pulse');
      setTimeout(() => card.classList.remove('pulse'), 1200);
    });
  }
  const startEslam = $('#startEslam');
  if (startEslam) {
    startEslam.addEventListener('click', () => {
      const tab = document.querySelector('#homeTabs .tab[data-tab="eslam"]');
      if (tab) tab.click();
      const btn = $('#teacherBtn');
      if (btn) setTimeout(() => btn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    });
  }

  const sideTabs = $('#sideTabs');
  if (sideTabs) {
    sideTabs.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-side]');
      if (btn) setSideTab(btn.dataset.side);
    });
    setSideTab(localStorage.getItem('cb.sideTab') || 'moves');
  }

  const reviewBack = $('#reviewBack');
  if (reviewBack) reviewBack.addEventListener('click', () => clearReview());

  const zenBtn = $('#zenBtn');
  if (zenBtn) {
    zenBtn.addEventListener('click', () => setZen(!$('#room').classList.contains('zen')));
    setZen(localStorage.getItem('cb.zen') === '1');
  }
}

function renderChat(r) {
  const el = $('#chatLog');
  const panel = el.closest('.chat-panel');
  if (panel) panel.classList.toggle('empty', !(r.chat && r.chat.length));
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  el.replaceChildren();
  for (const m of r.chat) {
    if (m.system) {
      const d = document.createElement('div');
      d.className = 'sys';
      const vars = m.vars && m.vars.level ? { ...m.vars, name: t('toast.bot', { level: t(`bot.${m.vars.level}`) }) } : m.vars;
      d.textContent = m.key ? t(m.key, vars) : m.text;
      el.appendChild(d);
      continue;
    }
    if (m.kind === 'decline') {
      const d = document.createElement('div');
      d.className = 'sys';
      const who = r.players.w && r.players.w.name === m.name ? 'w' : 'b';
      d.textContent = `${playerName(r.players[who], m.name)} ${t(m.what === 'takeback' ? 'chat.declinedTakeback' : 'chat.declinedDraw')}`;
      el.appendChild(d);
      continue;
    }
    if (m.teacher) {
      const d = document.createElement('div');
      d.className = 'msg teacher';
      const face = document.createElement('img');
      face.className = 'teacher-mini';
      face.setAttribute('src', TEACHER_AVATAR);
      face.setAttribute('alt', '');
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = t('teacher.name');
      d.appendChild(face);
      d.appendChild(who);
      const mine = r.you && r.you.name ? r.you.name : '';
      d.appendChild(document.createTextNode(teacherText(m, mine)));
      el.appendChild(d);
      continue;
    }
    const d = document.createElement('div');
    d.className = `msg${m.name === r.you.name ? ' me' : ''}`;
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = m.name;
    d.appendChild(who);
    d.appendChild(document.createTextNode(m.text));
    el.appendChild(d);
  }
  if (atBottom) el.scrollTop = el.scrollHeight;
}

function renderGentle(r) {
  const box = $('#gentleActions');
  const hint = $('#gentleHint');
  if (!box || !hint) return;
  const seat = r.you.color;
  const mine = seat === 'w' || seat === 'b';
  const over = ['checkmate', 'stalemate', 'draw', 'resigned', 'timeout'].includes(r.status);
  box.hidden = !mine || over;
  if (box.hidden) {
    hint.hidden = true;
    return;
  }
  const foe = seat === 'w' ? 'b' : 'w';
  const draw = r.draw || {};
  const back = r.takeback || {};
  const drawBtn = $('#drawBtn');
  const backBtn = $('#takebackBtn');
  drawBtn.textContent = draw[foe] ? t('btn.drawAccept') : draw[seat] ? t('btn.drawWaiting') : t('btn.draw');
  drawBtn.disabled = !!draw[seat] && !draw[foe];
  backBtn.textContent = back[foe] ? t('btn.takebackAccept') : back[seat] ? t('btn.takebackWaiting') : t('btn.takeback');
  backBtn.disabled = (!!back[seat] && !back[foe]) || r.moves.length === 0;
  let line = '';
  if (draw[foe]) line = t('gentle.drawTheirs');
  else if (draw[seat]) line = t('gentle.drawMine');
  else if (back[foe]) line = t('gentle.takebackTheirs');
  else if (back[seat]) line = t('gentle.takebackMine');
  hint.textContent = line;
  hint.hidden = !line;
}

function renderButtons(r) {
  const seat = r.you.color === 'w' || r.you.color === 'b';
  const over = ['checkmate', 'stalemate', 'draw', 'resigned', 'timeout'].includes(r.status);
  const resignBtn = $('#resignBtn');
  resignBtn.hidden = !seat || !(r.status === 'playing' || r.status === 'waiting');
  resignBtn.textContent = S.resignArmed ? t('btn.resignArmed') : t('btn.resign');
  const rematch = $('#rematchBtn');
  rematch.hidden = !seat || !over;
  rematch.disabled = !!(r.rematch && r.rematch[r.you.color]);
  rematch.textContent = r.rematch && r.rematch[r.you.color] ? t('btn.waiting') : t('btn.rematch');
}

function cheerKind(r) {
  const res = r.result || {};
  const mine = r.you.color;
  if (mine !== 'w' && mine !== 'b') return 'spectator';
  const iWon = res.winner && res.winner === mine;
  const owner = !!r.you.coach;
  if (!res.winner) return owner ? 'ownerDraw' : 'friendDraw';
  if (iWon) {
    if (!owner) return 'friendWin';
    const plies = r.moves.length;
    if (plies <= 16) return 'ownerWinFast';
    if (plies >= 70) return 'ownerWinLong';
    return 'ownerWin';
  }
  return owner ? 'ownerLoss' : 'friendLoss';
}

function cheerFor(r) {
  // Her line is the one Eslam already said in the chat, so the result card and
  // the chat do not tell her two different things at once.
  const hers = r.you && r.you.vip ? gogoSaid(r) : null;
  if (hers) {
    const key = `gogo:${hers.seed}:${hers.tone}:${getLang()}`;
    if (S.cheerKey !== key) {
      S.cheerKey = key;
      S.cheer = gogoLine(hers.tone, getLang(), hers.seed || 0).card;
    }
    return S.cheer;
  }
  const kind = cheerKind(r);
  const key = `${r.code}:${r.moves.length}:${r.status}:${kind}:${getLang()}`;
  if (S.cheerKey !== key) {
    S.cheerKey = key;
    S.cheer = pickLine(kind, getLang());
  }
  return S.cheer;
}

/** Eslam's short review of the game, under the result. */
function reviewBlock(r) {
  if (!r.teacher || !r.grades) return '';
  const moves = ['good', 'fine', 'inaccuracy', 'mistake'].reduce((n, k) => n + (r.grades[k] || 0), 0);
  const bad = (r.grades.inaccuracy || 0) + (r.grades.mistake || 0);
  const lines = (r.review || []).slice(0, 4).map((m) => {
    const why = t(`teacher.why.${m.reason || 'general'}`);
    const line = t('review.line', { n: m.n, san: m.san, best: m.best || m.san });
    const open = typeof m.ply === 'number';
    const text = open
      ? `<button type="button" class="review-line" data-ply="${m.ply}">${line}</button>`
      : `<span class="review-line">${line}</span>`;
    return `<li class="review-item">${text}<span class="review-why">${why}</span></li>`;
  });
  const rest = (r.review || []).length - lines.length;
  const more = rest > 0 ? `<li class="review-more">${t('review.more', { n: rest })}</li>` : '';
  const head = bad === 0 ? t('review.clean') : t('review.count', { bad, total: moves });
  return `<div class="review" dir="${getLang() === 'ar' ? 'rtl' : 'ltr'}">
    <div class="review-head">${t('review.title')}</div>
    <div class="review-sum">${head}</div>
    ${lines.length ? `<ul class="review-list">${lines.join('')}${more}</ul>` : ''}
  </div>`;
}

function renderOverlay(r) {
  const el = $('#boardOverlay');
  // looking back at a comment: the board is the point, so the result card
  // steps aside until the review is closed
  if (S.review) {
    el.hidden = true;
    return;
  }
  if (r.status === 'waiting') {
    const tc = r.timeControl && r.timeControl.minutes
      ? t('time.each', { n: r.timeControl.minutes }) +
        (r.timeControl.inc ? ` · ${t('time.incShort', { n: r.timeControl.inc })}` : '')
      : t('time.none');
    el.innerHTML = `<div><div class="big">${t('overlay.shareCode')}</div>${r.code}<br><span style="color:#8b93a7;font-size:13px">${t('overlay.shareHow')}<br>${tc}</span></div>`;
    el.hidden = false;
    return;
  }
  if (r.status === 'playing') {
    el.hidden = true;
    return;
  }
  const res = r.result || {};
  let title = t('overlay.draw');
  let sub = '';
  if (r.status === 'checkmate') {
    title = t('overlay.checkmate');
    sub = t('overlay.wins', { who: colorName(res.winner) });
  } else if (r.status === 'resigned') {
    title = t('overlay.resignation');
    sub = t('overlay.wins', { who: colorName(res.winner) });
  } else if (r.status === 'timeout') {
    title = t('overlay.time');
    sub = t('overlay.ranOut', {
      who: colorName(res.flag || (res.winner === 'w' ? 'b' : 'w')),
      winner: colorName(res.winner),
    });
  } else if (r.status === 'stalemate') {
    title = t('overlay.stalemate');
    sub = t('overlay.nobody');
  } else {
    title = t('overlay.draw');
    sub = res.reason || '';
  }
  const cheer = cheerFor(r);
  const review = reviewBlock(r);
  const seated = r.you.color === 'w' || r.you.color === 'b';
  const asked = !!(r.rematch && r.rematch[r.you.color]);
  el.innerHTML = `<div class="overlay-inner${r.you && r.you.vip ? ' is-vip' : ''}">
    <div class="big">${title}</div>
    <div class="verdict">${sub}</div>
    <p class="cheer" dir="${getLang() === 'ar' ? 'rtl' : 'ltr'}">${cheer}</p>
    ${review}
    <div class="overlay-actions">
      ${
        seated
          ? `<button class="btn primary" id="overlayRematch" type="button"${asked ? ' disabled' : ''}>${
              asked ? t('btn.waiting') : t('btn.rematch')
            }</button>`
          : ''
      }
    </div>
  </div>`;
  el.hidden = false;
  const again = $('#overlayRematch');
  if (again) again.addEventListener('click', () => rematch());
  // every line he wrote can be opened: it shows the position it was about
  for (const btn of el.querySelectorAll('.review-line[data-ply]')) {
    btn.addEventListener('click', () => {
      const ply = Number(btn.dataset.ply);
      const said = (r.review || []).find((m) => m.ply === ply);
      if (said) showReview(said);
    });
  }
}

/* ------------------------------------------------------------ her table */

/** The last thing Eslam said to her, if there is one. */
function gogoSaid(r) {
  if (!r || !r.chat) return null;
  for (let i = r.chat.length - 1; i >= 0; i--) {
    if (r.chat[i] && r.chat[i].kind === 'gogo') return r.chat[i];
  }
  return null;
}

/**
 * Her game just ended: his line goes over the board for a few seconds, and a
 * win gets a party with it. The chat keeps the whole thing either way.
 */
function renderVip(r) {
  const banner = $('#vipBanner');
  const party = $('#vipParty');
  if (!banner || !party) return;
  const on = !!(r.you && r.you.vip);
  if (!on) {
    hideVip();
    return;
  }
  const said = gogoSaid(r);
  const ended = r.status !== 'playing' && r.status !== 'waiting';
  if (!said || !ended) {
    // a new game has started: the last word belongs to the game before it
    hideVip();
    return;
  }
  const key = `${said.seed}:${said.tone}`;
  if (S.vipSeen === key) return;
  S.vipSeen = key;
  showVipBanner(said);
  if (said.tone === 'win' || said.tone === 'winResign') showVipParty();
}

function showVipBanner(said) {
  const el = $('#vipBanner');
  if (!el) return;
  const line = gogoLine(said.tone, getLang(), said.seed || 0).short;
  el.setAttribute('dir', getLang() === 'ar' ? 'rtl' : 'ltr');
  el.innerHTML = '';
  const face = document.createElement('img');
  face.className = 'vip-banner-face';
  face.setAttribute('src', TEACHER_AVATAR);
  face.setAttribute('alt', '');
  const body = document.createElement('div');
  body.className = 'vip-banner-body';
  const who = document.createElement('span');
  who.className = 'vip-banner-who';
  who.textContent = t('teacher.name');
  const text = document.createElement('p');
  text.textContent = line;
  body.appendChild(who);
  body.appendChild(text);
  el.appendChild(face);
  el.appendChild(body);
  el.hidden = false;
  el.classList.remove('out');
  void el.offsetWidth; // restart the entrance on a second game
  el.classList.add('in');
  clearTimeout(S.vipTimer);
  S.vipTimer = setTimeout(() => {
    el.classList.add('out');
    S.vipTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove('in', 'out');
    }, 600);
  }, 5600);
}

/** Balloons, hearts and confetti over the board, for a win only. */
function showVipParty() {
  const el = $('#vipParty');
  if (!el) return;
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;
  clearTimeout(S.vipPartyTimer);
  el.replaceChildren();
  el.hidden = false;
  const add = (cls, count, make) => {
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      piece.className = cls;
      make(piece, i);
      el.appendChild(piece);
    }
  };
  // Balloons rise from the bottom edge, each on its own clock.
  add('vip-balloon', 8, (piece, i) => {
    piece.style.left = `${6 + i * 12 + Math.random() * 5}%`;
    piece.style.animationDelay = `${(Math.random() * 0.9).toFixed(2)}s`;
    piece.style.animationDuration = `${(2.9 + Math.random() * 1.3).toFixed(2)}s`;
    piece.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
    piece.dataset.color = String(i % 4);
  });
  // Hearts drift up a little slower, and a little higher.
  add('vip-heart', 10, (piece, i) => {
    piece.style.left = `${4 + i * 9.6 + Math.random() * 4}%`;
    piece.style.animationDelay = `${(Math.random() * 1.6).toFixed(2)}s`;
    piece.style.animationDuration = `${(3.4 + Math.random() * 1.6).toFixed(2)}s`;
    piece.dataset.color = String(i % 3);
  });
  // Confetti falls, spins and goes.
  add('vip-confetti', 18, (piece, i) => {
    piece.style.left = `${Math.random() * 96}%`;
    piece.style.animationDelay = `${(Math.random() * 1.4).toFixed(2)}s`;
    piece.style.animationDuration = `${(1.9 + Math.random() * 1.4).toFixed(2)}s`;
    piece.style.setProperty('--spin', `${Math.round(Math.random() * 720 - 360)}deg`);
    piece.dataset.color = String(i % 5);
  });
  S.vipPartyTimer = setTimeout(() => {
    el.hidden = true;
    el.replaceChildren();
  }, 6200);
}

function hideVip() {
  const banner = $('#vipBanner');
  const party = $('#vipParty');
  clearTimeout(S.vipTimer);
  clearTimeout(S.vipPartyTimer);
  if (banner && !banner.hidden) {
    banner.hidden = true;
    banner.classList.remove('in', 'out');
  }
  if (party && !party.hidden) {
    party.hidden = true;
    party.replaceChildren();
  }
}

/* --------------------------------------------------------------- playing */

function onSquareClick(name) {
  const r = S.room;
  if (!r) return;
  if (r.status !== 'playing') return;
  const myColor = r.you.color;
  if (myColor !== 'w' && myColor !== 'b') return;
  const chess = new Chess(r.fen);

  if (S.selected) {
    const options = S.targets.filter((t) => t.to === name);
    if (options.length) {
      if (options.length > 1) {
        pickPromotion(myColor).then((piece) => {
          if (piece) sendMove(S.selected, name, piece);
        });
        return;
      }
      sendMove(S.selected, name, options[0].promotion || null);
      return;
    }
  }

  const piece = chess.get(name);
  if (piece && piece.color === myColor) {
    S.selected = name;
    S.targets = chess
      .moves({ square: name, verbose: true })
      .map((m) => ({ to: m.to, promotion: m.promotion || null }));
    renderBoard();
  } else {
    S.selected = null;
    S.targets = [];
    renderBoard();
  }
}

async function sendMove(from, to, promotion) {
  const r = S.room;
  S.selected = null;
  S.targets = [];
  S.hint = null;
  S.hintFor = null;
  renderBoard();
  try {
    const st = await api('POST', `/api/rooms/${r.code}/move`, { from, to, promotion: promotion || undefined });
    applyState(st);
  } catch (err) {
    toast(err.message);
    if (err.data && err.data.state) applyState(err.data.state);
    else if (err.status === 409 || err.status === 400) await refresh();
    renderBoard();
  }
}

async function refresh() {
  if (!S.code) return;
  try {
    applyState(await api('GET', `/api/rooms/${S.code}`));
  } catch {
    /* the socket or the poll will catch up */
  }
}

function pickPromotion(color) {
  return new Promise((resolve) => {
    const box = $('#promo');
    const row = $('#promoRow');
    row.replaceChildren();
    for (const p of ['q', 'r', 'b', 'n']) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.innerHTML = pieceImg(p, color);
      btn.setAttribute('aria-label', { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[p]);
      btn.addEventListener('click', () => {
        box.hidden = true;
        resolve(p);
      });
      row.appendChild(btn);
    }
    box.hidden = false;
  });
}

// A draw offer or a takeback: ask, accept, or take it back if they asked.
async function gentle(what) {
  if (!S.code || !S.room) return;
  const seat = S.room.you.color;
  if (seat !== 'w' && seat !== 'b') return;
  const foe = seat === 'w' ? 'b' : 'w';
  const pending = S.room[what] && S.room[what][foe];
  try {
    if (pending) {
      await api('POST', `/api/rooms/${S.code}/${what}`, { action: 'accept' });
      if (what === 'takeback') toast(t('toast.takebackDone'));
    } else {
      await api('POST', `/api/rooms/${S.code}/${what}`, { action: 'offer' });
      toast(t(what === 'draw' ? 'toast.drawOffered' : 'toast.takebackOffered'));
    }
  } catch (err) {
    toast(err.message);
  }
}

async function sayQuick(key) {
  if (!S.code) return;
  const text = t(key);
  try {
    await api('POST', `/api/rooms/${S.code}/chat`, { text });
  } catch (err) {
    toast(err.message);
  }
}

async function sendChat() {
  const input = $('#chatInput');
  const text = input.value.trim();
  if (!text || !S.code) return;
  input.value = '';
  try {
    await api('POST', `/api/rooms/${S.code}/chat`, { text });
  } catch (err) {
    toast(err.message);
  }
}

async function resign() {
  if (!S.room) return;
  if (!S.resignArmed) {
    S.resignArmed = Date.now();
    renderButtons(S.room);
    setTimeout(() => {
      S.resignArmed = 0;
      if (S.room) renderButtons(S.room);
    }, 3500);
    return;
  }
  S.resignArmed = 0;
  try {
    const st = await api('POST', `/api/rooms/${S.code}/resign`, {});
    applyState(st);
  } catch (err) {
    toast(err.message);
  }
}

async function rematch() {
  try {
    const st = await api('POST', `/api/rooms/${S.code}/rematch`, {});
    applyState(st);
    toast(t('toast.rematchOffered'));
  } catch (err) {
    toast(err.message);
  }
}

async function copyLink() {
  const link = `${location.origin}/#${S.code}`;
  try {
    await navigator.clipboard.writeText(link);
    toast(t('toast.linkCopied'));
  } catch {
    toast(link, 4000);
  }
}

/* ------------------------------------------------------------- the secret */

async function toggleCoach() {
  const r = S.room;
  if (!r || !r.you || !r.you.coach) return;
  S.coach = !S.coach;
  localStorage.setItem('cb.coach', S.coach ? '1' : '0');
  if (!S.coach) {
    S.hint = null;
    S.hintFor = null;
  }
  toast(S.coach ? t('toast.coachOn') : t('toast.coachOff'));
  renderBoard();
  maybeHint();
}

async function maybeHint() {
  const r = S.room;
  if (!r) return;
  if (S.hintCooldownUntil && Date.now() < S.hintCooldownUntil) return;
  const mine = r.you.color === 'w' || r.you.color === 'b';
  const eligible = S.coach && r.you.coach && mine && r.status === 'playing' && r.turn === r.you.color;
  if (!eligible) {
    if (S.hint) {
      S.hint = null;
      S.hintFor = null;
      renderBoard();
    }
    return;
  }
  if (S.hintFor === r.fen) return;
  const fen = r.fen;
  S.hintFor = fen;
  try {
    const data = await api('POST', `/api/rooms/${r.code}/hint`, {});
    if (S.room && S.room.fen === fen && S.coach) {
      S.hint = data.move;
      renderBoard();
    }
  } catch (err) {
    S.hintFor = null;
    S.hintCooldownUntil = Date.now() + 2000;
    if (err.status === 403) {
      S.coach = false;
      localStorage.setItem('cb.coach', '0');
    }
  }
}

// handy for debugging from the console
S.promo = pickPromotion;
window.__cb = S;
// the tests drive the sections directly, the way a person taps them
window.__cb.openTab = openTab;

boot();
