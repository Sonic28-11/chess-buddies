// One piece set: merida, the twelve SVGs in ./pieces/merida taken unchanged
// from the Lichess repository. Nothing is fetched from the network, every piece
// stays sharp at any board size, and there is nothing to switch between.
// See ./pieces/README.md for the author and licence.
//
// A piece is drawn as an <img>: that keeps each SVG's own gradients and filters
// private to itself, and lets the browser cache twelve files instead of one
// huge inline blob.

// chess.js says 'n' for a knight; the files are named the other way round.
const LETTER = { p: 'P', r: 'R', n: 'N', b: 'B', q: 'Q', k: 'K' };

export function pieceSrc(type, color) {
  const letter = LETTER[type] || 'P';
  const side = color === 'b' ? 'b' : 'w';
  return `/pieces/merida/${side}${letter}.svg`;
}

/** Markup for one piece, sized by its container. */
export function pieceImg(type, color, cls = '') {
  return `<img class="pc-img${cls ? ` ${cls}` : ''}" src="${pieceSrc(type, color)}" alt="" draggable="false" />`;
}

/** A piece as a standalone element, ready to append to the board layer. */
export function pieceElement(type, color) {
  const el = document.createElement('div');
  el.className = `pc ${color === 'b' ? 'b' : 'w'}`;
  el.dataset.type = type;
  el.dataset.color = color === 'b' ? 'b' : 'w';
  el.innerHTML = pieceImg(type, color);
  return el;
}

export const PIECE_TYPES = ['p', 'r', 'n', 'b', 'q', 'k'];
