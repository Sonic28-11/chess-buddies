import { Chess } from '/vendor/chess.js';
import { LINES, pickLine } from '/lines.js';

const $ = (sel) => document.querySelector(sel);
const FILES = 'abcdefgh';
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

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
  color: localStorage.getItem('cb.color') || 'w',
  ws: null,
  wsOk: false,
  polling: false,
  promoResolve: null,
  resignArmed: 0,
  toastTimer: null,
  keepAlive: null,
  cheerKey: null,
  cheer: null,
  hintCooldownUntil: 0,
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
    const err = new Error(data.error || res.statusText || 'request failed');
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

function showScreen(which) {
  $('#home').classList.toggle('active', which === 'home');
  $('#room').classList.toggle('active', which === 'room');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/* ------------------------------------------------------------------- boot */

async function boot() {
  const urlKey = new URLSearchParams(location.search).get('key');
  if (urlKey) {
    localStorage.setItem('cb.pendingKey', urlKey);
    const clean = new URL(location.href);
    clean.searchParams.delete('key');
    history.replaceState(null, '', clean.pathname + clean.search + clean.hash);
  }
  $('#nameInput').value = S.name;
  $('#nameInput').addEventListener('input', () => {
    S.name = $('#nameInput').value;
  });

  $('#createBtn').addEventListener('click', () => guard(() => createRoom()));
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
  $('#resignBtn').addEventListener('click', resign);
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

  await loadMe();
  paintAuth();
  if (!S.me && localStorage.getItem('cb.pendingKey')) {
    $('#homeHint').classList.add('ok');
    $('#homeHint').textContent = 'sign in, and the coach switches on for this device.';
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
        if (err.status === 404) $('#homeHint').textContent = 'that room code is not live any more.';
      }
    } else {
      $('#homeHint').classList.add('ok');
      $('#homeHint').textContent = `put your name in to join room ${deepLink}.`;
    }
  }
  showScreen('home');
}

async function guard(fn) {
  try {
    await fn();
  } catch (err) {
    if (err.status === 401 && S.me) {
      // a session that expired, not a rejected sign-in
      S.me = null;
      paintAuth();
      $('#homeHint').textContent = 'sign in again.';
    } else if (err.status === 404) {
      $('#homeHint').textContent = 'no room with that code.';
    } else {
      $('#homeHint').textContent = err.message;
    }
    toast(err.message);
  }
}

function paintAuth() {
  const signed = !!S.me;
  $('#whoBox').hidden = !signed;
  $('#authBox').hidden = signed;
  if (signed) {
    $('#whoName').textContent = S.me.name;
  } else if (!$('#nameInput').value) {
    $('#nameInput').value = S.name;
  }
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
    return me;
  } catch (err) {
    if (err.data && err.data.needsKey) {
      $('#keyBox').hidden = false;
      $('#homeHint').classList.remove('ok');
      $('#homeHint').textContent = 'this name belongs to the owner. paste the owner key once.';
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
  S.code = null;
  S.room = null;
  S.rev = 0;
  S.selected = null;
  S.targets = [];
  S.hint = null;
  S.hintFor = null;
  history.replaceState(null, '', location.pathname);
  showScreen('home');
  paintAuth();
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
  localStorage.removeItem('cb.name');
  paintAuth();
  showScreen('home');
  history.replaceState(null, '', location.pathname);
  toast('signed out');
}

async function createRoom() {
  await ensureSignedIn();
  const data = await api('POST', '/api/rooms', { color: S.color });
  const st = await api('GET', `/api/rooms/${data.code}`);
  enterRoom(data.code, st);
  toast(`room ${data.code} — share the code`);
}

async function joinFromInput() {
  const code = ($('#codeInput').value || '').trim().toUpperCase();
  if (code.length < 4) {
    $('#homeHint').textContent = 'room codes are 5 characters.';
    return;
  }
  await ensureSignedIn();
  const st = await api('POST', `/api/rooms/${code}/join`, {});
  enterRoom(code, st);
}

function enterRoom(code, state) {
  S.code = code;
  history.replaceState(null, '', `#${code}`);
  $('#codeLabel').textContent = code;
  showScreen('room');
  applyState(state);
  connectSocket();
  startPolling();
}

/* ------------------------------------------------------------------ state */

function applyState(st) {
  if (!st || !st.you) return;
  if (S.room && st.rev < S.rev) return;
  const fenChanged = !S.room || S.room.fen !== st.fen;
  S.room = st;
  S.rev = st.rev;
  if (fenChanged) {
    S.selected = null;
    S.targets = [];
    S.hint = null;
    S.hintFor = null;
    S.resignArmed = 0;
  }
  render();
  // Not only when the position changes: the opponent joining flips waiting ->
  // playing with the same fen, and that is the owner's very first turn.
  maybeHint();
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
        toast('this room is gone');
        S.code = null;
        showScreen('home');
        break;
      }
      if (err.status === 401) {
        S.me = null;
        S.code = null;
        paintAuth();
        showScreen('home');
        toast('sign in again');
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
  renderPlayers(r);
  renderBoard();
  renderMoves(r);
  renderChat(r);
  renderButtons(r);
  renderOverlay(r);
}

function colorName(c) {
  return c === 'w' ? 'white' : 'black';
}

function renderStatus(r) {
  const el = $('#statusLabel');
  el.classList.remove('alert');
  if (r.status === 'waiting') {
    el.textContent = 'waiting for an opponent';
    return;
  }
  if (r.status === 'playing') {
    const mine = r.you.color === r.turn;
    if (r.you.color === 'spectator') {
      el.innerHTML = `<strong>${colorName(r.turn)}</strong> to move`;
      return;
    }
    el.innerHTML = mine ? '<strong>your move</strong>' : `${colorName(r.turn)} to move`;
    if (r.check) {
      el.classList.add('alert');
      el.innerHTML += mine ? ' · you are in check' : ' · check';
    }
    return;
  }
  const res = r.result || {};
  if (r.status === 'resigned') {
    el.textContent = res.winner === r.you.color ? 'they resigned — you win' : 'resigned';
  } else if (res.winner) {
    el.textContent = `${r.status} — ${colorName(res.winner)} wins`;
  } else {
    el.textContent = `${res.reason || r.status} — draw`;
  }
  el.classList.add('alert');
}

function renderPlayers(r) {
  const me = r.you.color === 'b' ? 'b' : 'w';
  const opp = me === 'w' ? 'b' : 'w';
  const flip = r.you.color === 'b';
  const bottomColor = flip ? 'b' : 'w';
  const topColor = flip ? 'w' : 'b';
  fillCard($('#bottomPlayer'), r, bottomColor, r.you.color === bottomColor);
  fillCard($('#topPlayer'), r, topColor, r.you.color === topColor);
  void me;
  void opp;
}

function fillCard(el, r, color, isMe) {
  const p = r.players[color];
  el.querySelector('.pname').textContent = p ? p.name : 'waiting…';
  el.classList.toggle('online', !!(p && p.online));
  el.classList.toggle('turn', r.status === 'playing' && r.turn === color);
  const tags = [colorName(color)];
  if (isMe) tags.push('you');
  if (r.status === 'playing' && r.turn === color) tags.push('to move');
  el.querySelector('.ptag').textContent = tags.join(' · ');
}

function renderBoard() {
  const r = S.room;
  if (!r) return;
  const boardEl = $('#board');
  const chess = new Chess(r.fen);
  const grid = chess.board();
  const flip = r.you.color === 'b';
  const myColor = r.you.color;
  const targets = new Map(S.targets.map((t) => [t.to, t]));
  const hint = S.hint && S.hintFor === r.fen ? S.hint : null;

  const rows = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const frag = document.createDocumentFragment();
  for (const row of rows) {
    for (const col of cols) {
      const name = FILES[col] + (8 - row);
      const sq = grid[row][col];
      const cell = document.createElement('div');
      cell.className = `sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
      cell.dataset.sq = name;
      if (r.lastMove && (r.lastMove.from === name || r.lastMove.to === name)) cell.classList.add('last');
      if (S.selected === name) cell.classList.add('sel');
      if (targets.has(name)) {
        cell.classList.add('target');
        if (sq) cell.classList.add('capture');
      }
      if (r.check && sq && sq.type === 'k' && sq.color === r.turn) cell.classList.add('check');
      if (hint && hint.from === name) cell.classList.add('coach-from');
      if (hint && hint.to === name) cell.classList.add('coach-to');
      if (sq && sq.color === myColor && r.status === 'playing') cell.classList.add('mine');
      if (sq) {
        const piece = document.createElement('span');
        piece.className = `piece ${sq.color}`;
        piece.textContent = GLYPH[sq.type];
        cell.appendChild(piece);
      }
      frag.appendChild(cell);
    }
  }
  boardEl.replaceChildren(frag);

  const svg = $('#arrows');
  svg.replaceChildren();
  if (hint) {
    const a = center(hint.from, flip);
    const b = center(hint.to, flip);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', a.x);
    line.setAttribute('y1', a.y);
    line.setAttribute('x2', b.x);
    line.setAttribute('y2', b.y);
    svg.appendChild(line);
  }

  const tip = $('#coachTip');
  if (hint && S.coach) {
    const score = hint.score;
    let suffix = '';
    if (hint.mateIn) suffix = ` · mate in ${Math.abs(hint.mateIn)}`;
    else if (typeof score === 'number') suffix = ` · ${score > 0 ? '+' : ''}${(score / 100).toFixed(1)}`;
    tip.textContent = `✦ ${hint.san}${suffix}`;
    tip.hidden = false;
  } else {
    tip.textContent = '';
    tip.hidden = true;
  }
}

function center(square, flip) {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]);
  const col = flip ? 7 - file : file;
  const row = flip ? rank - 1 : 8 - rank;
  return { x: col + 0.5, y: row + 0.5 };
}

function renderMoves(r) {
  const el = $('#moveList');
  if (!r.moves.length) {
    el.innerHTML = '<div class="empty">no moves yet</div>';
    return;
  }
  const rows = [];
  for (let i = 0; i < r.moves.length; i += 2) {
    const n = i / 2 + 1;
    const w = r.moves[i];
    const b = r.moves[i + 1];
    rows.push(
      `<div class="num">${n}</div><div class="san${i === r.moves.length - 1 ? ' latest' : ''}">${w.san}</div><div class="san${
        i + 1 === r.moves.length - 1 ? ' latest' : ''
      }">${b ? b.san : ''}</div>`
    );
  }
  el.innerHTML = rows.join('');
  el.scrollTop = el.scrollHeight;
}

function renderChat(r) {
  const el = $('#chatLog');
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  el.replaceChildren();
  for (const m of r.chat) {
    if (m.system) {
      const d = document.createElement('div');
      d.className = 'sys';
      d.textContent = m.text;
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

function renderButtons(r) {
  const seat = r.you.color === 'w' || r.you.color === 'b';
  const over = ['checkmate', 'stalemate', 'draw', 'resigned'].includes(r.status);
  const resignBtn = $('#resignBtn');
  resignBtn.hidden = !seat || !(r.status === 'playing' || r.status === 'waiting');
  resignBtn.textContent = S.resignArmed ? 'tap again to resign' : 'resign';
  const rematch = $('#rematchBtn');
  rematch.hidden = !seat || !over;
  rematch.disabled = !!(r.rematch && r.rematch[r.you.color]);
  rematch.textContent = r.rematch && r.rematch[r.you.color] ? 'waiting for them…' : 'rematch';
}

function cheerKind(r) {
  const res = r.result || {};
  const mine = r.you.color;
  if (mine !== 'w' && mine !== 'b') return 'spectator';
  const iWon = res.winner && res.winner === mine;
  const iLost = res.winner && res.winner !== mine;
  const owner = !!r.you.coach;
  if (!res.winner) return owner ? 'ownerDraw' : 'friendDraw';
  if (iWon) {
    if (!owner) return 'friendWin';
    const plies = r.moves.length;
    if (plies <= 16) return 'ownerWinFast';
    if (plies >= 70) return 'ownerWinLong';
    return 'ownerWin';
  }
  void iLost;
  return owner ? 'ownerLoss' : 'friendLoss';
}

function cheerFor(r) {
  const kind = cheerKind(r);
  const key = `${r.code}:${r.moves.length}:${r.status}:${kind}`;
  if (S.cheerKey !== key) {
    S.cheerKey = key;
    S.cheer = pickLine(kind);
  }
  return S.cheer;
}

function renderOverlay(r) {
  const el = $('#boardOverlay');
  if (r.status === 'waiting') {
    el.innerHTML = `<div><div class="big">share the code</div>${r.code}<br><span style="color:#8b93a7;font-size:13px">they open this site, type the code, and the game starts</span></div>`;
    el.hidden = false;
    return;
  }
  if (r.status === 'playing') {
    el.hidden = true;
    return;
  }
  const res = r.result || {};
  let title = 'game over';
  let sub = '';
  if (r.status === 'checkmate') {
    title = 'checkmate';
    sub = `${colorName(res.winner)} wins`;
  } else if (r.status === 'resigned') {
    title = 'resignation';
    sub = `${colorName(res.winner)} wins`;
  } else if (r.status === 'stalemate') {
    title = 'stalemate';
    sub = 'nobody can move — draw';
  } else {
    title = 'draw';
    sub = res.reason || '';
  }
  const cheer = cheerFor(r);
  const seated = r.you.color === 'w' || r.you.color === 'b';
  const asked = !!(r.rematch && r.rematch[r.you.color]);
  el.innerHTML = `<div class="overlay-inner">
    <div class="big">${title}</div>
    <div class="verdict">${sub}</div>
    <p class="cheer" dir="rtl">${cheer}</p>
    <div class="overlay-actions">
      ${
        seated
          ? `<button class="btn primary" id="overlayRematch" type="button"${asked ? ' disabled' : ''}>${
              asked ? 'waiting for them…' : 'rematch'
            }</button>`
          : ''
      }
    </div>
  </div>`;
  el.hidden = false;
  const again = $('#overlayRematch');
  if (again) again.addEventListener('click', () => rematch());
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
    if (err.status === 409 || err.status === 400) await refresh();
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
      btn.textContent = GLYPH[p];
      btn.style.color = color === 'w' ? '#fbfaf7' : '#23201c';
      btn.addEventListener('click', () => {
        box.hidden = true;
        resolve(p);
      });
      row.appendChild(btn);
    }
    box.hidden = false;
  });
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
    toast('rematch offered');
  } catch (err) {
    toast(err.message);
  }
}

async function copyLink() {
  const link = `${location.origin}/#${S.code}`;
  try {
    await navigator.clipboard.writeText(link);
    toast('link copied');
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
  toast(S.coach ? 'coach on' : 'coach off');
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

boot();

// handy for debugging from the console
window.__cb = S;
