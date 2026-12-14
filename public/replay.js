// Replaying a finished game: the moves, and whatever Eslam said about them.
import { Chess } from '/vendor/chess.js';
import { pieceImg } from '/pieces.js';
import { t, getLang } from '/i18n.js';

const FILES = 'abcdefgh';

function boardOf(game) {
  const rows = game.board();
  return rows.map((row) => row.map((sq) => (sq ? { type: sq.type, color: sq.color } : null)));
}

function draw(gridEl, game) {
  const grid = boardOf(game);
  gridEl.replaceChildren();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = document.createElement('div');
      cell.className = `rp-sq ${(r + f) % 2 ? 'dark' : 'light'}`;
      cell.dataset.square = FILES[f] + (8 - r);
      const piece = grid[r][f];
      if (piece) cell.innerHTML = pieceImg(piece.type, piece.color);
      gridEl.appendChild(cell);
    }
  }
}

function resultLine(game, lang) {
  const res = game.result || {};
  const mine = game.you;
  if (!res.winner) return t('arc.draw');
  const won = res.winner === mine;
  return won ? t('arc.youWon') : t('arc.youLost');
}

export function openReplay(game) {
  const lang = getLang();
  const sheet = document.createElement('section');
  sheet.className = 'replay';
  sheet.innerHTML = `
    <div class="replay-head">
      <div>
        <h2 class="replay-title"></h2>
        <p class="replay-sub"></p>
      </div>
      <button type="button" class="ghost replay-close" data-i18n="arc.close"></button>
    </div>
    <div class="replay-wrap">
      <div class="rp-board" role="grid"></div>
      <div class="replay-side">
        <div class="rp-controls" dir="ltr">
          <button type="button" class="btn ghost" data-step="start">⏮</button>
          <button type="button" class="btn ghost" data-step="prev">◀</button>
          <span class="rp-count"></span>
          <button type="button" class="btn ghost" data-step="next">▶</button>
          <button type="button" class="btn ghost" data-step="end">⏭</button>
        </div>
        <div class="rp-moves"></div>
        <div class="rp-notes"></div>
      </div>
    </div>
  `;
  sheet.querySelector('.replay-close').textContent = t('arc.close');
  const foe = game.foeKey ? t(game.foeKey) : game.foeBot ? t(`bot.${game.foeBot}`) : game.foeName || '—';
  sheet.querySelector('.replay-title').textContent = t('arc.vs', { name: foe });
  sheet.querySelector('.replay-sub').textContent = `${resultLine(game, lang)} · ${t('arc.moves', { n: game.moves.length })}`;

  const gridEl = sheet.querySelector('.rp-board');
  const countEl = sheet.querySelector('.rp-count');
  const movesEl = sheet.querySelector('.rp-moves');
  const notesEl = sheet.querySelector('.rp-notes');

  const positions = [];
  const chess = new Chess();
  positions.push(chess.fen());
  for (const san of game.moves) {
    try {
      chess.move(san);
    } catch {
      break;
    }
    positions.push(chess.fen());
  }
  let ply = 0;

  const notes = (game.teacher && game.teacher.review) || [];
  const pending = !!(game.teacher && game.teacher.pending);

  function paint() {
    const view = new Chess(positions[ply]);
    draw(gridEl, view);
    countEl.textContent = t('arc.at', { n: Math.ceil(ply / 2), total: Math.ceil(game.moves.length / 2) });
    movesEl.replaceChildren();
    game.moves.forEach((san, i) => {
      if (i % 2 === 0) {
        const num = document.createElement('span');
        num.className = 'rp-num';
        num.textContent = `${i / 2 + 1}.`;
        movesEl.appendChild(num);
      }
      const mv = document.createElement('button');
      mv.type = 'button';
      mv.className = `rp-move${i + 1 === ply ? ' now' : ''}`;
      mv.textContent = san;
      mv.addEventListener('click', () => {
        ply = i + 1;
        paint();
      });
      movesEl.appendChild(mv);
    });
    notesEl.replaceChildren();
    if (pending) {
      const p = document.createElement('p');
      p.className = 'rp-empty';
      p.textContent = t('arc.reviewing');
      notesEl.appendChild(p);
    } else if (!notes.length) {
      const p = document.createElement('p');
      p.className = 'rp-empty';
      p.textContent = t('arc.noNotes');
      notesEl.appendChild(p);
    } else {
      const head = document.createElement('p');
      head.className = 'rp-notes-head';
      head.textContent = t('arc.notes');
      notesEl.appendChild(head);
      for (const note of notes) {
        const row = document.createElement('div');
        row.className = `rp-note${note.n === Math.ceil(ply / 2) ? ' now' : ''}`;
        const line = document.createElement('b');
        line.textContent = `${note.n}. ${note.san}`;
        const better = document.createElement('span');
        better.textContent = note.best ? ` → ${note.best}` : '';
        const why = document.createElement('p');
        why.textContent = t(`teacher.why.${note.reason || 'general'}`);
        row.append(line, better, why);
        notesEl.appendChild(row);
      }
    }
    for (const btn of sheet.querySelectorAll('[data-step]')) {
      const step = btn.dataset.step;
      btn.disabled =
        (step === 'start' || step === 'prev') && ply === 0
          ? true
          : (step === 'next' || step === 'end') && ply === positions.length - 1;
    }
  }

  sheet.querySelector('.rp-controls').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step]');
    if (!btn) return;
    const step = btn.dataset.step;
    if (step === 'start') ply = 0;
    if (step === 'prev') ply = Math.max(0, ply - 1);
    if (step === 'next') ply = Math.min(positions.length - 1, ply + 1);
    if (step === 'end') ply = positions.length - 1;
    paint();
  });
  const onKey = (e) => {
    if (e.key === 'ArrowLeft') ply = Math.max(0, ply - 1);
    else if (e.key === 'ArrowRight') ply = Math.min(positions.length - 1, ply + 1);
    else if (e.key === 'Escape') return close();
    else return;
    paint();
  };
  function close() {
    document.removeEventListener('keydown', onKey);
    sheet.remove();
  }
  sheet.querySelector('.replay-close').addEventListener('click', close);
  document.addEventListener('keydown', onKey);

  document.body.appendChild(sheet);
  sheet.dir = lang === 'ar' ? 'rtl' : 'ltr';
  paint();
  return sheet;
}
