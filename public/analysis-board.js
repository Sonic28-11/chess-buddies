// A small board for the analysis page: it shows a position and reports the
// square that was tapped. The game board in app.js is a different thing (drag,
// arrows, clocks, sockets) and none of it is touched from here.
import { pieceImg } from '/pieces.js';

const FILES = 'abcdefgh';

function positionOf(fen) {
  const rows = String(fen || '').split(' ')[0].split('/');
  const board = [];
  for (let r = 0; r < 8; r++) {
    const line = [];
    for (const ch of rows[r] || '') {
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) line.push(null);
      else line.push({ type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' });
    }
    while (line.length < 8) line.push(null);
    board.push(line);
  }
  while (board.length < 8) board.push(new Array(8).fill(null));
  return board;
}

export function createBoard(host) {
  host.classList.add('an-board');
  host.setAttribute('role', 'grid');
  const cells = new Map();
  host.textContent = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `an-sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
      btn.tabIndex = -1;
      host.append(btn);
      cells.set(`${row},${col}`, btn);
    }
  }

  let handler = null;
  host.addEventListener('click', (event) => {
    const btn = event.target.closest('.an-sq');
    if (!btn || !handler) return;
    handler(btn.dataset.sq);
  });

  function set({ fen, orientation = 'w', selected = null, targets = [], last = null, check = null }) {
    const board = positionOf(fen);
    const flip = orientation === 'b';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const r = flip ? 7 - row : row;
        const c = flip ? 7 - col : col;
        const sq = `${FILES[c]}${8 - r}`;
        const cell = cells.get(`${row},${col}`);
        const piece = board[r][c];
        cell.dataset.sq = sq;
        cell.className = `an-sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
        if (selected === sq) cell.classList.add('sel');
        if (targets.includes(sq)) cell.classList.add('target');
        if (last && (last.from === sq || last.to === sq)) cell.classList.add('last');
        if (check === sq) cell.classList.add('check');
        cell.innerHTML = piece ? pieceImg(piece.type, piece.color) : '';
        cell.setAttribute('aria-label', sq);
      }
    }
  }

  return {
    set,
    onSquare(fn) {
      handler = fn;
    },
  };
}
