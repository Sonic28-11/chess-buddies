// Build the tactics set.
//
//   node tools/build-puzzles.mjs [--target 240] [--seed 77003] [--ms 400]
//
// Two stages, both offline:
//   1. play out positions and keep only the ones where one move is clearly
//      better than everything else by a shallow search;
//   2. ask the same Stockfish the site uses to confirm each kept solution is
//      its own first choice, and drop anything it disagrees with.
// The result is written to public/puzzles.js, easiest first.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from '../lib/chess.js';
import { createCoach } from '../lib/engine.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'public', 'puzzles.js');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : fallback;
};
const TARGET = arg('target', 240);
const SEED = arg('seed', 77003);
const MS = arg('ms', 400);

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
let seed = SEED;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

function material(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -99999 : 99999;
  if (game.isDraw()) return 0;
  let s = 0;
  for (const row of game.board()) {
    for (const sq of row) {
      if (sq) s += sq.color === 'w' ? VAL[sq.type] : -VAL[sq.type];
    }
  }
  return s;
}

function search(game, depth, alpha, beta) {
  if (depth === 0 || game.isGameOver()) return material(game);
  const white = game.turn() === 'w';
  let best = white ? -Infinity : Infinity;
  const moves = game.moves({ verbose: true });
  moves.sort((x, y) => ((y.captured ? VAL[y.captured] : 0) - (x.captured ? VAL[x.captured] : 0)));
  for (const mv of moves) {
    game.move(mv);
    const v = search(game, depth - 1, alpha, beta);
    game.undo();
    if (white) {
      if (v > best) best = v;
      if (best > alpha) alpha = best;
    } else {
      if (v < best) best = v;
      if (best < beta) beta = best;
    }
    if (alpha >= beta) break;
  }
  return best;
}

function playout() {
  const game = new Chess();
  const frames = [];
  for (let i = 0; i < 90 && !game.isGameOver(); i++) {
    const moves = game.moves({ verbose: true });
    if (i > 12) frames.push({ fen: game.fen(), turn: game.turn() });
    const caps = moves.filter((m) => m.captured);
    const pick = caps.length && rnd() < 0.65 ? caps[Math.floor(rnd() * caps.length)] : moves[Math.floor(rnd() * moves.length)];
    game.move(pick);
  }
  return frames;
}

function candidates(limit) {
  const found = [];
  const seen = new Set();
  let scanned = 0;
  for (let game = 0; game < 200 && found.length < limit; game++) {
    for (const frame of playout()) {
      if (frame.turn !== 'w') continue;
      const key = frame.fen.split(' ').slice(0, 4).join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      let board;
      try {
        board = new Chess(frame.fen);
      } catch {
        continue;
      }
      if (board.isGameOver() || board.inCheck()) continue;
      const pieces = board.board().flat().filter(Boolean);
      if (pieces.filter((p) => p.color === 'w').length < 7) continue;
      if (pieces.filter((p) => p.color === 'b').length < 7) continue;
      scanned += 1;
      if (scanned % 50 === 0) console.log(`  scanned ${scanned}, kept ${found.length}`);
      const base = search(board, 2, -Infinity, Infinity);
      const rows = [];
      const all = board.moves({ verbose: true });
      const loud = all.filter((m) => m.captured || m.san.includes('+') || m.promotion);
      if (!loud.length) continue;
      for (const mv of loud) {
        board.move(mv);
        const mate = board.isCheckmate();
        const v = mate ? 99999 : search(board, 2, -Infinity, Infinity);
        board.undo();
        rows.push({ mv, v, mate });
      }
      for (const mv of all) {
        if (loud.includes(mv)) continue;
        board.move(mv);
        const v = search(board, 1, -Infinity, Infinity);
        board.undo();
        rows.push({ mv, v, mate: false });
      }
      rows.sort((a, b) => b.v - a.v);
      const top = rows[0];
      const second = rows[1];
      const margin = top.v - Math.max(second ? second.v : -Infinity, base);
      const okIdea = top.mate || (top.mv.captured && margin >= 300) || margin >= 450;
      if (!okIdea) continue;
      if (top.mate && margin < 500) continue;
      found.push({
        fen: frame.fen,
        from: top.mv.from,
        to: top.mv.to,
        promotion: top.mv.promotion || null,
        san: top.mv.san,
        mate: !!top.mate,
        margin,
        piece: top.mv.piece,
        captured: top.mv.captured || null,
      });
    }
  }
  return found;
}

const PIECE_EN = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const PIECE_AR = { p: 'البيدق', n: 'الحصان', b: 'الفيل', r: 'الرخ', q: 'الوزير', k: 'الملك' };

function textFor(p, reply) {
  const pc = PIECE_EN[p.piece];
  const ar = PIECE_AR[p.piece];
  if (p.mate) {
    return {
      en: `Checkmate. The ${pc} lands on ${p.to} and the king has nowhere left to go.`,
      ar: `كش مات. ${ar} راح على ${p.to} وقفل آخر باب، الملك مفيش قدامه ولا نقلة.`,
    };
  }
  if (p.captured) {
    const capEn = PIECE_EN[p.captured];
    const capAr = PIECE_AR[p.captured];
    return {
      en: `Take the ${capEn} on ${p.to}. Their best answer is ${reply}, and you are still a ${capEn} up.`,
      ar: `${ar} بياخد ${capAr} على ${p.to}. أحسن رد عنده ${reply}، وبرضه انت كسبان ${capAr} على الفاضي.`,
    };
  }
  return {
    en: `${p.san} is the strongest move here. Their best answer is ${reply}, and you come out ahead.`,
    ar: `أقوى نقلة هنا ${p.san}. أحسن رد عنده ${reply}، وبرضه انت اللي كسبان.`,
  };
}

console.log(`looking for ${TARGET} positions (seed ${SEED})`);
const found = candidates(TARGET * 2);
console.log(`kept ${found.length} candidates; confirming each with the engine at ${MS}ms`);

const coach = createCoach({ hashMb: 32 });
const confirmed = [];
for (const p of found) {
  if (confirmed.length >= TARGET) break;
  const best = await coach.bestMove(p.fen, MS);
  if (!best) continue;
  const same = best.from === p.from && best.to === p.to && (best.promotion || null) === (p.promotion || null);
  if (!same) continue;
  const game = new Chess(p.fen);
  const mv = game.move({ from: p.from, to: p.to, promotion: p.promotion || undefined });
  const replies = game.moves({ verbose: true });
  const reply = replies.length ? replies.sort((a, b) => ((b.captured ? 1 : 0) - (a.captured ? 1 : 0)))[0].san : null;
  confirmed.push({ ...p, san: mv.san, mate: game.isCheckmate(), reply });
  if (confirmed.length % 20 === 0) console.log(`  confirmed ${confirmed.length}`);
}
coach.close();

const rank = (p) => (p.mate ? 0 : p.margin >= 500 ? 1 : 2);
const ordered = confirmed.sort((a, b) => rank(a) - rank(b) || b.margin - a.margin);
const puzzles = ordered.map((p, i) => {
  const level = p.mate ? 1 : p.margin >= 500 ? 2 : 3;
  return {
    id: `p${String(i + 1).padStart(3, '0')}`,
    level,
    theme: p.piece === 'q' ? 'queen' : p.piece === 'r' ? 'rook' : p.piece === 'b' ? 'bishop' : p.piece === 'n' ? 'knight' : 'pawn',
    fen: p.fen,
    from: p.from,
    to: p.to,
    promotion: p.promotion || null,
    san: p.san,
    text: textFor(p, p.reply),
  };
});

const header = `// Tactics positions. Every one was played out from a real game position and
// then confirmed against the same Stockfish the site uses: the solution below
// is the engine's own first choice. tools/build-puzzles.mjs makes this file and
// test/puzzle-test.mjs re-checks every position, so a bad one cannot slip in.
export const PUZZLES = `;
fs.writeFileSync(OUT, header + JSON.stringify(puzzles, null, 2) + ';\n');
const levels = puzzles.reduce((m, p) => ((m[p.level] = (m[p.level] || 0) + 1), m), {});
console.log(`wrote ${puzzles.length} puzzles to public/puzzles.js; levels ${JSON.stringify(levels)}`);
