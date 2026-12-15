// الدومينو — the rules, on the server, in one place.
//
// Egyptian dominoes: a 28-tile double-six set, two players, fourteen tiles
// each, nothing to draw. Points are counted in fives: whoever makes the two open
// ends add up to 5, 10, 15 or 20 takes that many. A round ends when someone puts
// down their last tile, or when neither side can play; the winner then takes the
// loser's remaining pips, rounded down to the nearest five, and the first to 100
// takes the match.
//
// Everything here is pure: no clock, no sockets, no storage. server.js holds the
// state, this file decides what is legal and what it is worth.

export const TARGET = 100;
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

/** A fresh round: fourteen each, and the holder of 6-6 starts. */
export function newRound({ rand = Math.random, round = 1, scores = { w: 0, b: 0 }, starter = null } = {}) {
  const pool = shuffled(rand);
  const hands = { w: pool.slice(0, 14), b: pool.slice(14, 28) };
  let turn = starter;
  if (!turn) {
    if (hands.w.some((t) => t[0] === 6 && t[1] === 6)) turn = 'w';
    else if (hands.b.some((t) => t[0] === 6 && t[1] === 6)) turn = 'b';
    else {
      // No double six in play: the heaviest double, then the highest tile.
      const heaviest = (hand) => hand.reduce((best, t) => (pips(t) > pips(best) ? t : best), [0, 0]);
      turn = pips(heaviest(hands.w)) >= pips(heaviest(hands.b)) ? 'w' : 'b';
    }
  }
  return {
    round,
    scores: { w: Number(scores.w) || 0, b: Number(scores.b) || 0 },
    hands,
    board: [],
    turn,
    log: [],
    status: 'playing',
    result: null,
  };
}

/** Put a tile down. Returns { ok: false, error } when the move is not allowed. */
export function play(state, seat, move) {
  if (!state || state.status !== 'playing') return { ok: false, error: 'game is over' };
  if (seat !== 'w' && seat !== 'b') return { ok: false, error: 'spectators cannot play' };
  if (state.turn !== seat) return { ok: false, error: 'not your turn' };
  const tile = move && move.tile;
  if (!Array.isArray(tile) || tile.length !== 2) return { ok: false, error: 'no tile' };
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
  const sum = open.left + open.right;
  const points = sum > 0 && sum % 5 === 0 ? sum : 0;
  if (points) state.scores[seat] += points;
  state.log.push({
    seat,
    tile: [placed.a, placed.b],
    end: placedAt,
    points,
    sum,
    ts: Date.now(),
  });

  // Out of tiles: the round is his.
  if (!state.hands[seat].length) {
    finishRound(state, { winner: seat, reason: 'domino' });
    return { ok: true, points, ends: open };
  }

  // Nobody can move: the board is closed, and the lighter hand takes it.
  const foe = seat === 'w' ? 'b' : 'w';
  const mine = canPlay(state.board, state.hands[seat]);
  const theirs = canPlay(state.board, state.hands[foe]);
  if (!mine && !theirs) {
    const minePips = handPips(state.hands[seat]);
    const foePips = handPips(state.hands[foe]);
    if (minePips === foePips) finishRound(state, { winner: null, reason: 'blocked' });
    else finishRound(state, { winner: minePips < foePips ? seat : foe, reason: 'blocked' });
    return { ok: true, points, ends: open };
  }

  state.turn = theirs ? foe : seat;
  if (!theirs) {
    state.log.push({ seat: foe, pass: true, ts: Date.now() });
  }
  return { ok: true, points, ends: open };
}

/** Close the round: the loser's pips, in fives, to the winner. */
function finishRound(state, { winner, reason }) {
  const other = winner === 'w' ? 'b' : winner === 'b' ? 'w' : null;
  let gained = 0;
  if (winner && other) {
    const loserPips = handPips(state.hands[other]);
    gained = reason === 'domino'
      ? Math.floor(loserPips / 5) * 5
      : Math.floor(Math.abs(loserPips - handPips(state.hands[winner])) / 5) * 5;
    state.scores[winner] += gained;
  }
  const matchOver = Math.max(state.scores.w, state.scores.b) >= TARGET;
  state.status = matchOver ? 'matchOver' : 'roundOver';
  state.result = {
    winner,
    reason,
    points: gained,
    scores: { ...state.scores },
    hands: { w: state.hands.w.map((t) => [...t]), b: state.hands.b.map((t) => [...t]) },
  };
}

/** Deal the next round, keeping the scores. The round's winner starts. */
export function nextRound(state, rand = Math.random) {
  const starter = state.result && state.result.winner ? state.result.winner : null;
  const fresh = newRound({ rand, round: (state.round || 1) + 1, scores: state.scores, starter });
  return fresh;
}

/* --------------------------------------------------------------------- coach */

/**
 * The owner's hint: the move to play, and the facts behind it. A small look
 * ahead, not a search: what this move scores now, whether it shuts the opponent
 * out, what the opponent can score straight back, and whether it finishes the
 * round. Only the server calls this, and only for the account the coach is
 * allowed for.
 */
export function bestMove(state, seat) {
  const moves = legalMoves(state.board, state.hands[seat]);
  if (!moves.length) return null;
  const foe = seat === 'w' ? 'b' : 'w';
  const scored = moves.map((move) => {
    const copy = clone(state);
    const before = copy.scores[seat];
    const out = play(copy, seat, move);
    if (!out.ok) return null;
    const gained = copy.scores[seat] - before;
    const ends = endsOf(copy.board);
    const finishes = copy.status !== 'playing' && copy.result && copy.result.winner === seat;
    const blocked = copy.status === 'playing' && !canPlay(copy.board, copy.hands[foe]);
    // What the opponent can take straight back, on the ends we just made.
    let reply = 0;
    if (copy.status === 'playing' && !blocked) {
      for (const back of legalMoves(copy.board, copy.hands[foe])) {
        const after = clone(copy);
        const foeBefore = after.scores[foe];
        if (play(after, foe, back).ok) reply = Math.max(reply, after.scores[foe] - foeBefore);
      }
    }
    const roundPoints = finishes && copy.result ? copy.result.points : 0;
    const value =
      gained * 10 +
      roundPoints * 2 +
      (finishes ? 40 : 0) +
      (blocked ? 12 : 0) -
      reply * 8 +
      pips(move.tile) * 0.4 -
      handPips(copy.hands[seat]) * 0.15;
    return {
      tile: [move.tile[0], move.tile[1]],
      end: ends ? move.end : 'r',
      points: gained,
      sum: ends ? ends.left + ends.right : pips(move.tile),
      finishes: !!finishes,
      blocks: !!blocked,
      reply,
      roundPoints,
      value,
    };
  }).filter(Boolean);
  if (!scored.length) return null;
  scored.sort((a, b) => b.value - a.value);
  const best = scored[0];
  return {
    tile: best.tile,
    end: best.end,
    points: best.points,
    sum: best.sum,
    finishes: best.finishes,
    blocks: best.blocks,
    reply: best.reply,
    roundPoints: best.roundPoints,
  };
}

export function clone(state) {
  return {
    round: state.round,
    scores: { ...state.scores },
    hands: { w: state.hands.w.map((t) => [...t]), b: state.hands.b.map((t) => [...t]) },
    board: state.board.map((t) => ({ a: t.a, b: t.b })),
    turn: state.turn,
    log: state.log.slice(),
    status: state.status,
    result: state.result ? { ...state.result } : null,
  };
}
