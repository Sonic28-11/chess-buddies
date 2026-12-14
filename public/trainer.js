// The tactics trainer inside اتعلم.
//
// A position goes on a small board, the player moves the piece, and the answer
// is checked against the solution every one of these positions was verified
// with. Getting it wrong says why and lets them try again or see the answer;
// getting it right earns Eslam's explanation and moves the set along. Progress
// is kept per account on the server, so it survives a new phone or a deploy.
import { Chess } from '/vendor/chess.js';
import { pieceImg } from '/pieces.js';
import { t, getLang } from '/i18n.js';
import { PUZZLES } from '/puzzles.js';

const FILES = 'abcdefgh';
const HINTS = {
  queen: 'pz.hintQueen',
  rook: 'pz.hintRook',
  bishop: 'pz.hintBishop',
  knight: 'pz.hintKnight',
  pawn: 'pz.hintPawn',
  tactic: 'pz.hintAny',
};

const state = {
  solved: new Set(),
  signedIn: false,
  index: 0,
  sel: null,
  tries: 0,
  locked: false,
  done: false,
  touched: false,
  lastWhy: null,
};

function fenBoard(fen) {
  const rows = fen.split(' ')[0].split('/');
  const out = [];
  for (let r = 0; r < 8; r++) {
    const line = [];
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) line.push(null);
      else line.push({ type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' });
    }
    out.push(line);
  }
  return out;
}

function firstUnsolved() {
  for (let i = 0; i < PUZZLES.length; i++) if (!state.solved.has(PUZZLES[i].id)) return i;
  return PUZZLES.length - 1;
}

async function loadProgress() {
  try {
    const res = await fetch('/api/puzzles', { credentials: 'same-origin' });
    if (res.status === 401) {
      state.signedIn = false;
      return;
    }
    const data = await res.json();
    state.solved = new Set(data.solved || []);
    state.signedIn = true;
    state.index = firstUnsolved();
  } catch {
    state.signedIn = false;
  }
}

async function saveSolved(id) {
  if (!state.signedIn) return;
  try {
    const res = await fetch('/api/puzzles', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      const data = await res.json();
      state.solved = new Set(data.solved || [...state.solved, id]);
    }
  } catch {
    /* progress on the server is a bonus, the board still works */
  }
}

function puzzle() {
  return PUZZLES[state.index];
}

function drawBoard(host) {
  const p = puzzle();
  const grid = fenBoard(p.fen);
  const game = new Chess(p.fen);
  const targets = state.sel
    ? game.moves({ square: state.sel, verbose: true }).map((m) => m.to)
    : [];
  const board = host.querySelector('.pz-board');
  board.replaceChildren();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const square = FILES[f] + (8 - r);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `pz-sq ${(r + f) % 2 ? 'dark' : 'light'}`;
      cell.dataset.square = square;
      if (state.sel === square) cell.classList.add('sel');
      if (targets.includes(square)) cell.classList.add('target');
      const piece = grid[r][f];
      if (piece) cell.innerHTML = pieceImg(piece.type, piece.color);
      board.appendChild(cell);
    }
  }
  board.dir = 'ltr';
}

function statusLine(host, text, kind = '') {
  const line = host.querySelector('.pz-status');
  line.textContent = text;
  line.className = `pz-status${kind ? ' ' + kind : ''}`;
}

function render(host) {
  const p = puzzle();
  const lang = getLang();
  const text = p.text[lang] || p.text.en;
  host.querySelector('.pz-progress').textContent = t('pz.progress', { n: state.solved.size, total: PUZZLES.length });
  host.querySelector('.pz-level').textContent = t(`pz.level${p.level}`);
  host.querySelector('.pz-sub').textContent = t('pz.sub');
  drawBoard(host);
  const reveal = host.querySelector('.pz-reveal');
  const next = host.querySelector('.pz-next');
  reveal.hidden = true;
  next.hidden = true;
  if (state.done) {
    statusLine(host, t('pz.done'), 'good');
    host.querySelector('.pz-why').hidden = true;
    return;
  }
  statusLine(host, t('pz.yourTurn'));
  const why = host.querySelector('.pz-why');
  why.hidden = true;
  host.dataset.answer = text;
  if (state.locked && state.lastWhy) {
    // a repaint (a language switch, a friend coming online) must not take the
    // answer off the screen
    why.hidden = false;
    why.querySelector('.pz-why-text').textContent = state.lastWhy;
    why.querySelector('.pz-why-name').textContent = t('teacher.name');
    statusLine(host, t('pz.correct'), 'good');
    next.hidden = false;
    next.textContent = state.solved.size >= PUZZLES.length ? t('pz.restart') : t('pz.next');
  }
}

function solve(host, revealed = false) {
  const p = puzzle();
  const lang = getLang();
  const text = p.text[lang] || p.text.en;
  state.locked = true;
  // the tap that solved it leaves a selection ring and the move dots behind
  state.sel = null;
  for (const el of host.querySelectorAll('.pz-sq.sel, .pz-sq.target')) el.classList.remove('sel', 'target');
  // put the winning move on the board so he sees it happen
  const grid = fenBoard(p.fen);
  const fromCell = host.querySelector(`[data-square="${p.from}"]`);
  const toCell = host.querySelector(`[data-square="${p.to}"]`);
  if (fromCell && toCell) {
    const img = fromCell.querySelector('img');
    if (img) toCell.appendChild(img);
  }
  if (revealed) {
    statusLine(host, t('pz.revealed'), '');
  } else {
    statusLine(host, t('pz.correct'), 'good');
    if (!state.solved.has(p.id)) {
      state.solved.add(p.id);
      saveSolved(p.id);
    }
    host.querySelector('.pz-progress').textContent = t('pz.progress', { n: state.solved.size, total: PUZZLES.length });
  }
  state.lastWhy = text;
  const why = host.querySelector('.pz-why');
  why.hidden = false;
  why.querySelector('.pz-why-text').textContent = text;
  why.querySelector('.pz-why-name').textContent = t('teacher.name');
  host.querySelector('.pz-reveal').hidden = true;
  host.querySelector('.pz-next').hidden = false;
  host.querySelector('.pz-next').textContent = state.solved.size >= PUZZLES.length ? t('pz.restart') : t('pz.next');
}

function wrong(host) {
  const p = puzzle();
  state.tries += 1;
  const hint = t(HINTS[p.theme] || HINTS.tactic);
  statusLine(host, t('pz.wrong', { hint }), 'bad');
  const reveal = host.querySelector('.pz-reveal');
  reveal.hidden = false;
  if (state.tries >= 2) reveal.textContent = t('pz.showAnswer');
}

function tap(host, square) {
  if (state.locked || state.done) return;
  state.touched = true;
  const p = puzzle();
  const game = new Chess(p.fen);
  if (!state.sel) {
    const piece = game.get(square);
    if (!piece || piece.color !== 'w') return;
    state.sel = square;
    drawBoard(host);
    return;
  }
  if (state.sel === square) {
    state.sel = null;
    drawBoard(host);
    return;
  }
  const legal = game.moves({ square: state.sel, verbose: true }).some((m) => m.to === square);
  if (!legal) {
    const piece = game.get(square);
    state.sel = piece && piece.color === 'w' ? square : null;
    drawBoard(host);
    return;
  }
  const attempt = { from: state.sel, to: square };
  state.sel = null;
  const right = attempt.from === p.from && attempt.to === p.to;
  if (right) {
    solve(host);
    return;
  }
  // show the wrong try for a moment, then put the board back
  const fromCell = host.querySelector(`[data-square="${attempt.from}"]`);
  const toCell = host.querySelector(`[data-square="${attempt.to}"]`);
  const taken = toCell ? toCell.querySelector('img') : null;
  const img = fromCell ? fromCell.querySelector('img') : null;
  if (img && toCell) toCell.appendChild(img);
  drawBoard(host);
  const host2 = host;
  host2.querySelector('.pz-board').classList.add('wrong');
  if (taken) taken.remove();
  setTimeout(() => {
    host2.querySelector('.pz-board').classList.remove('wrong');
    drawBoard(host);
  }, 650);
  wrong(host);
}

export function mountTrainer(host) {
  host.innerHTML = `
    <div class="pz-head">
      <div>
        <h3 class="pz-title"></h3>
        <p class="pz-sub"></p>
      </div>
      <div class="pz-meta">
        <span class="pz-level"></span>
        <span class="pz-progress"></span>
      </div>
    </div>
    <div class="pz-wrap">
      <div class="pz-board" role="grid" aria-label="puzzle"></div>
      <div class="pz-side">
        <p class="pz-status"></p>
        <div class="pz-why" hidden>
          <div class="pz-why-head">
            <img class="pz-why-face" src="/teacher-avatar.png" alt="" />
            <b class="pz-why-name"></b>
          </div>
          <p class="pz-why-text"></p>
        </div>
        <div class="pz-btns">
          <button type="button" class="btn ghost pz-reveal"></button>
          <button type="button" class="btn primary pz-next" hidden></button>
        </div>
      </div>
    </div>
  `;
  host.querySelector('.pz-title').textContent = t('pz.title');
  host.querySelector('.pz-reveal').textContent = t('pz.reveal');
  host.querySelector('.pz-next').textContent = t('pz.next');

  host.querySelector('.pz-board').addEventListener('click', (e) => {
    const cell = e.target.closest('[data-square]');
    if (!cell) return;
    tap(host, cell.dataset.square);
  });
  host.querySelector('.pz-reveal').addEventListener('click', () => {
    if (state.locked) return;
    solve(host, true);
  });
  host.querySelector('.pz-next').addEventListener('click', () => {
    state.locked = false;
    state.tries = 0;
    state.sel = null;
    if (state.solved.size >= PUZZLES.length) {
      state.done = true;
      render(host);
      return;
    }
    state.index = firstUnsolved();
    render(host);
  });

  state.done = false;
  state.locked = false;
  state.touched = false;
  state.tries = 0;
  state.sel = null;
  render(host);
  // the server's copy of his progress arrives a moment later; it must not
  // wipe a board he has already started on
  loadProgress().then(() => {
    if (state.done || state.touched) return;
    state.index = firstUnsolved();
    render(host);
  });
}

let cardEl = null;

/** The trainer card, built once. The learn sheet moves it around on repaint. */
export function trainerCard() {
  if (!cardEl) {
    cardEl = document.createElement('div');
    cardEl.className = 'pz-card';
    mountTrainer(cardEl);
  } else {
    const host = cardEl;
    host.querySelector('.pz-title').textContent = t('pz.title');
    host.querySelector('.pz-reveal').textContent = t('pz.reveal');
    host.querySelector('.pz-next').textContent = t('pz.next');
    render(host);
  }
  return cardEl;
}

export function trainerSolvedCount() {
  return state.solved.size;
}
