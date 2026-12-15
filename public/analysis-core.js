// The thinking part of the analysis page: turn a finished game into numbers.
//
// Nothing here touches the DOM, the network or the engine. The page hands in
// the moves of a game and one engine answer per position, and gets back the
// per-move grades, the accuracy, where the game turned, the habits that keep
// showing up, and the positions worth training on.
//
// The maths is the published one, not invented: the win-percentage curve and
// the accuracy formula are the ones Lichess uses (see winPercent/accuracyFor),
// and the grade bands are the usual 0.5 / 1.0 / 2.0 pawns.

export const MATE_CP = 20000;
export const BANDS = { inaccuracy: 50, mistake: 100, blunder: 200 };

/* ------------------------------------------------------------------ scores */

/**
 * One engine answer to centipawns from white's side.
 * `answer` is { cp, mate } as the engine reports it, i.e. from the side to move.
 */
export function toWhiteCp(answer, turn) {
  if (!answer) return 0;
  let stm;
  if (answer.mate !== null && answer.mate !== undefined && Number.isFinite(answer.mate)) {
    const size = MATE_CP - Math.min(99, Math.abs(answer.mate)) * 100;
    stm = answer.mate > 0 ? size : -size;
  } else {
    stm = Number.isFinite(answer.cp) ? answer.cp : 0;
  }
  return turn === 'b' ? -stm : stm;
}

/** The mean that punishes a single bad move: n / sum(1/x). */
export function harmonicMean(values) {
  const list = (values || []).filter((v) => Number.isFinite(v));
  if (!list.length) return 0;
  const sum = list.reduce((total, v) => total + 1 / Math.max(1, v), 0);
  return list.length / sum;
}

/** Lichess' win-percentage curve: -1000cp is not "slightly worse", it is lost. */
export function winPercent(cp) {
  const clamped = Math.max(-1500, Math.min(1500, Number(cp) || 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

/** One move's accuracy, from the win chance it gave up. 100 is a perfect move. */
export function accuracyFor(bestCp, playedCp, color) {
  const sign = color === 'b' ? -1 : 1;
  const before = winPercent(bestCp * sign);
  const after = winPercent(playedCp * sign);
  const drop = Math.max(0, before - after);
  const raw = 103.1668 * Math.exp(-0.04354 * drop) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

/**
 * Grading by how much of the win chance the move gave away, not by raw pawns:
 * three pawns down but already lost is not a blunder, and one pawn can be the
 * whole game when the position is level. Bands: 5, 10 and 20 points of win.
 */
export function gradeOfWin(winDrop) {
  if (winDrop >= 20) return 'blunder';
  if (winDrop >= 10) return 'mistake';
  if (winDrop >= 5) return 'inaccuracy';
  return 'fine';
}

/** The name of a centipawn loss, in the three bands everyone uses. */
export function gradeOf(lossCp) {
  if (lossCp >= BANDS.blunder) return 'blunder';
  if (lossCp >= BANDS.mistake) return 'mistake';
  if (lossCp >= BANDS.inaccuracy) return 'inaccuracy';
  return 'fine';
}

/** Pawns, one decimal, for a sentence a person reads. */
export function pawns(cp) {
  const n = Math.abs(Number(cp) || 0) / 100;
  return n >= 10 ? n.toFixed(0) : n.toFixed(1);
}

/* -------------------------------------------------------------------- moves */

/**
 * Read a PGN into the plies the rest of this file works on.
 * `Chess` is the site's chess.js; it is passed in so this module stays usable
 * from Node tests as well as from the browser.
 */
export function parsePgn(Chess, pgn) {
  const text = String(pgn || '').trim();
  if (!text) return { ok: false, error: 'empty' };
  const game = new Chess();
  try {
    game.loadPgn(text);
  } catch {
    return { ok: false, error: 'bad-pgn' };
  }
  const history = game.history({ verbose: true });
  if (!history.length) return { ok: false, error: 'no-moves' };
  const headers = typeof game.getHeaders === 'function' ? game.getHeaders() : game.header();
  const plies = history.map((m, i) => {
    const parts = String(m.before || '').split(' ');
    return {
      ply: i,
      moveNumber: Number(parts[5]) || 1,
      color: m.color,
      san: m.san,
      uci: m.lan || `${m.from}${m.to}${m.promotion || ''}`,
      from: m.from,
      to: m.to,
      piece: m.piece,
      captured: m.captured || null,
      promotion: m.promotion || null,
      flags: m.flags || '',
      fenBefore: m.before,
      fenAfter: m.after,
    };
  });
  return { ok: true, headers, plies, finalFen: game.fen(), startFen: plies[0].fenBefore };
}

/* ------------------------------------------------------------------- report */

function emptyCounts() {
  return { blunder: 0, mistake: 0, inaccuracy: 0, fine: 0 };
}

/**
 * The whole read of one game.
 * `evals[i]` is the engine's answer for `plies[i].fenBefore`; `evals[N]` is the
 * answer for the position after the last move. Each answer carries the best
 * move as uci and as san, so a mistake can say what was better.
 */
export function buildReport({ plies, evals }) {
  const moves = [];
  const counts = { w: emptyCounts(), b: emptyCounts() };
  const perMove = { w: [], b: [] };
  let turning = null;

  for (let i = 0; i < plies.length; i++) {
    const ply = plies[i];
    const before = evals[i] || null;
    const after = evals[i + 1] || null;
    const other = ply.color === 'w' ? 'b' : 'w';
    const bestW = toWhiteCp(before, ply.color);
    // The answer for the position after the move belongs to the other side.
    // When he played the engine's own move there is nothing to measure: the two
    // searches can disagree by noise, and calling that a blunder would be a lie.
    const playedBest = before && before.bestUci && before.bestUci === ply.uci;
    const playedW = playedBest ? bestW : toWhiteCp(after, other);
    const sign = ply.color === 'b' ? -1 : 1;
    const lossCp = Math.max(0, Math.round((bestW - playedW) * sign));
    const winDrop = Math.max(0, winPercent(bestW * sign) - winPercent(playedW * sign));
    const tag = gradeOfWin(winDrop);
    const accuracy = accuracyFor(bestW, playedW, ply.color);
    counts[ply.color][tag] += 1;
    perMove[ply.color].push(accuracy);
    const record = {
      ...ply,
      bestUci: before ? before.bestUci || null : null,
      bestSan: before ? before.bestSan || null : null,
      replySan: after ? after.bestSan || null : null,
      evalBeforeW: bestW,
      evalAfterW: playedW,
      lossCp,
      winDrop,
      tag,
      accuracy,
    };
    moves.push(record);
    if (tag === 'blunder' || tag === 'mistake') {
      if (!turning || lossCp > turning.lossCp) {
        turning = {
          ply: i,
          moveNumber: ply.moveNumber,
          color: ply.color,
          san: ply.san,
          betterSan: record.bestSan,
          lossCp,
          tag,
          evalBeforeW: bestW,
          evalAfterW: playedW,
        };
      }
    }
  }

  // The game's accuracy is the harmonic mean of the moves, the way Lichess
  // does it: one disaster is not averaged away by forty easy moves.
  const accuracy = {
    w: harmonicMean(perMove.w),
    b: harmonicMean(perMove.b),
  };

  return {
    moves,
    counts,
    accuracy,
    turning,
    patterns: { w: patternsFor(moves, 'w'), b: patternsFor(moves, 'b') },
    graph: graphOf(evals, plies),
  };
}

/** The eval line under the summary: one point per position, clamped for drawing. */
export function graphOf(evals, plies) {
  const out = [];
  for (let i = 0; i < evals.length; i++) {
    const turn = i < plies.length ? plies[i].color : plies.length ? (plies[plies.length - 1].color === 'w' ? 'b' : 'w') : 'w';
    const cp = toWhiteCp(evals[i], turn);
    out.push(Math.max(-900, Math.min(900, cp)));
  }
  return out;
}

/* ----------------------------------------------------------------- patterns */

const PIECE_WORD = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

/**
 * The habits behind his mistakes, each one a thing a person can practise.
 * Only engine facts are used: was the reply a capture, was the best move a
 * capture, did he hand over a mate, when in the game did it happen.
 */
export function patternsFor(moves, color) {
  const mine = moves.filter((m) => m.color === color);
  const found = new Map();
  const bump = (key, move, extra = {}) => {
    const item = found.get(key) || { key, count: 0, examples: [] };
    item.count += 1;
    if (item.examples.length < 3) item.examples.push({ ...extra, moveNumber: move.moveNumber, san: move.san, bestSan: move.bestSan, lossCp: move.lossCp, ply: move.ply });
    found.set(key, item);
  };

  const sign = color === 'w' ? 1 : -1;
  mine.forEach((m, index) => {
    if (m.tag === 'fine') return;
    const reply = m.replySan || '';
    const best = m.bestSan || '';
    const matesAgainstHim = m.evalAfterW <= -19000;
    const hard = m.tag === 'mistake' || m.tag === 'blunder';

    if (hard && matesAgainstHim) bump('mate', m);
    if (m.tag === 'blunder' && /x/.test(reply)) bump('hanging', m, { took: reply });
    if (hard && /x/.test(best) && m.evalBeforeW * sign >= 80) bump('missed', m);
    if (m.piece === 'q' && index < 7) bump('earlyQueen', m);
    if (m.moveNumber <= 10 && hard) bump('opening', m);
    if (m.moveNumber > 10 && m.moveNumber < 30 && hard) bump('middlegame', m);
    if (m.moveNumber >= 30 && hard) bump('endgame', m);
  });

  return [...found.values()].sort((a, b) => b.count - a.count);
}

/** What to practise, from the habits, strongest first. Keys are i18n keys. */
export function adviceFor(patterns) {
  return patterns.slice(0, 3).map((p) => `an.advice.${p.key}`);
}

/* ----------------------------------------------------------------- training */

/**
 * Positions from his own game to think through: the worst moves first, and a
 * couple of calm ones so the deck is not all disasters.
 */
export function trainingDeck(moves, color, max = 12) {
  const hard = moves.filter((m) => m.color === color && (m.tag === 'mistake' || m.tag === 'blunder'));
  const soft = moves.filter((m) => m.color === color && m.tag === 'inaccuracy');
  const worst = [...hard, ...soft].sort((a, b) => b.lossCp - a.lossCp);
  const picked = [];
  const seen = new Set();
  for (const m of worst) {
    if (seen.has(m.fenBefore)) continue;
    seen.add(m.fenBefore);
    picked.push({
      fen: m.fenBefore,
      color,
      moveNumber: m.moveNumber,
      bestUci: m.bestUci,
      bestSan: m.bestSan,
      playedSan: m.san,
      lossCp: m.lossCp,
      tag: m.tag,
    });
    if (picked.length >= max) break;
  }
  return picked;
}

/* ------------------------------------------------------------------ history */

/** Fold one game's numbers into the running list of games he brought. */
export function gameSummary({ label, date, color, report, headers, url, id, accuracyFromSite }) {
  const mine = report.patterns[color] || [];
  return {
    id: id || null,
    url: url || null,
    label: label || '',
    date: date || null,
    color,
    accuracy: Math.round(report.accuracy[color] * 10) / 10,
    accuracyFromSite: accuracyFromSite === undefined ? null : accuracyFromSite,
    counts: report.counts[color],
    patterns: mine.map((p) => ({ key: p.key, count: p.count, examples: p.examples.slice(0, 2) })),
    deck: trainingDeck(report.moves, color, 8),
    result: headers && headers.Result ? headers.Result : null,
    white: headers && headers.White ? headers.White : null,
    black: headers && headers.Black ? headers.Black : null,
  };
}

/**
 * Across every game he has brought: which habits repeat, how often, in how many
 * games, and one concrete example of each.
 */
export function acrossGames(games) {
  const map = new Map();
  for (const game of games) {
    for (const p of game.patterns || []) {
      const item = map.get(p.key) || { key: p.key, count: 0, games: 0, examples: [] };
      item.count += p.count;
      item.games += 1;
      for (const example of p.examples || []) {
        if (item.examples.length >= 2) break;
        item.examples.push({
          game: game.label || '',
          moveNumber: example.moveNumber,
          san: example.san,
          bestSan: example.bestSan,
          took: example.took || null,
        });
      }
      map.set(p.key, item);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

/** Every training position from every game, worst first, capped. */
export function deckAcross(games, max = 20) {
  const all = [];
  const seen = new Set();
  for (const game of games) {
    for (const item of game.deck || []) {
      if (seen.has(item.fen)) continue;
      seen.add(item.fen);
      all.push({ ...item, game: game.label || '' });
    }
  }
  all.sort((a, b) => b.lossCp - a.lossCp);
  return all.slice(0, max);
}

/** "e2e4" -> "e4"-ish: what the engine's move is called on a board. */
export function sanFor(Chess, fen, uci) {
  if (!uci) return null;
  const game = new Chess(fen);
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  const legal = game.moves({ verbose: true }).find((m) => m.from === from && m.to === to && (m.promotion || null) === (promotion || null));
  return legal ? legal.san : null;
}

export const PIECE_KEYS = PIECE_WORD;
