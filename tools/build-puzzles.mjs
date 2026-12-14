// Build the tactics set.
//
//   node tools/build-puzzles.mjs [--target 300] [--budget 100] [--ms 350]
//
// Two passes, both offline:
//   easy    small random positions where exactly one move is mate in one
//   harder  positions played out from a real game, kept only where one move is
//           clearly better than everything else by a shallow search
// Then the same Stockfish the site uses confirms each kept solution is its own
// first choice, and anything it disagrees with is dropped.
//
// It is resumable: everything confirmed is kept in a bank file, so a short run
// tops up the bank and a later run continues instead of starting again. Each
// run stops after --budget seconds and writes public/puzzles.js from the bank.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from '../lib/chess.js';
import { createCoach } from '../lib/engine.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'public', 'puzzles.js');
const BANK = path.join(HERE, '.puzzle-bank.json');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : fallback;
};
const TARGET = arg('target', 300);
const BUDGET = arg('budget', 100) * 1000;
const MS = arg('ms', 350);
const started = Date.now();
const outOfTime = () => Date.now() - started > BUDGET;

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
let seed = arg('seed', Date.now() % 1000000);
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

const FILES = 'abcdefgh';
const sqName = (f, r) => FILES[f] + (r + 1);

// ---------------------------------------------------------------- easy pass
// Built from the shapes a beginner actually meets: a king with its pawns in
// front of it and one heavy piece to break in. Each candidate is kept only when
// exactly one move is mate in one, so the answer is not a matter of taste.
const TEMPLATES = [
  { black: [['k', 'g8'], ['p', 'f7'], ['p', 'g7'], ['p', 'h7']] },
  { black: [['k', 'g8'], ['p', 'g7'], ['p', 'h7']] },
  { black: [['k', 'h8'], ['p', 'g7'], ['p', 'h7']] },
  { black: [['k', 'a8'], ['p', 'a7'], ['p', 'b7']] },
  { black: [['k', 'g8'], ['p', 'f7'], ['p', 'g7'], ['p', 'h7'], ['r', 'a8']] },
];

/** A position is only usable if the side not to move is not already in check. */
function legalForEngine(fen) {
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return false;
  }
  if (game.isGameOver()) return false;
  if (game.isCheck()) return false;
  const rows = game.board();
  let kingSquare = null;
  for (let r = 0; r < 8 && !kingSquare; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = rows[r][f];
      if (sq && sq.type === 'k' && sq.color === 'b') {
        kingSquare = FILES[f] + (8 - r);
        break;
      }
    }
  }
  if (!kingSquare) return false;
  return !game.isAttacked(kingSquare, 'w');
}

function fenFrom(pieces) {
  const rows = Array.from({ length: 8 }, () => Array(8).fill(''));
  for (const [type, square, color] of pieces) {
    const f = FILES.indexOf(square[0]);
    const r = Number(square[1]) - 1;
    if (f < 0 || r < 0 || r > 7) return null;
    if (rows[7 - r][f]) return null;
    rows[7 - r][f] = color === 'w' ? type.toUpperCase() : type;
  }
  const board = rows.map((row) => row.map((c) => c || '1').join('')).join('/').replace(/1+/g, (m) => String(m.length));
  return `${board} w - - 0 1`;
}

function easyCandidates() {
  const out = [];
  const squares = [];
  for (const f of FILES) for (let r = 1; r <= 8; r++) squares.push(f + r);
  for (const template of TEMPLATES) {
    for (const attacker of ['q', 'r']) {
      for (const at of squares) {
        for (const kingAt of ['g1', 'b1', 'c2']) {
          const pieces = [
            ...template.black.map(([type, square]) => [type, square, 'b']),
            ['k', kingAt, 'w'],
            [attacker, at, 'w'],
          ];
          const fen = fenFrom(pieces);
          if (!fen) continue;
          let game;
          try {
            game = new Chess(fen);
          } catch {
            continue;
          }
          if (game.isGameOver() || game.inCheck()) continue;
          if (!legalForEngine(fen)) continue;
          const mates = [];
          for (const mv of game.moves({ verbose: true })) {
            game.move(mv);
            const mate = game.isCheckmate();
            game.undo();
            if (mate) mates.push(mv);
          }
          if (mates.length !== 1) continue;
          const mv = mates[0];
          out.push({ fen, from: mv.from, to: mv.to, promotion: mv.promotion || null, san: mv.san, mate: true, margin: 9999, piece: mv.piece, captured: mv.captured || null, level: 1 });
        }
      }
    }
  }
  return out;
}

// -------------------------------------------------------------- harder pass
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

function harderCandidate(fen) {
  if (!legalForEngine(fen)) return null;
  const board = new Chess(fen);
  if (board.isGameOver() || board.inCheck()) return null;
  const pieces = board.board().flat().filter(Boolean);
  if (pieces.filter((p) => p.color === 'w').length < 7) return null;
  if (pieces.filter((p) => p.color === 'b').length < 7) return null;
  const base = search(board, 2, -Infinity, Infinity);
  const rows = [];
  const all = board.moves({ verbose: true });
  const loud = all.filter((m) => m.captured || m.san.includes('+') || m.promotion);
  if (!loud.length) return null;
  for (const mv of loud) {
    board.move(mv);
    const mate = board.isCheckmate();
    const v = mate ? 99999 : search(board, 2, -Infinity, Infinity);
    board.undo();
    rows.push({ mv, v, mate });
  }
  // The quiet moves are not searched here: the engine confirmation below is the
  // real gate, and it drops anything where a quiet move was better.
  rows.sort((a, b) => b.v - a.v);
  const top = rows[0];
  const second = rows[1];
  const margin = top.v - Math.max(second ? second.v : -Infinity, base);
  const okIdea = top.mate || (top.mv.captured && margin >= 250) || margin >= 400;
  if (!okIdea) return null;
  if (top.mate && margin < 500) return null;
  const level = top.mate ? 1 : top.mv.captured && margin < 500 ? 2 : 3;
  return {
    fen,
    from: top.mv.from,
    to: top.mv.to,
    promotion: top.mv.promotion || null,
    san: top.mv.san,
    mate: !!top.mate,
    margin,
    piece: top.mv.piece,
    captured: top.mv.captured || null,
    level,
  };
}

// ------------------------------------------------------------------- bank
let bank = [];
try {
  bank = JSON.parse(fs.readFileSync(BANK, 'utf8'));
} catch {
  bank = [];
}
const seen = new Set(bank.map((p) => p.fen.split(' ').slice(0, 4).join(' ')));
const add = (p) => {
  if (!p) return false;
  const key = p.fen.split(' ').slice(0, 4).join(' ');
  if (seen.has(key)) return false;
  seen.add(key);
  bank.push(p);
  return true;
};

// --recheck forgets the earlier confirmations so the whole bank is put to the
// engine again, a slice per run, at whatever --ms this run asks for.
if (process.argv.includes('--recheck')) {
  for (const p of bank) p.confirmed = false;
  console.log(`re-checking all ${bank.length} bank entries at ${MS}ms`);
}

const countLevel = (n) => bank.filter((p) => p.level === n).length;
console.log(`bank has ${bank.length} (easy ${countLevel(1)}, medium ${countLevel(2)}, hard ${countLevel(3)}), target ${TARGET}`);

// fill the easy rung first: a beginner should always have somewhere to start
const easy = easyCandidates();
for (const p of easy) {
  if (countLevel(1) >= Math.min(70, Math.round(TARGET * 0.25))) break;
  add(p);
}
console.log(`after easy pass: ${bank.length} in the bank (easy ${countLevel(1)})`);

// then the harder ones from real game positions
let scanned = 0;
const noScan = process.argv.includes('--noscan');
while (!noScan && bank.length < TARGET && Date.now() - started < BUDGET * 0.75) {
  for (const frame of playout()) {
    if (frame.turn !== 'w') continue;
    const key = frame.fen.split(' ').slice(0, 4).join(' ');
    if (seen.has(key)) continue;
    scanned += 1;
    add(harderCandidate(frame.fen));
    if (bank.length >= TARGET || Date.now() - started > BUDGET * 0.75) break;
  }
}
console.log(`scan pass done: scanned ${scanned}, bank ${bank.length}`);

// ------------------------------------------------- confirm with the engine
const coach = createCoach({ hashMb: 32 });
let checked = 0;
for (const p of [...bank]) {
  if (outOfTime()) break;
  if (p.confirmed) continue;
  let best = null;
  try {
    best = await coach.bestMove(p.fen, MS);
  } catch {
    best = null;
  }
  checked += 1;
  if (!best) {
    bank = bank.filter((x) => x !== p);
    seen.delete(p.fen.split(' ').slice(0, 4).join(' '));
    continue;
  }
  const same = best.from === p.from && best.to === p.to && (best.promotion || null) === (p.promotion || null);
  if (!same) {
    bank = bank.filter((x) => x !== p);
    seen.delete(p.fen.split(' ').slice(0, 4).join(' '));
    continue;
  }
  const game = new Chess(p.fen);
  const mv = game.move({ from: p.from, to: p.to, promotion: p.promotion || undefined });
  const replies = game.moves({ verbose: true });
  p.reply = replies.length ? replies.sort((a, b) => ((b.captured ? 1 : 0) - (a.captured ? 1 : 0)))[0].san : null;
  p.san = mv.san;
  p.mate = game.isCheckmate();
  p.confirmed = true;
}
coach.close();
console.log(`engine checked ${checked} this run; ${bank.filter((p) => p.confirmed).length} confirmed in the bank`);
fs.writeFileSync(BANK, JSON.stringify(bank, null, 1));

// ------------------------------------------------------------------- write
const PIECE_EN = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const PIECE_AR = { p: 'البيدق', n: 'الحصان', b: 'الفيل', r: 'الرخ', q: 'الوزير', k: 'الملك' };

function textFor(p) {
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
      en: `Take the ${capEn} on ${p.to}. Their best answer is ${p.reply}, and you are still a ${capEn} up.`,
      ar: `${ar} بياخد ${capAr} على ${p.to}. أحسن رد عنده ${p.reply}، وبرضه انت كسبان ${capAr} على الفاضي.`,
    };
  }
  return {
    en: `${p.san} is the strongest move here. Their best answer is ${p.reply}, and you come out ahead.`,
    ar: `أقوى نقلة هنا ${p.san}. أحسن رد عنده ${p.reply}، وبرضه انت اللي كسبان.`,
  };
}

const confirmed = bank.filter((p) => p.confirmed);
const rank = (p) => p.level;
const ordered = confirmed.sort((a, b) => rank(a) - rank(b) || (b.margin || 0) - (a.margin || 0));
const puzzles = ordered.map((p, i) => ({
  id: `p${String(i + 1).padStart(3, '0')}`,
  level: p.level,
  theme: p.piece === 'q' ? 'queen' : p.piece === 'r' ? 'rook' : p.piece === 'b' ? 'bishop' : p.piece === 'n' ? 'knight' : 'pawn',
  fen: p.fen,
  from: p.from,
  to: p.to,
  promotion: p.promotion || null,
  san: p.san,
  text: textFor(p),
}));

const header = `// Tactics positions. Every one was played out or built, then confirmed against
// the same Stockfish the site uses: the solution below is the engine's own
// first choice. tools/build-puzzles.mjs makes this file and test/puzzle-test.mjs
// re-checks the positions, so a bad one cannot slip in.
export const PUZZLES = `;
fs.writeFileSync(OUT, header + JSON.stringify(puzzles, null, 2) + ';\n');
const levels = puzzles.reduce((m, p) => ((m[p.level] = (m[p.level] || 0) + 1), m), {});
console.log(`wrote ${puzzles.length} puzzles; levels ${JSON.stringify(levels)}; ${Math.round((Date.now() - started) / 1000)}s`);
