// تحليل — the analysis page.
//
// He brings a finished game (a pasted PGN, or his own chess.com games through
// chess.com's public read API), Stockfish runs here in his browser over every
// position, and the page turns that into four things: a grade for every move,
// his accuracy, the habits that keep showing up across the games he brings, and
// a training mode that asks him for a move and a reason before it says anything.
//
// Nothing here suggests a move while a game is being played. It only reads
// games that are already over, which is what chess.com's fair-play rules allow.
import { Chess } from '/vendor/chess.js';
import { t, getLang, applyLang, timesInGames } from '/i18n.js';
import { createBrowserEngine } from '/analysis-engine.js';
import { createBoard } from '/analysis-board.js';
import {
  parsePgn,
  buildReport,
  sanFor,
  trainingDeck,
  gameSummary,
  acrossGames,
  deckAcross,
  adviceFor,
  pawns,
  BANDS,
} from '/analysis-core.js';

const STORE_KEY = 'cb.analysis.games';
const USER_KEY = 'cb.analysis.user';
const MAX_GAMES = 10;
// How deep the engine looks on each position. Deeper is slower and a
// little more honest; the quick pass is what most visits should use.
const SPEEDS = { quick: 11, deep: 15 };

const A = {
  mounted: false,
  source: 'pgn',
  engine: null,
  running: false,
  report: null,
  game: null,
  color: 'w',
  deck: [],
  at: 0,
  position: null,
  revealed: false,
  board: null,
  games: [],
  speed: 'quick',
};

const $ = (sel) => document.querySelector(sel);

function esc(text) {
  return String(text === null || text === undefined ? '' : text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

/* --------------------------------------------------------------- the store */

function loadGames() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, MAX_GAMES) : [];
  } catch {
    return [];
  }
}

function saveGames(list) {
  A.games = list.slice(0, MAX_GAMES);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(A.games));
  } catch {
    /* private mode: the history just does not survive a reload */
  }
}

function remember(summary) {
  const list = A.games.filter((g) => !(summary.id && g.id === summary.id));
  list.unshift(summary);
  saveGames(list);
}

/* ------------------------------------------------------------------ markup */

function markup() {
  return `
  <section class="card an-card">
    <h2 class="card-title" data-i18n="an.title">تحليل مباراة</h2>
    <p class="card-sub" data-i18n="an.sub"></p>
    <div class="seg an-src" role="group" data-i18n-aria="an.title">
      <button type="button" class="seg-btn active" data-src="pgn" data-i18n="an.srcPgn">PGN</button>
      <button type="button" class="seg-btn" data-src="chesscom" data-i18n="an.srcChess">chess.com</button>
    </div>

    <div class="an-pane" data-pane="pgn">
      <label class="field">
        <span data-i18n="an.pgnLabel"></span>
        <textarea id="anPgn" class="an-pgn" rows="5" spellcheck="false" data-i18n-ph="an.pgnPh"></textarea>
      </label>
      <button type="button" class="btn primary wide" id="anGo" data-i18n="an.analyse"></button>
    </div>

    <div class="an-pane" data-pane="chesscom" hidden>
      <label class="field">
        <span data-i18n="an.userLabel"></span>
        <input id="anUser" maxlength="40" autocomplete="off" spellcheck="false" dir="ltr" placeholder="leo28_11" />
      </label>
      <button type="button" class="btn wide" id="anFetch" data-i18n="an.fetch"></button>
      <div class="an-games" id="anGames"></div>
      <label class="field an-link">
        <span data-i18n="an.linkLabel"></span>
        <input id="anLink" maxlength="200" autocomplete="off" spellcheck="false" dir="ltr" data-i18n-ph="an.linkPh" />
      </label>
      <button type="button" class="btn wide" id="anLinkGo" data-i18n="an.linkBtn"></button>
    </div>
    <p class="hint an-hint" id="anHint"></p>
  </section>

  <section class="card an-card" id="anProgress" hidden>
    <div class="an-progress-head">
      <span id="anProgressText" class="an-progress-text"></span>
      <span id="anProgressPct" class="an-progress-pct"></span>
    </div>
    <div class="an-bar"><i id="anBar"></i></div>
    <p class="hint" data-i18n="an.engineNote"></p>
  </section>

  <section class="card an-card" id="anSummary" hidden></section>

  <section class="card an-card" id="anTrain" hidden>
    <h2 class="card-title" data-i18n="an.training.title">فكر معايا</h2>
    <p class="card-sub" data-i18n="an.training.sub"></p>
    <div class="an-train-head">
      <span id="anTrainCount" class="an-chip"></span>
      <span id="anTrainKind" class="an-chip soft"></span>
    </div>
    <div class="an-board-wrap"><div id="anBoard"></div></div>
    <p class="an-prompt" id="anPrompt"></p>
    <label class="field">
      <span data-i18n="an.training.moveLabel"></span>
      <input id="anMove" maxlength="12" autocomplete="off" spellcheck="false" dir="auto" data-i18n-ph="an.training.movePh" />
    </label>
    <label class="field">
      <span data-i18n="an.training.whyLabel"></span>
      <input id="anWhy" maxlength="200" autocomplete="off" data-i18n-ph="an.training.whyPh" />
    </label>
    <button type="button" class="btn primary wide" id="anReveal" data-i18n="an.training.answer"></button>
    <div class="an-say" id="anSay" hidden></div>
    <button type="button" class="btn wide" id="anNext" data-i18n="an.training.next" hidden></button>
  </section>
  `;
}

/* -------------------------------------------------------------------- mount */

export function mountAnalysis() {
  const host = $('#analysisRoot');
  if (!host) return;
  if (!A.mounted) {
    host.innerHTML = markup();
    A.mounted = true;
    A.games = loadGames();
    const userInput = $('#anUser');
    if (userInput) userInput.value = localStorage.getItem(USER_KEY) || 'leo28_11';
    wire(host);
    applyLang(host);
  }
  paintSummary();
}

function wire(host) {
  host.querySelector('.an-src').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-src]');
    if (!btn) return;
    A.source = btn.dataset.src;
    for (const b of host.querySelectorAll('.an-src .seg-btn')) b.classList.toggle('active', b === btn);
    for (const pane of host.querySelectorAll('.an-pane')) pane.hidden = pane.dataset.pane !== A.source;
  });

  $('#anGo').addEventListener('click', () => {
    const pgn = $('#anPgn').value.trim();
    if (!pgn) return hint('an.noPgn');
    startFromPgn(pgn, { label: t('an.pasted') });
  });

  $('#anFetch').addEventListener('click', () => fetchRecent(false));
  $('#anLinkGo').addEventListener('click', () => fetchRecent(true));
  $('#anUser').addEventListener('change', () => {
    try {
      localStorage.setItem(USER_KEY, $('#anUser').value.trim());
    } catch {
      /* private mode */
    }
  });

  $('#anReveal').addEventListener('click', revealAnswer);
  $('#anNext').addEventListener('click', () => stepDeck(1));
  $('#anMove').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      revealAnswer();
    }
  });
}

function hint(key, vars) {
  const box = $('#anHint');
  if (!box) return;
  box.textContent = key ? t(key, vars) : '';
}

/* ------------------------------------------------------------- chess.com API */

async function fetchRecent(fromLink) {
  const user = ($('#anUser').value || '').trim();
  if (!user) {
    hint('an.needName');
    return;
  }
  hint('an.loading');
  const listBox = $('#anGames');
  listBox.textContent = '';
  try {
    const res = await fetch(`/api/chesscom/recent?user=${encodeURIComponent(user)}&limit=30`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      hint(res.status === 404 ? 'an.noUser' : 'an.failed');
      return;
    }
    const games = data.games || [];
    if (!games.length) {
      hint('an.noGames');
      return;
    }
    if (fromLink) {
      const id = linkId($('#anLink').value);
      const match = games.find((g) => g.id && g.id === id);
      if (!match) {
        hint('an.notFound', { n: games.length, user });
        return;
      }
      hint('');
      startFromPgn(match.pgn, metaFor(match, user));
      return;
    }
    hint('');
    renderGames(games, user);
  } catch {
    hint('an.failed');
  }
}

function linkId(text) {
  const m = /(?:game\/(?:live|daily)\/)?(\d{6,})/.exec(String(text || ''));
  return m ? m[1] : null;
}

function metaFor(game, user) {
  const me = [game.white, game.black].find((side) => side && String(side.username).toLowerCase() === String(user).toLowerCase());
  const foe = me === game.white ? game.black : game.white;
  return {
    id: game.id,
    url: game.url,
    label: `${game.white.username} – ${game.black.username}`,
    foe: foe ? foe.username : '',
    date: game.endTime ? new Date(game.endTime * 1000) : null,
    accuracyFromSite: game.accuracies && me ? game.accuracies[me === game.white ? 'white' : 'black'] : null,
    me: me ? me.username : null,
  };
}

function renderGames(games, user) {
  const box = $('#anGames');
  box.textContent = '';
  box.append(el('div', 'an-games-head', esc(t('an.recent'))));
  for (const game of games.slice(0, 12)) {
    const meta = metaFor(game, user);
    const mine = game.white && String(game.white.username).toLowerCase() === user.toLowerCase() ? game.white : game.black;
    const foe = mine === game.white ? game.black : game.white;
    const outcome = mine && mine.result === 'win' ? 'win' : mine && ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'].includes(mine.result) ? 'draw' : 'loss';
    const row = el('button', 'an-game');
    row.type = 'button';
    const bits = [game.timeClass, foe && foe.rating ? String(foe.rating) : '', shortDate(game.endTime)].filter(Boolean);
    row.innerHTML = `
      <span class="an-game-foe">${esc(foe ? foe.username : '—')}</span>
      <span class="an-game-res ${outcome}">${esc(t(`an.res.${outcome}`))}</span>
      <span class="an-game-meta">${esc(bits.join(' · '))}</span>`;
    row.addEventListener('click', () => startFromPgn(game.pgn, metaFor(game, user)));
    box.append(row);
  }
}

function shortDate(seconds) {
  if (!seconds) return '';
  const d = new Date(seconds * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/* ---------------------------------------------------------------- the run */

function engine() {
  if (!A.engine) A.engine = createBrowserEngine();
  return A.engine;
}

function startFromPgn(pgn, meta) {
  if (A.running) return;
  const parsed = parsePgn(Chess, pgn);
  if (!parsed.ok) {
    hint('an.noPgn');
    return;
  }
  hint('');
  run(parsed, meta || {});
}

async function run(parsed, meta) {
  A.running = true;
  const depth = SPEEDS[A.speed] || SPEEDS.quick;
  const progress = $('#anProgress');
  progress.hidden = false;
  $('#anSummary').hidden = true;
  $('#anTrain').hidden = true;
  const total = parsed.plies.length + 1;
  const bar = $('#anBar');
  const text = $('#anProgressText');
  const pct = $('#anProgressPct');
  const paint = (done) => {
    const share = Math.round((done / total) * 100);
    bar.style.width = `${share}%`;
    pct.textContent = `${share}%`;
    text.textContent = done >= total ? t('an.finishing') : t('an.working', { n: done, total });
  };
  paint(0);
  const evals = [];
  try {
    for (let i = 0; i < total; i++) {
      const fen = i < parsed.plies.length ? parsed.plies[i].fenBefore : parsed.plies[parsed.plies.length - 1].fenAfter;
      const probe = new Chess(fen);
      if (probe.isGameOver()) {
        evals.push({ cp: null, mate: probe.isCheckmate() ? 0 : null, bestUci: null, bestSan: null, depth: 0 });
      } else {
        const answer = await engine().search(fen, { depth });
        evals.push({
          cp: answer && answer.cp !== undefined ? answer.cp : null,
          mate: answer ? answer.mate : null,
          bestUci: answer ? answer.bestUci : null,
          bestSan: answer && answer.bestUci ? sanFor(Chess, fen, answer.bestUci) : null,
          depth: answer ? answer.depth : 0,
        });
      }
      paint(i + 1);
    }
  } catch (err) {
    progress.hidden = true;
    hint('an.engineFailed');
    A.running = false;
    return;
  }
  const report = buildReport({ plies: parsed.plies, evals });
  A.report = report;
  A.game = { meta, headers: parsed.headers, plies: parsed.plies };
  A.color = pickColor(parsed.headers, meta);
  rememberCurrent();
  A.deck = deckAcross(A.games);
  progress.hidden = true;
  A.running = false;
  paintSummary();
  $('#anSummary').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

/** Keep the game on screen in the stored list, for the side he is reading. */
function rememberCurrent() {
  if (!A.report || !A.game) return;
  const meta = A.game.meta || {};
  const headers = A.game.headers || {};
  const summary = gameSummary({
    id: meta.id,
    url: meta.url,
    label: meta.label || `${headers.White || '?'} - ${headers.Black || '?'}`,
    date: meta.date ? new Date(meta.date).toISOString() : headers.Date || null,
    color: A.color,
    report: A.report,
    headers,
    accuracyFromSite: meta.accuracyFromSite,
  });
  remember(summary);
}

/** Whose game is it? The name on chess.com if we have it, otherwise white. */
function pickColor(headers, meta) {
  const me = meta && meta.me ? String(meta.me).toLowerCase() : null;
  if (me) {
    if (headers.White && String(headers.White).toLowerCase() === me) return 'w';
    if (headers.Black && String(headers.Black).toLowerCase() === me) return 'b';
  }
  return 'w';
}

/* -------------------------------------------------------------- the summary */

function paintSummary() {
  const box = $('#anSummary');
  if (!box) return;
  if (!A.report) {
    const stored = acrossGames(A.games);
    if (!stored.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.innerHTML = '';
    box.append(patternsCard(stored));
    return;
  }
  box.hidden = false;
  box.innerHTML = '';
  box.append(summaryHead(), evalGraph(), moveTable(), patternsCard(acrossGames(A.games)));
}

/** chess.com writes '*' when a game has no result worth showing. */
function showResult(result) {
  const text = String(result || '').trim();
  return !text || text === '*' ? '' : text;
}

/** "blunders" in English, "خطأ فادح" rather than "أخطاء فادحة" for one. */
function countLabel(kind, n) {
  const many = { blunder: 'an.blunders', mistake: 'an.mistakes', inaccuracy: 'an.inaccuracies' }[kind];
  const one = { blunder: 'an.blunder1', mistake: 'an.mistake1', inaccuracy: 'an.inaccuracy1' }[kind];
  return t(n === 1 ? one : many);
}

function sideLabel(color) {
  return t(color === 'w' ? 'an.white' : 'an.black');
}

function summaryHead() {
  const report = A.report;
  const headers = A.game.headers || {};
  const wrap = el('div', 'an-head');
  const acc = report.accuracy[A.color];
  const counts = report.counts[A.color];
  const turn = report.turning;
  const foe = A.color === 'w' ? headers.Black : headers.White;
  const mine = A.color === 'w' ? headers.White : headers.Black;
  wrap.innerHTML = `
    <div class="an-head-top">
      <span class="an-vs">${esc(mine || '—')} <b>${esc(showResult(headers.Result))}</b> ${esc(foe || '—')}</span>
      <span class="an-side-switch">
        <button type="button" class="an-side ${A.color === 'w' ? 'on' : ''}" data-side="w">${esc(t('an.white'))}</button>
        <button type="button" class="an-side ${A.color === 'b' ? 'on' : ''}" data-side="b">${esc(t('an.black'))}</button>
      </span>
    </div>
    <div class="an-big">
      <div class="an-acc">
        <span class="an-acc-num">${acc.toFixed(1)}<i>%</i></span>
        <span class="an-acc-label">${esc(t('an.accuracy'))}</span>
      </div>
      <ul class="an-counts">
        <li class="blunder"><b>${counts.blunder}</b>${esc(countLabel('blunder', counts.blunder))}</li>
        <li class="mistake"><b>${counts.mistake}</b>${esc(countLabel('mistake', counts.mistake))}</li>
        <li class="inaccuracy"><b>${counts.inaccuracy}</b>${esc(countLabel('inaccuracy', counts.inaccuracy))}</li>
      </ul>
    </div>
    ${A.game.meta && A.game.meta.accuracyFromSite ? `<p class="an-site">${esc(t('an.ccAccuracy', { n: Number(A.game.meta.accuracyFromSite).toFixed(1) }))}</p>` : ''}
    ${turn ? `<p class="an-turn">${esc(t('an.turning'))}: <b dir="ltr">${esc(turn.moveNumber + (turn.color === 'w' ? '.' : '...') + ' ' + turn.san)}</b> <span class="an-sep">—</span> ${esc(t('an.betterWas', { move: turn.betterSan || '—' }))}</p>` : ''}`;
  wrap.querySelectorAll('[data-side]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (A.color === btn.dataset.side) return;
      A.color = btn.dataset.side;
      rememberCurrent();
      A.deck = deckAcross(A.games);
      paintSummary();
      if (!$('#anTrain').hidden) paintTraining();
    });
  });
  return wrap;
}

/** The eval line: one point per position, white's side of the middle is white's game. */
function evalGraph() {
  const graph = A.report.graph;
  const w = 100;
  const h = 34;
  const step = graph.length > 1 ? w / (graph.length - 1) : w;
  const y = (cp) => h / 2 - (Math.max(-900, Math.min(900, cp)) / 900) * (h / 2 - 2);
  const points = graph.map((cp, i) => `${(i * step).toFixed(2)},${y(cp).toFixed(2)}`).join(' ');
  const box = el('div', 'an-graph');
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" class="an-graph-mid" />
      <polyline points="${points}" class="an-graph-line" />
    </svg>`;
  return box;
}

function tagMark(tag) {
  if (tag === 'blunder') return '??';
  if (tag === 'mistake') return '?';
  if (tag === 'inaccuracy') return '?!';
  return '';
}

function moveTable() {
  const wrap = el('div', 'an-moves');
  wrap.append(el('div', 'an-moves-head', esc(t('an.moves'))));
  const list = el('div', 'an-moves-list');
  for (const move of A.report.moves) {
    const row = el('div', `an-move ${move.color === A.color ? 'mine' : 'theirs'}`);
    const mark = tagMark(move.tag);
    row.innerHTML = `
      <span class="an-move-no">${move.color === 'w' ? move.moveNumber + '.' : ''}</span>
      <span class="an-move-san">${esc(move.san)}</span>
      <span class="an-move-mark ${move.tag}">${mark}</span>
      <span class="an-move-eval">${esc(evalText(move.evalAfterW))}</span>
      ${mark && move.bestSan && move.bestSan !== move.san ? `<span class="an-move-best">${esc(t('an.betterWas', { move: '' }))}<bdi dir="ltr">${esc(move.bestSan)}</bdi></span>` : ''}`;
    list.append(row);
  }
  wrap.append(list);
  return wrap;
}

function evalText(cp) {
  if (!Number.isFinite(cp)) return '';
  if (Math.abs(cp) >= 19000) return cp > 0 ? '#' : '-#';
  const v = Math.round(cp) / 100;
  if (Math.abs(v) < 0.05) return '0.0';
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}

function patternsCard(patterns) {
  const box = el('div', 'an-patterns');
  box.append(el('div', 'an-moves-head', esc(t('an.patterns'))));
  if (!patterns.length) {
    box.append(el('p', 'an-empty', esc(t('an.patternEmpty'))));
    return box;
  }
  const list = el('div', 'an-pattern-list');
  for (const p of patterns.slice(0, 4)) {
    const row = el('div', 'an-pattern');
    const example = (p.examples || [])[0];
    row.innerHTML = `
      <span class="an-pattern-name">${esc(t(`an.pat.${p.key}`))}</span>
      <span class="an-pattern-count">${esc(timesInGames(p.count, p.games))}</span>
      ${example ? `<span class="an-pattern-ex">${exampleLine(example)}</span>` : ''}`;
    list.append(row);
  }
  box.append(list);
  const advice = adviceFor(patterns);
  if (advice.length) {
    const tips = el('ul', 'an-advice');
    for (const key of advice) tips.append(el('li', '', esc(t(key))));
    box.append(el('div', 'an-advice-head', esc(t('an.practice'))), tips);
  }
  // Training needs positions from his own mistakes, not patterns, so the
  // button follows the deck rather than the list above it.
  if (deckAcross(A.games).length) {
    const start = el('button', 'btn primary wide an-start', esc(t('an.startTraining')));
    start.type = 'button';
    start.addEventListener('click', () => {
      A.deck = deckAcross(A.games);
      A.at = 0;
      $('#anTrain').hidden = false;
      paintTraining();
      $('#anTrain').scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    box.append(start);
  }
  return box;
}

function exampleLine(example) {
  const comma = getLang() === 'ar' ? '، ' : ', ';
  const bits = [example.game, example.moveNumber ? t('an.exMove', { n: example.moveNumber }) : ''].filter(Boolean);
  const move = (san) => `<bdi dir="ltr">${esc(san)}</bdi>`;
  const played = example.san ? t('an.exPlayed', { move: '' }) + move(example.san) : '';
  const best = example.bestSan ? t('an.betterWas', { move: '' }) + move(example.bestSan) : '';
  return `${esc(bits.join(' · '))} — ${[played, best].filter(Boolean).join(comma)}`;
}

/* ---------------------------------------------------------------- training */

function paintTraining() {
  const card = $('#anTrain');
  if (!card || card.hidden) return;
  if (!A.deck.length) {
    $('#anPrompt').textContent = t('an.training.empty');
    $('#anReveal').hidden = true;
    $('#anNext').hidden = true;
    $('#anTrainCount').textContent = '';
    $('#anTrainKind').textContent = '';
    if (A.board) A.board.set({ fen: new Chess().fen(), orientation: 'w' });
    return;
  }
  if (A.at >= A.deck.length) {
    $('#anPrompt').textContent = t('an.training.done');
    $('#anReveal').hidden = true;
    $('#anNext').hidden = true;
    return;
  }
  const item = A.deck[A.at];
  const same = A.position === item;
  A.position = item;
  A.selected = null;
  A.targets = [];
  $('#anTrainCount').textContent = t('an.training.count', { i: A.at + 1, n: A.deck.length });
  $('#anTrainKind').textContent = item.game || '';
  $('#anPrompt').textContent = t('an.training.prompt', { n: item.moveNumber });
  // A repaint (a language or look change) keeps his half-typed answer; a new
  // position starts clean.
  if (!same) {
    A.revealed = false;
    $('#anMove').value = '';
    $('#anWhy').value = '';
    $('#anSay').hidden = true;
    $('#anSay').textContent = '';
    $('#anReveal').hidden = false;
    $('#anReveal').disabled = false;
    $('#anNext').hidden = true;
  }
  if (!A.board) {
    A.board = createBoard($('#anBoard'));
    A.board.onSquare((sq) => tapSquare(sq));
  }
  A.board.set({ fen: item.fen, orientation: item.color, selected: null, targets: [], last: null });
}

function tapSquare(sq) {
  const item = A.position;
  if (!item || A.revealed) return;
  const game = new Chess(item.fen);
  const piece = game.get(sq);
  const mine = item.color;
  if (A.selected && A.targets.includes(sq)) {
    const move = { from: A.selected, to: sq };
    const promo = game.moves({ verbose: true }).find((m) => m.from === A.selected && m.to === sq);
    if (promo && promo.promotion) move.promotion = promo.promotion;
    try {
      const played = game.move(move);
      if (played) {
        $('#anMove').value = played.san;
        A.selected = null;
        A.targets = [];
        A.board.set({ fen: item.fen, orientation: item.color, selected: null, targets: [], last: { from: move.from, to: move.to } });
        return;
      }
    } catch {
      /* not a legal move: fall through and clear */
    }
  }
  if (piece && piece.color === mine) {
    A.selected = sq;
    A.targets = game
      .moves({ square: sq, verbose: true })
      .map((m) => m.to);
  } else {
    A.selected = null;
    A.targets = [];
  }
  A.board.set({ fen: item.fen, orientation: item.color, selected: A.selected, targets: A.targets, last: null });
}

function readMove(fen, text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const game = new Chess(fen);
  try {
    const bySan = game.move(raw);
    if (bySan) return { uci: bySan.lan, san: bySan.san };
  } catch {
    /* try coordinates next */
  }
  const coord = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i.exec(raw.replace(/[\s-]/g, ''));
  if (coord) {
    const from = coord[1].toLowerCase();
    const to = coord[2].toLowerCase();
    const promotion = coord[3] ? coord[3].toLowerCase() : undefined;
    const legal = new Chess(fen)
      .moves({ verbose: true })
      .find((m) => m.from === from && m.to === to && (m.promotion || null) === (promotion || null));
    if (legal) return { uci: legal.lan, san: legal.san };
  }
  return null;
}

async function revealAnswer() {
  const item = A.position;
  if (!item || A.revealed) return;
  const mine = readMove(item.fen, $('#anMove').value);
  if (!mine) {
    say(t('an.training.illegal'));
    return;
  }
  const button = $('#anReveal');
  button.disabled = true;
  button.textContent = t('coach.thinking');
  const fenAfter = (() => {
    const g = new Chess(item.fen);
    g.move(mine.san);
    return g.fen();
  })();
  let bestAnswer = null;
  let hisAnswer = null;
  try {
    bestAnswer = await engine().search(item.fen, { depth: SPEEDS[A.speed] });
    hisAnswer = await engine().search(fenAfter, { depth: SPEEDS[A.speed] });
  } catch {
    bestAnswer = null;
  }
  const bestMove = bestAnswer ? bestAnswer.bestUci : null;
  const bestSan = bestMove ? sanFor(Chess, item.fen, bestMove) : item.bestSan;
  const bestW = bestAnswer ? evalFor(item.fen, item.color, bestAnswer) : 0;
  const hisW = hisAnswer ? evalFor(fenAfter, item.color, hisAnswer) : 0;
  const same = !!bestMove && mine.uci === bestMove;
  const loss = Math.max(0, Math.round(bestW - hisW));
  const why = $('#anWhy').value.trim();
  const lines = [];
  if (same) lines.push(t('an.training.same'));
  else lines.push(t('an.training.diff', { yours: mine.san, best: bestSan || '—', pawns: pawns(loss) }));
  if (why) lines.push(t('an.training.yourWords', { text: why }));
  const idea = ideaLine(item.fen, bestMove, why);
  if (idea) lines.push(idea);
  say(lines.join(' '));
  A.revealed = true;
  button.hidden = true;
  button.disabled = false;
  button.textContent = t('an.training.answer');
  $('#anNext').hidden = false;
  const from = bestMove ? bestMove.slice(0, 2) : null;
  const to = bestMove ? bestMove.slice(2, 4) : null;
  A.board.set({ fen: item.fen, orientation: item.color, selected: null, targets: [], last: from ? { from, to } : null });
}

/** A score from his side of the board, with the engine's answer turned around. */
function evalFor(fen, color, answer) {
  if (!answer) return 0;
  if (answer.mate !== null && answer.mate !== undefined) {
    const size = 20000 - Math.min(99, Math.abs(answer.mate)) * 100;
    const white = answer.mate > 0 ? size : -size;
    return color === 'w' ? white : -white;
  }
  const cp = Number.isFinite(answer.cp) ? answer.cp : 0;
  return color === 'w' ? cp : -cp;
}

function ideaLine(fen, uci, why) {
  if (!uci) return '';
  const game = new Chess(fen);
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  const legal = game.moves({ verbose: true }).find((m) => m.from === from && m.to === to && (m.promotion || null) === (promotion || null));
  if (!legal) return '';
  const san = legal.san;
  let what = '';
  if (san.includes('#')) what = t('an.what.mate');
  else if (/^O-O/.test(san)) what = t('an.what.castle');
  else if (legal.promotion) what = t('an.what.promo');
  else if (legal.captured) what = t('an.what.capture', { piece: t(`pc.${legal.captured}`) });
  else if (san.includes('+')) what = t('an.what.check');
  if (!what) return '';
  const mentioned = why && legal.captured && why.includes(t(`pc.${legal.captured}`).replace(/^ال/, ''));
  return mentioned ? t('an.training.sameIdea', { what }) : t('an.training.engineIdea', { what });
}

function say(text) {
  const box = $('#anSay');
  box.hidden = false;
  box.textContent = text;
}

function stepDeck(delta) {
  A.at = Math.max(0, A.at + delta);
  paintTraining();
}

/* --------------------------------------------------------------- repaint */

/** Called when the language or the look changes: the page is all dynamic text. */
export function repaintAnalysis() {
  if (!A.mounted) return;
  const host = $('#analysisRoot');
  if (host) applyLang(host);
  if (A.report) paintSummary();
  else if ($('#anSummary') && !$('#anSummary').hidden) paintSummary();
  if ($('#anTrain') && !$('#anTrain').hidden) paintTraining();
}

export const ANALYSIS_TEST = { A, parsePgn, buildReport, BANDS, getLang };
