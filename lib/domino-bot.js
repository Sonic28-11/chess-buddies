// الكمبيوتر اللي بيقعد قصادك في الدومينو.
//
// It sees only what a person sitting opposite would see: the line on the table
// and its two open ends, its own hand, how many tiles the other side is holding,
// how many are left face down in the boneyard, and every tile that has already
// been played. Never the other hand: every judgement about the opponent is an
// average over hands that fit what is public, which is exactly what a person at
// the table is doing in their head.
//
// Three levels, the way the chess side has them:
//   easy    no counting at all, and it slips and plays something random
//   medium  one look ahead, over a handful of hands the opponent could be holding
//   strong  plays the round out to its end many times over and takes the move
//           that wins most often
//
// The simulation uses the real rules from domino.js, so a rollout cannot invent a
// move the rules would refuse.

import { clone, legalFor, legalMoves, canPlay, pips, handPips, other, play } from './domino.js';

export const LEVELS = {
  easy: { samples: 0, slips: 0.55, rollout: false },
  medium: { samples: 8, slips: 0.05, rollout: false },
  strong: { samples: 40, slips: 0, rollout: true },
};

export const BOT_LEVELS = Object.keys(LEVELS);

const idOf = (tile) => `${Math.min(tile[0], tile[1])}-${Math.max(tile[0], tile[1])}`;

function shuffle(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Every tile the bot cannot see: the other hand and the boneyard together. */
export function unseenPool(state, seat) {
  const seen = new Set();
  for (const tile of state.hands[seat] || []) seen.add(idOf(tile));
  for (const tile of state.board || []) seen.add(idOf([tile.a, tile.b]));
  const pool = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      if (!seen.has(`${a}-${b}`)) pool.push([a, b]);
    }
  }
  return pool;
}

/** What the bot is allowed to know, in one object, for the tests to check. */
export function botView(state, seat) {
  return {
    seat,
    hand: (state.hands[seat] || []).map((t) => [...t]),
    board: (state.board || []).map((t) => ({ a: t.a, b: t.b })),
    boneyard: (state.boneyard || []).length,
    foeCount: (state.hands[other(seat)] || []).length,
    openingTile: state.openingTile ? [...state.openingTile] : null,
    played: (state.log || []).filter((e) => e.tile).map((e) => [...e.tile]),
  };
}

/**
 * A hand-blind score for one move: what it sheds, whether the ends it leaves are
 * ends this hand can follow, and what stays in the hand if the round ends here.
 */
function blindScore(state, seat, move) {
  const board = state.board.map((t) => ({ a: t.a, b: t.b }));
  if (!board.length) board.push({ a: move.tile[0], b: move.tile[1] });
  else if (move.end === 'l') {
    const left = board[0].a;
    const placed = move.tile[1] === left ? { a: move.tile[0], b: move.tile[1] } : { a: move.tile[1], b: move.tile[0] };
    board.unshift(placed);
  } else {
    const right = board[board.length - 1].b;
    const placed = move.tile[0] === right ? { a: move.tile[0], b: move.tile[1] } : { a: move.tile[1], b: move.tile[0] };
    board.push(placed);
  }
  const hand = (state.hands[seat] || []).filter((t) => !(t[0] === move.tile[0] && t[1] === move.tile[1]));
  const ends = { left: board[0].a, right: board[board.length - 1].b };
  const fits = hand.filter((t) => t[0] === ends.left || t[1] === ends.left || t[0] === ends.right || t[1] === ends.right).length;
  if (!hand.length) return 1000;
  return pips(move.tile) * 1.2 - handPips(hand) * 0.25 + fits * 3 - (fits ? 0 : 6);
}

function bestBy(list, score) {
  let best = null;
  for (const item of list) {
    const value = score(item);
    if (!best || value > best.value) best = { item, value };
  }
  return best ? best.item : null;
}

/** The quick move the rollouts play with: shed weight, keep an end you can use. */
function greedyMove(state, seat) {
  const moves = legalFor(state, seat);
  if (!moves.length) return null;
  return bestBy(moves, (move) => blindScore(state, seat, move));
}

/** Hands the opponent could be holding, given only what is public. */
function sampleStates(state, seat, samples, rand) {
  const pool = unseenPool(state, seat);
  const foeCount = (state.hands[other(seat)] || []).length;
  const out = [];
  for (let i = 0; i < samples; i++) {
    const mixed = shuffle(pool, rand);
    const base = clone(state);
    base.hands[other(seat)] = mixed.slice(0, foeCount).map((t) => [...t]);
    base.boneyard = mixed.slice(foeCount).map((t) => [...t]);
    out.push(base);
  }
  return out;
}

/** One look ahead: did the move shut him out, and what is left in this hand. */
function onePlyValue(state, seat) {
  if (state.status !== 'playing') {
    if (!state.result || !state.result.winner) return 0;
    return state.result.winner === seat ? 400 + state.result.points : -(400 + state.result.points);
  }
  const foe = other(seat);
  const foeMoves = legalMoves(state.board, state.hands[foe] || []).length;
  const mine = handPips(state.hands[seat] || []);
  const free = state.boneyard.length > 0;
  return -mine * 0.4 - foeMoves * 6 - (foeMoves === 0 && !free ? 30 : 0) + (state.turn === seat ? 4 : 0);
}

/** Play the round out with the quick move on both sides, and see who takes it. */
function rolloutValue(state, seat) {
  const sim = clone(state);
  for (let step = 0; step < 200 && sim.status === 'playing'; step++) {
    const move = greedyMove(sim, sim.turn);
    if (!move) break;
    if (!play(sim, sim.turn, move).ok) break;
  }
  if (sim.status === 'playing' || !sim.result) return 0;
  if (!sim.result.winner) return 0;
  return sim.result.winner === seat ? sim.result.points : -sim.result.points;
}

/**
 * The move the computer plays. `rand` is passed in so a test can make it
 * predictable, and so a test can check that it never depends on the other hand.
 */
export function chooseMove(state, seat, level = 'medium', rand = Math.random) {
  const cfg = LEVELS[level] || LEVELS.medium;
  const moves = legalFor(state, seat);
  if (!moves.length) return null;
  const asMove = (move) => ({ tile: [move.tile[0], move.tile[1]], end: move.end });

  if (cfg.slips && rand() < cfg.slips) {
    return asMove(moves[Math.floor(rand() * moves.length) % moves.length]);
  }
  if (!cfg.samples) return asMove(greedyMove(state, seat) || moves[0]);

  const bases = sampleStates(state, seat, cfg.samples, rand);
  const scored = [];
  for (const move of moves) {
    let total = 0;
    let seen = 0;
    for (const base of bases) {
      const copy = clone(base);
      if (!play(copy, seat, move).ok) continue;
      total += cfg.rollout ? rolloutValue(copy, seat) : onePlyValue(copy, seat);
      seen += 1;
    }
    if (!seen) continue;
    scored.push({ move, value: total / seen + blindScore(state, seat, move) * 0.02 });
  }
  if (!scored.length) return asMove(moves[0]);
  const best = bestBy(scored, (row) => row.value);
  return asMove(best.move);
}
