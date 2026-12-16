// What the teacher says about a move, decided from chess facts only.
//
// The room keeps the position before the player moved and the engine's best
// move from it. This module turns that into a grade and a reason key; the
// browser turns the keys into a sentence in the language on screen, so nothing
// here is written in one language.
import { Chess } from './chess.js';
import { factsFor, threatsFor } from '../public/coach.js';

// A move is only called bad when it actually costs something, measured in
// centipawns from the player's side. A quiet move that is not the engine's
// first choice stays "fine" - a teacher who shouts at every second-best move
// teaches nobody anything.
const FINE = 40;
const INACCURACY = 130;

/**
 * grade: 'good' | 'fine' | 'inaccuracy' | 'mistake'
 * bestScore and afterScore are both white-positive, or null when unknown.
 */
export function gradeMove({ playedSan, bestSan, bestScore, afterScore, humanSign = 1, mateAgainst = false }) {
  if (bestSan && playedSan === bestSan) return 'good';
  if (mateAgainst) return 'mistake';
  if (typeof bestScore !== 'number' || typeof afterScore !== 'number') return 'fine';
  const loss = (bestScore - afterScore) * (humanSign < 0 ? -1 : 1);
  if (loss <= FINE) return 'fine';
  if (loss <= INACCURACY) return 'inaccuracy';
  return 'mistake';
}

const CENTRE = new Set(['d4', 'e4', 'd5', 'e5']);
const HOME = {
  b1: 'n', g1: 'n', c1: 'b', f1: 'b',
  b8: 'n', g8: 'n', c8: 'b', f8: 'b',
};

/** The reason key for the move the teacher would have played. */
export function reasonFor(fenBefore, best) {
  if (!best || !best.from || !best.to) return 'general';
  let game;
  try {
    game = new Chess(fenBefore);
  } catch {
    return 'general';
  }
  const legal = game.moves({ verbose: true }).find((m) => m.from === best.from && m.to === best.to);
  if (!legal) return 'general';
  if (legal.flags.includes('k') || legal.flags.includes('q')) return 'castle';
  if (legal.captured) return 'capture';
  if (legal.piece === 'p' && CENTRE.has(legal.to)) return 'centre';
  if (HOME[legal.from] && HOME[legal.from] === legal.piece) return 'develop';
  const after = new Chess(fenBefore);
  try {
    after.move({ from: legal.from, to: legal.to, promotion: legal.promotion });
  } catch {
    return 'general';
  }
  if (after.isCheckmate()) return 'mate';
  if (after.isCheck()) return 'check';
  return 'general';
}

/** One comment, ready for the room's chat log. */
export function commentFor({ fenBefore, playedSan, best, played, afterScore, humanSign, mateAgainst }) {
  const grade = gradeMove({
    playedSan,
    bestSan: best ? best.san : null,
    bestScore: best ? best.score : null,
    afterScore,
    humanSign,
    mateAgainst,
  });
  // The facts are what the comment is built from: the piece that moved, what
  // it attacks, what it left hanging, what the engine's move would have done.
  const facts = played ? factsFor(Chess, fenBefore, played) : null;
  const bestFacts = best && best.from ? factsFor(Chess, fenBefore, best) : null;
  return {
    kind: 'comment',
    grade,
    san: playedSan,
    best: best ? best.san : null,
    // the squares of the move he would have played, so the browser can draw
    // it on the board instead of only naming it
    bestFrom: best && best.from ? best.from : null,
    bestTo: best && best.to ? best.to : null,
    reason: best ? reasonFor(fenBefore, best) : 'general',
    facts,
    bestFacts,
    threat: facts ? facts.threatBefore : threatsFor(Chess, fenBefore),
    ts: Date.now(),
  };
}
