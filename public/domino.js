// الدومينو على الموقع: غرفة زي غرفة الشطرنج، بس الحجر بدل البورد.
//
// The server owns the game: it deals, it decides what is legal, it draws from
// the boneyard and it counts the round. This file draws what the server says and
// sends back what the player taps. The opponent's tiles are never in the state
// until the round is over, so there is nothing here to peek at.
import { t, getLang, applyLang } from '/i18n.js';

const PIPS = {
  0: [],
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

const D = {
  state: null,
  selected: null,
  hint: null,
  hintFor: null,
  lastRev: -1,
  bridge: { apply: null, toast: null },
  mounted: false,
};

const $ = (sel) => document.querySelector(sel);

function esc(text) {
  return String(text === null || text === undefined ? '' : text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'request failed');
  return data;
}

export function wireDomino(bridge) {
  D.bridge = bridge;
}

/* ------------------------------------------------------------------- tiles */

/** One domino: two halves of pips, upright in the hand, flat in the line. */
export function tileHtml(tile, { flat = false, cls = '' } = {}) {
  const half = (n) => {
    const on = PIPS[n] || [];
    let cells = '';
    for (let i = 1; i <= 9; i++) cells += `<i class="${on.includes(i) ? 'on' : ''}"></i>`;
    return `<b class="dt-half">${cells}</b>`;
  };
  return `<span class="dt${flat ? ' flat' : ''}${cls ? ' ' + cls : ''}">${half(tile[0])}${half(tile[1])}</span>`;
}

function endsLabel(state) {
  const ends = state.ends;
  if (!ends) return '';
  return `<span class="d-end"><b>${ends.left}</b>${esc(t('dm.left'))}</span><span class="d-end"><b>${ends.right}</b>${esc(t('dm.right'))}</span>`;
}

/* ------------------------------------------------------------------ screen */

export function mountDominoTab() {
  const host = $('#dominoRoot');
  if (!host || D.mounted) return;
  D.mounted = true;
  host.innerHTML = `
    <div class="card">
      <h2 class="card-title" data-i18n="dm.title">دومينو</h2>
      <p class="card-sub" data-i18n="dm.sub"></p>
      <p class="d-rules" data-i18n="dm.rules"></p>
      <button id="dCreate" class="btn primary wide" type="button" data-i18n="dm.create"></button>
      <div class="bot-row">
        <span class="theme-label" data-i18n="dm.botPlay"></span>
        <div class="seg" id="dBotSeg" role="group" data-i18n-aria="dm.botPlay">
          <button type="button" class="seg-btn" data-dbot="easy" data-i18n="bot.easy"></button>
          <button type="button" class="seg-btn" data-dbot="medium" data-i18n="bot.medium"></button>
          <button type="button" class="seg-btn" data-dbot="strong" data-i18n="bot.strong"></button>
        </div>
      </div>
      <div class="divider"><span data-i18n="dm.joinLabel"></span></div>
      <div class="join-row">
        <input id="dCodeInput" class="code-input" maxlength="6" data-i18n-ph="dm.code" autocapitalize="characters" autocomplete="off" spellcheck="false" />
        <button id="dJoin" class="btn" type="button" data-i18n="dm.join"></button>
      </div>
      <p class="hint" id="dHint"></p>
    </div>`;
  applyLang(host);
  $('#dCreate').addEventListener('click', () => openRoom());
  $('#dBotSeg').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-dbot]');
    if (!btn) return;
    openBotRoom(btn.dataset.dbot);
  });
  $('#dJoin').addEventListener('click', () => joinRoom());
  $('#dCodeInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') joinRoom();
  });
}

async function openRoom() {
  const hint = $('#dHint');
  try {
    const data = await api('POST', '/api/rooms', { game: 'domino' });
    const state = await api('GET', `/api/rooms/${data.code}`);
    D.bridge.apply(state);
    if (D.bridge.toast) D.bridge.toast(t('toast.roomCreated', { code: data.code }));
  } catch (err) {
    if (hint) hint.textContent = err.message;
  }
}

/** A room with the computer in the other chair: same table, no code to send. */
async function openBotRoom(level) {
  const hint = $('#dHint');
  try {
    const data = await api('POST', '/api/rooms', { game: 'domino', bot: level });
    const state = await api('GET', `/api/rooms/${data.code}`);
    D.bridge.apply(state);
    if (D.bridge.toast) D.bridge.toast(t('dm.botStarted', { level: t(`bot.${level}`) }));
  } catch (err) {
    if (hint) hint.textContent = err.message;
  }
}

async function joinRoom() {
  const box = $('#dCodeInput');
  const hint = $('#dHint');
  const code = String((box && box.value) || '').trim().toUpperCase();
  if (!code) return;
  try {
    const state = await api('POST', `/api/rooms/${code}/join`, {});
    if (state.game !== 'domino') {
      if (hint) hint.textContent = t('dm.notDomino');
      return;
    }
    D.bridge.apply(state);
  } catch (err) {
    if (hint) hint.textContent = err.message;
  }
}

/* ------------------------------------------------------------------ render */

/** Called by app.js for every domino state, from the socket or the poller. */
export function dominoApply(state) {
  if (!state || state.game !== 'domino') return;
  if (typeof state.rev === 'number' && state.rev < D.lastRev) return;
  D.lastRev = typeof state.rev === 'number' ? state.rev : D.lastRev;
  const fresh = !D.state || D.state.rev !== state.rev;
  const turnChanged = !D.state || D.state.turn !== state.turn;
  D.state = state;
  if (fresh && turnChanged) {
    D.selected = null;
    D.hint = null;
    D.hintFor = null;
  }
  paint();
  maybeHint();
}

function seatName(state, seat) {
  const player = state.players && state.players[seat];
  if (!player) return '—';
  return player.nameKey ? t(player.nameKey) : player.name;
}

function mine(state) {
  return state.you && (state.you.color === 'w' || state.you.color === 'b');
}

function paint() {
  const state = D.state;
  const screen = $('#domino');
  if (!state || !screen) return;
  $('#dCode').textContent = state.code;
  const seat = state.you ? state.you.color : 'spectator';
  const foeSeat = seat === 'w' ? 'b' : 'w';
  const roundOver = state.roundStatus && state.roundStatus !== 'playing';
  const waiting = state.status === 'waiting';

  $('#dRound').textContent = t('dm.round', { n: state.round });
  $('#dTarget').textContent = t('dm.target', { n: state.target });
  $('#dScoreMe').textContent = String(state.scores[seat] || 0);
  $('#dScoreFoe').textContent = String(state.scores[foeSeat] || 0);

  $('#dMeName').textContent = mine(state) ? t('dm.you') : '—';
  $('#dMeTiles').textContent = state.hand ? t('dm.tiles', { n: state.hand.length }) : '';
  $('#dFoeName').textContent = mine(state) ? seatName(state, foeSeat) : '—';
  $('#dFoeTiles').textContent = t('dm.tiles', { n: state.foeCount || 0 });
  $('#dFoePips').textContent = state.foePips !== null && state.foePips !== undefined ? t('dm.pips', { n: state.foePips }) : '';

  // the line on the table
  const line = $('#dLine');
  if (!state.board || !state.board.length) {
    line.innerHTML = `<p class="d-empty">${esc(waiting ? t('dm.waiting') : t('dm.firstTile'))}</p>`;
  } else {
    line.innerHTML = state.board
      .map((tile, i) => {
        const isDouble = tile.a === tile.b;
        const edge = i === 0 ? ' start' : i === state.board.length - 1 ? ' finish' : '';
        return `<span class="d-placed${isDouble ? ' cross' : ''}${edge}">${tileHtml([tile.a, tile.b], { flat: true })}</span>`;
      })
      .join('');
  }
  $('#dEnds').innerHTML = endsLabel(state);
  const pile = $('#dBoneyard');
  if (pile) pile.textContent = state.boneyard === undefined || state.boneyard === null ? '' : t('dm.boneyard', { n: state.boneyard });
  const mePips = $('#dMePips');
  if (mePips) mePips.textContent = state.myPips ? t('dm.pips', { n: state.myPips }) : '';

  // my hand
  const hand = $('#dHand');
  const legal = state.legal || [];
  hand.innerHTML = (state.hand || [])
    .map((tile) => {
      const id = `${Math.min(tile[0], tile[1])}-${Math.max(tile[0], tile[1])}`;
      const options = legal.filter((m) => (m.tile[0] === tile[0] && m.tile[1] === tile[1]) || (m.tile[0] === tile[1] && m.tile[1] === tile[0]));
      const playable = options.length > 0 && !roundOver && state.turn === seat;
      const on = D.selected && D.selected === id;
      return `<button type="button" class="d-tile${playable ? ' can' : ''}${on ? ' on' : ''}" data-tile="${id}" ${playable ? '' : 'disabled'} aria-label="${esc(id)}">${tileHtml(tile)}</button>`;
    })
    .join('');

  // where does the chosen tile go
  const pick = $('#dPick');
  const chosen = D.selected ? legal.filter((m) => `${Math.min(m.tile[0], m.tile[1])}-${Math.max(m.tile[0], m.tile[1])}` === D.selected) : [];
  if (chosen.length > 1) {
    pick.hidden = false;
    pick.innerHTML =
      `<span class="d-pick-label">${esc(t('dm.pickEnd'))}</span>` +
      chosen
        .map((m) => {
          const value = m.end === 'l' ? state.ends.left : state.ends.right;
          return `<button type="button" class="btn tiny" data-end="${m.end}">${esc(t(m.end === 'l' ? 'dm.left' : 'dm.right'))} · ${value}</button>`;
        })
        .join('');
  } else {
    pick.hidden = true;
    pick.innerHTML = '';
  }

  // the line under the hand: whose turn, and what just happened
  const say = $('#dSay');
  const events = (state.log || []).filter((entry) => entry.draw || entry.pass);
  const lastEvent = events.slice(-1)[0];
  const opening = !state.board || !state.board.length ? state.openingTile : null;
  let text = '';
  if (waiting) text = t('dm.needTwo');
  else if (roundOver) text = roundText(state);
  else if (opening && state.turn === seat) text = t('dm.mustOpen', { tile: `${opening[0]}-${opening[1]}` });
  else if (opening) text = t('dm.theyOpen', { name: seatName(state, foeSeat) });
  else if (state.turn === seat) text = t('dm.yourTurn');
  else text = t('dm.theirTurn', { name: seatName(state, foeSeat) });
  if (!roundOver && !waiting && lastEvent) {
    const who = lastEvent.seat === seat ? t('dm.you') : seatName(state, lastEvent.seat);
    text += ` · ${lastEvent.draw ? t('dm.drew', { name: who, n: lastEvent.draw }) : t('dm.passed', { name: who })}`;
  }
  say.textContent = text;
  const status = $('#dStatus');
  if (status) {
    status.textContent = waiting
      ? t('dm.waiting')
      : roundOver
        ? t(state.roundStatus === 'matchOver' ? 'dm.matchDone' : 'dm.roundDone')
        : state.turn === seat
          ? t('dm.yourTurn')
          : t('dm.theirTurn', { name: seatName(state, foeSeat) });
  }

  const next = $('#dNextRound');
  next.hidden = !roundOver || !mine(state);
  next.textContent = state.roundStatus === 'matchOver' ? t('dm.newMatch') : t('dm.nextRound');

  const tip = $('#dTip');
  if (D.hint && state.turn === seat && !roundOver) {
    tip.hidden = false;
    tip.innerHTML = `<span class="d-tip-label">${esc(t('dm.coach'))}</span><b>${D.hint.tile[0]}-${D.hint.tile[1]}</b> ${esc(t(D.hint.end === 'l' ? 'dm.left' : 'dm.right'))} · ${esc(hintFacts(D.hint))}`;
  } else {
    tip.hidden = true;
  }
  paintChat(state);
}

function hintFacts(hint) {
  const bits = [];
  if (hint.finishes) bits.push(t('dm.hintFinishes'));
  else if (hint.blocks) bits.push(t('dm.hintBlocks'));
  else if (hint.keeps) bits.push(t('dm.hintKeeps'));
  if (hint.foeMoves === 0) bits.push(t('dm.hintFoeStuck'));
  return bits.join(' · ') || t('dm.hintQuiet');
}

function roundText(state) {
  const result = state.result || {};
  const seat = state.you ? state.you.color : 'w';
  if (state.roundStatus === 'matchOver') {
    return result.winner === seat ? t('dm.matchWon') : result.winner ? t('dm.matchLost', { name: seatName(state, result.winner) }) : t('dm.matchDraw');
  }
  if (!result.winner) return t('dm.roundBlocked');
  if (result.winner === seat) return t('dm.roundWon', { n: result.points });
  return t('dm.roundLost', { name: seatName(state, result.winner), n: result.points });
}

/* ---------------------------------------------------------------- actions */

async function send(body) {
  const state = D.state;
  if (!state) return;
  try {
    const next = await api('POST', `/api/rooms/${state.code}/domino`, body);
    D.selected = null;
    D.bridge.apply(next);
  } catch (err) {
    if (D.bridge.toast) D.bridge.toast(err.message);
  }
}

function playTile(tileId, end) {
  const [a, b] = String(tileId).split('-').map(Number);
  send({ tile: [a, b], end });
}

async function maybeHint() {
  const state = D.state;
  if (!state || !state.you || !state.you.coach) return;
  const seat = state.you.color;
  if (state.status !== 'playing' || state.roundStatus !== 'playing') return;
  if (state.turn !== seat) return;
  const key = `${state.code}:${state.rev}`;
  if (D.hintFor === key) return;
  D.hintFor = key;
  try {
    const data = await api('POST', `/api/rooms/${state.code}/hint`, {});
    if (D.state && D.state.rev === state.rev && data && data.tile) {
      D.hint = data.tile;
      paint();
    }
  } catch {
    /* no coach for this account, or not his turn: nothing to show */
  }
}

function wireScreen() {
  const screen = $('#domino');
  if (!screen || screen.dataset.wired) return;
  screen.dataset.wired = '1';

  $('#dLeave').addEventListener('click', () => {
    D.state = null;
    D.selected = null;
    D.hint = null;
    D.lastRev = -1;
    history.replaceState(null, '', location.pathname);
    if (D.bridge.leave) D.bridge.leave();
  });

  $('#dHand').addEventListener('click', (event) => {
    const btn = event.target.closest('.d-tile');
    if (!btn || btn.disabled) return;
    const id = btn.dataset.tile;
    const state = D.state;
    const options = (state.legal || []).filter((m) => `${Math.min(m.tile[0], m.tile[1])}-${Math.max(m.tile[0], m.tile[1])}` === id);
    if (!options.length) return;
    if (options.length === 1) {
      playTile(id, options[0].end);
      return;
    }
    D.selected = D.selected === id ? null : id;
    paint();
  });

  $('#dPick').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-end]');
    if (!btn || !D.selected) return;
    playTile(D.selected, btn.dataset.end);
  });

  $('#dNextRound').addEventListener('click', () => send({ next: true }));

  $('#dChatForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('#dChatInput');
    const text = String(input.value || '').trim();
    if (!text || !D.state) return;
    input.value = '';
    try {
      await api('POST', `/api/rooms/${D.state.code}/chat`, { text });
    } catch {
      /* the next state brings the chat back anyway */
    }
  });
}

/** Everything the language or the look changes: the page is drawn by hand. */
export function repaintDomino() {
  const host = $('#dominoRoot');
  if (host) applyLang(host);
  if (D.state) paint();
}

/** The chat log, drawn from the state like everything else. */
function paintChat(state) {
  const log = $('#dChatLog');
  if (!log) return;
  log.innerHTML = (state.chat || [])
    .map((line) => {
      const who = line.system ? '' : `${esc(line.name || '')}: `;
      const text = line.key ? esc(t(line.key, line.vars || {})) : esc(line.text || '');
      return `<p class="chat-line${line.system ? ' system' : ''}">${who}${text}</p>`;
    })
    .join('');
  log.scrollTop = log.scrollHeight;
}

export function enterDominoScreen() {
  wireScreen();
}

export const DOMINO_TEST = { D, tileHtml, paint };
