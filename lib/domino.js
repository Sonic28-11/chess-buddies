// الدومينو — the rules, on the server, in one place.
//
// Egyptian dominoes, the 1v1 game the cafés play. A 28-tile double-six set:
// seven tiles each, the other fourteen face down in the boneyard. If you cannot
// play you draw from the boneyard until you can; you only pass when the boneyard
// is empty and nothing in your hand fits, and that is what makes a blocked round
// (القفلة) possible. Nothing is scored while the tiles are going down: the round
// is the only score. Going out pays the opponent's whole remaining hand; a
// blocked round pays the opponent's whole hand to the lighter side, and a tie
// pays nothing. The match is to 101.
//
// Where the published rules disagree, the choice is written down here:
//  * who opens: the highest double dealt (6-6 is the highest double, so this
//    covers both "6-6 if it was dealt" and "else the highest double"), and if no
//    double was dealt at all, the heaviest tile, higher face breaking a tie.
//  * after a blocked round the side that took it opens with any tile; after a
//    tied block nobody won, so the highest double dealt opens again.
//  * round one (and any round after a tied block) must open with that double;
//    a round the previous winner opens is free.
//
// Everything here is pure: no clock, no sockets, no storage. server.js holds the
// state, this file decides what is legal and what it is worth.

export const TARGET = 101;
export const HAND_SIZE = 7;
export const TILES = (() => {
  const out = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) out.push([a, b]);
  return out;
})();

/** A shuffled set. `rand` is passed in so a test can make it predictable. */
export function shuffled(rand = Math.random) {
  const pool = TILES.map((t) => [t[0], t[1]]);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export function pips(tile) {
  return (Number(tile && tile[0]) || 0) + (Number(tile && tile[1]) || 0);
}

export function handPips(hand) {
  return (hand || []).reduce((total, tile) => total + pips(tile), 0);
}

export function sameTile(a, b) {
  if (!a || !b) return false;
  return (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
}

export function tileId(tile) {
  return `${Math.min(tile[0], tile[1])}-${Math.max(tile[0], tile[1])}`;
}

export function other(seat) {
  return seat === 'w' ? 'b' : 'w';
}

/** The two open numbers, or null while the board is still empty. */
export function endsOf(board) {
  if (!board || !board.length) return null;
  return { left: board[0].a, right: board[board.length - 1].b };
}

/** Every way this hand can be played on this board. */
export function legalMoves(board, hand) {
  const ends = endsOf(board);
  const moves = [];
  for (const tile of hand || []) {
    if (!ends) {
      moves.push({ tile: [tile[0], tile[1]], end: 'r' });
      continue;
    }
    const [x, y] = tile;
    if (x === ends.left || y === ends.left) moves.push({ tile: [x, y], end: 'l' });
    if (x === ends.right || y === ends.right) moves.push({ tile: [x, y], end: 'r' });
  }
  return moves;
}

export function canPlay(board, hand) {
  return legalMoves(board, hand).length > 0;
}

/**
 * The side that opens, and the tile it must open with: the highest double dealt,
 * or the heaviest tile when the deal holds no double.
 */
export function openingOf(hands) {
  let double = null;
  for (const seat of ['w', 'b']) {
    for (const tile of hands[seat] || []) {
      if (tile[0] !== tile[1]) continue;
      if (!double || tile[0] > double.tile[0]) double = { seat, tile: [tile[0], tile[1]] };
    }
  }
  if (double) return double;
  let heavy = null;
  for (const seat of ['w', 'b']) {
    for (const tile of hands[seat] || []) {
      const score = pips(tile);
      const face = Math.max(tile[0], tile[1]);
      if (!heavy || score > heavy.score || (score === heavy.score && face > heavy.face)) {
        heavy = { seat, tile: [tile[0], tile[1]], score, face };
      }
    }
  }
  return heavy ? { seat: heavy.seat, tile: heavy.tile } : null;
}

/** A fresh round: seven each, fourteen in the boneyard, and the double opens. */
export function newRound({ rand = Math.random, round = 1, scores = { w: 0, b: 0 }, starter = null } = {}) {
  const pool = shuffled(rand);
  const hands = { w: pool.slice(0, HAND_SIZE), b: pool.slice(HAND_SIZE, HAND_SIZE * 2) };
  const boneyard = pool.slice(HAND_SIZE * 2);
  let turn = starter === 'w' || starter === 'b' ? starter : null;
  let openingTile = null;
  if (!turn) {
    const opener = openingOf(hands);
    turn = opener.seat;
    openingTile = opener.tile;
  }
  return {
    round,
    scores: { w: Number(scores.w) || 0, b: Number(scores.b) || 0 },
    hands,
    boneyard,
    board: [],
    turn,
    openingTile,
    log: [],
    status: 'playing',
    result: null,
  };
}

/** The moves a seat may actually play right now: the opening tile comes first. */
export function legalFor(state, seat) {
  const moves = legalMoves(state.board, state.hands[seat] || []);
  if (state.board.length || !state.openingTile) return moves;
  return moves.filter((move) => sameTile(move.tile, state.openingTile));
}

/** Draw until something fits, the way the rule says. Returns how many came out. */
function drawUntilPlayable(state, seat) {
  let drew = 0;
  while (!canPlay(state.board, state.hands[seat]) && state.boneyard.length) {
    state.hands[seat].push(state.boneyard.pop());
    drew += 1;
  }
  if (drew) state.log.push({ seat, draw: drew, ts: Date.now() });
  return drew;
}

/** Put a tile down. Returns { ok: false, error } when the move is not allowed. */
export function play(state, seat, move) {
  if (!state || state.status !== 'playing') return { ok: false, error: 'game is over' };
  if (seat !== 'w' && seat !== 'b') return { ok: false, error: 'spectators cannot play' };
  if (state.turn !== seat) return { ok: false, error: 'not your turn' };
  const tile = move && move.tile;
  if (!Array.isArray(tile) || tile.length !== 2) return { ok: false, error: 'no tile' };
  if (!state.board.length && state.openingTile && !sameTile(tile, state.openingTile)) {
    return { ok: false, error: 'the round opens with the double' };
  }
  const index = (state.hands[seat] || []).findIndex((t) => sameTile(t, tile));
  if (index < 0) return { ok: false, error: 'that tile is not in your hand' };

  const ends = endsOf(state.board);
  let placed;
  if (!ends) {
    placed = { a: tile[0], b: tile[1] };
  } else {
    const end = move.end === 'l' ? 'l' : 'r';
    if (end === 'l') {
      if (tile[1] === ends.left) placed = { a: tile[0], b: tile[1] };
      else if (tile[0] === ends.left) placed = { a: tile[1], b: tile[0] };
      else return { ok: false, error: 'that tile does not fit the left end' };
    } else {
      if (tile[0] === ends.right) placed = { a: tile[0], b: tile[1] };
      else if (tile[1] === ends.right) placed = { a: tile[1], b: tile[0] };
      else return { ok: false, error: 'that tile does not fit the right end' };
    }
  }

  state.hands[seat].splice(index, 1);
  const placedAt = !ends ? 0 : move.end === 'l' ? 'l' : 'r';
  if (placedAt === 'l') state.board.unshift(placed);
  else state.board.push(placed);
  const open = endsOf(state.board);
  state.log.push({ seat, tile: [placed.a, placed.b], end: placedAt, ends: open, ts: Date.now() });

  // Out of tiles: the round is his, and the other hand is the prize.
  if (!state.hands[seat].length) {
    finishRound(state, { winner: seat, reason: 'domino' });
    return { ok: true, ends: open };
  }

  advance(state, seat);
  return { ok: true, ends: endsOf(state.board) };
}

/**
 * Hand the turn over the way the rules do it: the other side draws until it can
 * play. Only when the boneyard is empty and neither side can move is the round
 * blocked.
 */
function advance(state, seat) {
  const foe = other(seat);
  drawUntilPlayable(state, foe);
  if (canPlay(state.board, state.hands[foe])) {
    state.turn = foe;
    return;
  }
  if (canPlay(state.board, state.hands[seat])) {
    state.log.push({ seat: foe, pass: true, ts: Date.now() });
    state.turn = seat;
    return;
  }
  const mine = handPips(state.hands.w);
  const theirs = handPips(state.hands.b);
  const winner = mine === theirs ? null : mine < theirs ? 'w' : 'b';
  finishRound(state, { winner, reason: 'blocked' });
}

/**
 * Close the round. Whoever takes it takes the other side's whole remaining hand,
 * unrounded, whether the round was gone out or blocked. A tied block pays
 * nothing.
 */
function finishRound(state, { winner, reason }) {
  let gained = 0;
  if (winner === 'w' || winner === 'b') {
    gained = handPips(state.hands[other(winner)]);
    state.scores[winner] += gained;
  }
  const matchOver = Math.max(state.scores.w, state.scores.b) >= TARGET;
  state.status = matchOver ? 'matchOver' : 'roundOver';
  state.result = {
    winner: winner === 'w' || winner === 'b' ? winner : null,
    reason,
    points: gained,
    scores: { ...state.scores },
    hands: { w: state.hands.w.map((t) => [...t]), b: state.hands.b.map((t) => [...t]) },
  };
}

/** Deal the next round, keeping the scores. The side that took the round starts. */
export function nextRound(state, rand = Math.random) {
  const took = state.result && (state.result.winner === 'w' || state.result.winner === 'b') ? state.result.winner : null;
  return newRound({ rand, round: (state.round || 1) + 1, scores: state.scores, starter: took });
}

/* --------------------------------------------------------------------- coach */

/**
 * The owner's hint: the move to play, and the facts behind it. A small look
 * ahead, not a search: whether it finishes the round, whether it shuts the other
 * side out, what it leaves in his hand, and how many ways the other side can
 * answer. Only the server calls this, and only for the account the coach is
 * allowed for.
 */
export function bestMove(state, seat) {
  const moves = legalFor(state, seat);
  if (!moves.length) return null;
  const foe = other(seat);
  const scored = moves.map((move) => {
    const copy = clone(state);
    if (!play(copy, seat, move).ok) return null;
    const over = copy.status !== 'playing' && copy.result;
    const wins = !!over && copy.result.winner === seat;
    const finishes = wins && copy.result.reason === 'domino';
    const blocks = wins && copy.result.reason === 'blocked';
    const loses = !!over && copy.result.winner === foe;
    const foePips = handPips(copy.hands[foe]);
    const foeMoves = copy.status === 'playing' ? legalMoves(copy.board, copy.hands[foe]).length : 0;
    const keeps = copy.status === 'playing' && canPlay(copy.board, copy.hands[seat]);
    const foeNearOut = copy.hands[foe].length <= 1 && foeMoves > 0;
    const value =
      (wins ? 500 + foePips : 0) -
      (loses ? 400 : 0) +
      pips(move.tile) * 0.6 -
      handPips(copy.hands[seat]) * 0.25 +
      (keeps ? 5 : -5) -
      foeMoves * 1.5 -
      (foeNearOut ? 60 : 0);
    return {
      tile: [move.tile[0], move.tile[1]],
      end: move.end,
      finishes,
      blocks,
      keeps,
      foeMoves,
      pips: pips(move.tile),
      value,
    };
  }).filter(Boolean);
  if (!scored.length) return null;
  scored.sort((a, b) => b.value - a.value);
  const best = scored[0];
  return {
    tile: best.tile,
    end: best.end,
    finishes: best.finishes,
    blocks: best.blocks,
    keeps: best.keeps,
    foeMoves: best.foeMoves,
    pips: best.pips,
  };
}

export function clone(state) {
  return {
    round: state.round,
    scores: { ...state.scores },
    hands: { w: state.hands.w.map((t) => [...t]), b: state.hands.b.map((t) => [...t]) },
    boneyard: (state.boneyard || []).map((t) => [...t]),
    board: state.board.map((t) => ({ a: t.a, b: t.b })),
    turn: state.turn,
    openingTile: state.openingTile ? [...state.openingTile] : null,
    log: state.log.slice(),
    status: state.status,
    result: state.result ? { ...state.result } : null,
  };
}
