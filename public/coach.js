// What a move actually does, read off the board instead of a phrase book.
//
// Every comment Eslam makes is built from these facts: the piece that moved,
// where it went, what it now attacks, what it is defending, what it left
// hanging, what the opponent was already threatening, and what the engine's
// move would have done instead. The facts are language-free; the sentence is
// put together in the browser, so the same board produces a different line
// every time instead of the same stored compliment.
//
// The module takes the Chess class as an argument so the server (lib/chess.js)
// and the browser (/vendor/chess.js) can both use this one file.

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CENTRE = new Set(['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5']);
const HOME = { b1: 'n', g1: 'n', c1: 'b', f1: 'b', b8: 'n', g8: 'n', c8: 'b', f8: 'b' };

function piecesOf(game, color) {
  const out = [];
  const board = game.board();
  for (const row of board) {
    for (const cell of row) {
      if (cell && cell.color === color) out.push({ type: cell.type, square: cell.square, color: cell.color });
    }
  }
  return out;
}

function attackersOf(game, square, color) {
  try {
    return game.attackers(square, color) || [];
  } catch {
    return [];
  }
}

function defended(game, square, color) {
  return attackersOf(game, square, color).length > 0;
}

/** The pieces the moved piece now looks at, and the ones it now covers. */
function reachOf(game, square, color) {
  const enemy = color === 'w' ? 'b' : 'w';
  const attacks = [];
  const defends = [];
  for (const p of piecesOf(game, enemy)) {
    if (attackersOf(game, p.square, color).includes(square)) attacks.push({ type: p.type, square: p.square });
  }
  for (const p of piecesOf(game, color)) {
    if (p.square === square) continue;
    if (attackersOf(game, p.square, color).includes(square)) defends.push({ type: p.type, square: p.square });
  }
  return { attacks, defends };
}

/** Own pieces left where the opponent can take them for less than they are worth. */
function hanging(game, color) {
  const enemy = color === 'w' ? 'b' : 'w';
  const out = [];
  for (const p of piecesOf(game, color)) {
    if (p.type === 'k') continue;
    const theirs = attackersOf(game, p.square, enemy);
    if (!theirs.length) continue;
    const mine = attackersOf(game, p.square, color);
    const cheapest = Math.min(...theirs.map((sq) => VALUE[(game.get(sq) || {}).type] || 9));
    if (VALUE[p.type] < 3) continue; // a loose pawn is not worth a sentence
    if (!mine.length || cheapest < VALUE[p.type]) out.push({ type: p.type, square: p.square, undefended: !mine.length });
  }
  return out;
}

/** The first thing the side to move could do about it: a mate, or a free piece. */
export function threatsFor(Chess, fen) {
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return null;
  }
  const color = game.turn();
  let best = null;
  let moves = [];
  try {
    moves = game.moves({ verbose: true });
  } catch {
    return null;
  }
  for (const mv of moves) {
    if (!mv.captured) continue;
    const gain = VALUE[mv.captured] - (mv.captured ? 0 : 0);
    const probe = new Chess(fen);
    let played;
    try {
      played = probe.move({ from: mv.from, to: mv.to, promotion: mv.promotion || undefined });
    } catch {
      continue;
    }
    const recapture = attackersOf(probe, mv.to, color === 'w' ? 'b' : 'w').length > 0;
    if (probe.isCheckmate()) {
      return { kind: 'mate', from: mv.from, to: mv.to, san: mv.san };
    }
    const worth = gain - (recapture ? VALUE[played.piece] : 0);
    if (worth > 0 && (!best || worth > best.worth)) {
      best = { kind: 'capture', from: mv.from, to: mv.to, san: mv.san, piece: played.piece, captured: mv.captured, worth };
    }
  }
  return best;
}

/**
 * Facts about one move, read from the position it was played in.
 * Returns null when the move cannot be replayed.
 */
export function factsFor(Chess, fenBefore, move) {
  if (!fenBefore || !move || !move.from || !move.to) return null;
  let game;
  try {
    game = new Chess(fenBefore);
  } catch {
    return null;
  }
  const color = game.turn();
  const piece = game.get(move.from);
  if (!piece) return null;
  const before = { threats: threatsFor(Chess, fenBefore) };
  let played;
  try {
    played = game.move({ from: move.from, to: move.to, promotion: move.promotion || undefined });
  } catch {
    return null;
  }
  if (!played) return null;
  const after = game; // mutated in place
  const reach = reachOf(after, move.to, color);
  const facts = {
    piece: played.piece,
    color,
    from: played.from,
    to: played.to,
    san: played.san,
    captured: played.captured || null,
    promotion: played.promotion || null,
    castle: played.flags.includes('k') ? 'k' : played.flags.includes('q') ? 'q' : null,
    check: after.isCheck(),
    mate: after.isCheckmate(),
    centre: played.piece === 'p' && CENTRE.has(played.to),
    home: HOME[played.from] === played.piece,
    attacks: reach.attacks,
    defends: reach.defends,
    hanging: hanging(after, color),
    theirHanging: hanging(after, color === 'w' ? 'b' : 'w'),
    threatBefore: before.threats,
    threatNow: threatsFor(Chess, after.fen()),
    gameOver: after.isGameOver(),
  };
  return facts;
}

/** A plain description of what is on the board, for a lesson's hint bubble. */
export function boardSummary(Chess, fen) {
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return null;
  }
  const mine = piecesOf(game, 'w').filter((p) => p.type !== 'k');
  const theirs = piecesOf(game, 'b').filter((p) => p.type !== 'k');
  const kingSquare = (color) => (piecesOf(game, color).find((p) => p.type === 'k') || {}).square || '';
  return {
    turn: game.turn(),
    mine,
    theirs,
    myKing: kingSquare('w'),
    theirKing: kingSquare('b'),
    hanging: hanging(game, 'w'),
    theirHanging: hanging(game, 'b'),
    check: game.isCheck(),
    moves: game.moves().length,
  };
}
