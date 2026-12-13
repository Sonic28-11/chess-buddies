// Small alpha-beta chess engine. Runs on the server only, so the browser never
// receives anything it could inspect to find the assistant.
import { Chess } from './chess.js';

const VALUE = { p: 100, n: 320, b: 335, r: 500, q: 950, k: 0 };

// Piece-square tables, written from White's side, index 0 = a8 ... 63 = h1.
const PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];
const KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];
const BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];
const ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];
const QUEEN = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];
const KING = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];
const PST = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };

const MATE = 100000;
const TIMEOUT = Symbol('timeout');

function evaluate(game) {
  const board = game.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (!sq) continue;
      const idx = sq.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
      const v = VALUE[sq.type] + (PST[sq.type] ? PST[sq.type][idx] : 0);
      score += sq.color === 'w' ? v : -v;
    }
  }
  return score;
}

function orderMoves(moves) {
  return moves
    .map((m) => ({
      m,
      s:
        (m.captured ? 10 * VALUE[m.captured] - VALUE[m.piece] : 0) +
        (m.promotion ? 800 : 0) +
        (m.san && m.san.includes('+') ? 40 : 0),
    }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.m);
}

function quiesce(game, alpha, beta, deadline, depth) {
  if (Date.now() > deadline) throw TIMEOUT;
  const sign = game.turn() === 'w' ? 1 : -1;
  const stand = evaluate(game) * sign;
  if (depth === 0) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  const caps = orderMoves(game.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
  for (const m of caps) {
    game.move({ from: m.from, to: m.to, promotion: m.promotion });
    const score = -quiesce(game, -beta, -alpha, deadline, depth - 1);
    game.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, deadline, ply) {
  if (Date.now() > deadline) throw TIMEOUT;
  if (game.isCheckmate()) return -MATE + ply;
  if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition()) return 0;
  if (depth <= 0) return quiesce(game, alpha, beta, deadline, 3);
  let best = -Infinity;
  for (const m of orderMoves(game.moves({ verbose: true }))) {
    game.move({ from: m.from, to: m.to, promotion: m.promotion });
    let score;
    try {
      score = -negamax(game, depth - 1, -beta, -alpha, deadline, ply + 1);
    } finally {
      game.undo();
    }
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  if (best === -Infinity) return 0;
  return best;
}

/**
 * Pick a move for the side to move in `fen`.
 * Returns {from, to, promotion, san, score, mateIn, depth, ms} or null when the
 * position is already over.
 */
export function bestMove(fen, { timeMs = 1200, maxDepth = 4 } = {}) {
  const started = Date.now();
  const deadline = started + timeMs;
  const root = new Chess(fen);
  if (root.isGameOver()) return null;

  const legal = root.moves({ verbose: true });
  if (!legal.length) return null;

  const sign = root.turn() === 'w' ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  let reachedDepth = 0;

  for (let depth = 1; depth <= maxDepth; depth++) {
    let localBest = null;
    let localScore = -Infinity;
    let alpha = -Infinity;
    const ordered = best
      ? [legal.find((m) => m.from === best.from && m.to === best.to && (m.promotion || null) === (best.promotion || null)) || legal[0], ...legal.filter((m) => !(m.from === best.from && m.to === best.to))]
      : legal;
    try {
      for (const m of ordered) {
        if (!m) continue;
        root.move({ from: m.from, to: m.to, promotion: m.promotion });
        let score;
        try {
          score = -negamax(root, depth - 1, -Infinity, -alpha, deadline, 1);
        } finally {
          root.undo();
        }
        if (score > localScore) {
          localScore = score;
          localBest = m;
        }
        if (score > alpha) alpha = score;
      }
    } catch (err) {
      if (err !== TIMEOUT) throw err;
      break;
    }
    if (localBest) {
      best = localBest;
      bestScore = localScore;
      reachedDepth = depth;
    }
    if (Math.abs(bestScore) > MATE - 1000) break;
    if (Date.now() > deadline) break;
  }

  if (!best) best = legal[0];
  const whiteScore = bestScore * sign;
  return {
    from: best.from,
    to: best.to,
    promotion: best.promotion || null,
    san: best.san,
    score: Math.round(whiteScore),
    mateIn: Math.abs(bestScore) > MATE - 1000 ? Math.ceil((MATE - Math.abs(bestScore)) / 2) * Math.sign(bestScore) : null,
    depth: reachedDepth,
    ms: Date.now() - started,
  };
}
