// The three classic piece sets. Each one is a folder of twelve SVGs taken
// unchanged from the Lichess repository, so nothing is fetched from the network
// and every piece stays sharp at any board size. See ./README.md for authors
// and licences.
//
// A piece is drawn as an <img>: that keeps each SVG's own gradients and filters
// private to itself, and lets the browser cache twelve files instead of one
// huge inline blob.

export const PIECE_SETS = [
  { id: 'cburnett', label: 'cburnett', note: 'the classic one' },
  { id: 'merida', label: 'merida', note: 'sharp and traditional' },
  { id: 'maestro', label: 'maestro', note: 'polished and shaded' },
];

// The set a fresh device starts with. Any of the three can be picked in the app.
export const DEFAULT_SET = 'merida';

export const PIECE_SET_IDS = PIECE_SETS.map((s) => s.id);

// chess.js says 'n' for a knight; the files are named the other way round.
const LETTER = { p: 'P', r: 'R', n: 'N', b: 'B', q: 'Q', k: 'K' };

export function pieceSrc(set, type, color) {
  const folder = PIECE_SET_IDS.includes(set) ? set : DEFAULT_SET;
  const letter = LETTER[type] || 'P';
  const side = color === 'b' ? 'b' : 'w';
  return `/pieces/${folder}/${side}${letter}.svg`;
}

/** Markup for one piece, sized by its container. */
export function pieceImg(set, type, color, cls = '') {
  return `<img class="pc-img${cls ? ` ${cls}` : ''}" src="${pieceSrc(set, type, color)}" alt="" draggable="false" />`;
}

/** A piece as a standalone element, ready to append to the board layer. */
export function pieceElement(set, type, color) {
  const el = document.createElement('div');
  el.className = `pc ${color === 'b' ? 'b' : 'w'}`;
  el.dataset.type = type;
  el.dataset.color = color === 'b' ? 'b' : 'w';
  el.innerHTML = pieceImg(set, type, color);
  return el;
}

export const PIECE_TYPES = ['p', 'r', 'n', 'b', 'q', 'k'];
