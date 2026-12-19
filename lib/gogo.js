// Which case her game falls into, and whether she played well in it.
//
// Kept out of server.js so the rules can be tested on their own: they only look
// at the game that just ended - the move list and the result - and they never
// touch anybody else's room.
import { Chess } from './chess.js';

// The one account that sits at the warmer table. Matched on the account name,
// the same way the rest of the app matches accounts.
const VIP_KEYS = new Set(['gogo']);

export function isVipName(name) {
  return !!name && VIP_KEYS.has(String(name).trim().toLowerCase());
}

const POINTS = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/** Material from one side's point of view, in pawns. */
function leadFor(fen, color) {
  const rows = String(fen).split(' ')[0];
  let white = 0;
  let black = 0;
  for (const ch of rows) {
    const lower = ch.toLowerCase();
    if (lower === 'p' || lower === 'n' || lower === 'b' || lower === 'r' || lower === 'q') {
      if (ch === lower) black += POINTS[lower];
      else white += POINTS[lower];
    }
  }
  return color === 'b' ? black - white : white - black;
}

/**
 * What her game looked like: how long it was, how far ahead she got, where the
 * material ended, and how many real pieces she took off the board.
 */
export function gameShape(moves = [], color = 'w') {
  const game = new Chess();
  let best = 0;
  let bigTakes = 0;
  let plies = 0;
  for (const m of moves) {
    try {
      game.move({ from: m.from, to: m.to, promotion: m.promotion });
    } catch {
      break;
    }
    plies += 1;
    if (m.color === color) {
      if (m.capture && POINTS[m.capture] >= 3) bigTakes += 1;
      const lead = leadFor(game.fen(), color);
      if (lead > best) best = lead;
    }
  }
  return { plies, best, final: leadFor(game.fen(), color), bigTakes };
}

/**
 * A good game is not the same as a won game: she was ahead at some point, or
 * the game was long and close, or she traded real pieces well. A four-move
 * blunder is never a good game, however the rest reads.
 */
export function playedWell(moves = [], color = 'w') {
  const { plies, best, final, bigTakes } = gameShape(moves, color);
  if (plies < 8) return false;
  if (best >= 2) return true;
  if (plies >= 24 && final >= -2) return true;
  if (plies >= 18 && bigTakes >= 2) return true;
  return false;
}

/**
 * The case Eslam answers: a win, a win because the other side resigned, a loss,
 * her own resignation, a draw, or a good game she did not win.
 */
export function toneFor(room, color) {
  const res = (room && room.result) || {};
  const moves = (room && room.moves) || [];
  const status = room && room.status;
  if (res.winner === color) return status === 'resigned' ? 'winResign' : 'win';
  if (!res.winner) return playedWell(moves, color) ? 'good' : 'draw';
  if (status === 'resigned') return 'resign';
  return playedWell(moves, color) ? 'good' : 'loss';
}
