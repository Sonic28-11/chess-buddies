// The analysis page's brain, without a browser: reading a PGN, grading moves,
// the accuracy maths, the habits it reports and the positions it trains on.
import { Chess } from '../lib/chess.js';
import {
  parsePgn,
  buildReport,
  toWhiteCp,
  winPercent,
  gradeOfWin,
  gradeOf,
  accuracyFor,
  harmonicMean,
  patternsFor,
  trainingDeck,
  acrossGames,
  gameSummary,
  adviceFor,
  sanFor,
  pawns,
} from '../public/analysis-core.js';
import { STRINGS, timesInGames } from '../public/i18n.js';

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass += 1;
    console.log('  ok   ' + label);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 240) : ''}`);
  }
}

/* ------------------------------------------------------------------- pgn */

const FOOLS = `[Event "Live Chess"]
[Site "Chess.com"]
[White "leo28_11"]
[Black "someone"]
[Result "0-1"]

1. f3 {[%clk 0:09:58]} e5 2. g4 {[%clk 0:09:55]} Qh4# 0-1`;

const parsed = parsePgn(Chess, FOOLS);
ok(parsed.ok, 'a chess.com PGN reads');
ok(parsed.plies.length === 4, 'four plies', parsed.plies.length);
ok(parsed.plies[0].san === 'f3' && parsed.plies[3].san === 'Qh4#', 'the moves come back as san');
ok(parsed.plies[1].moveNumber === 1 && parsed.plies[1].color === 'b', 'black keeps the move number of the pair');
ok(/^rnbqkbnr/.test(parsed.plies[0].fenBefore), 'the first position is the start');
ok(parsed.headers.White === 'leo28_11', 'headers survive', parsed.headers.White);
ok(parsePgn(Chess, 'not a game at all').ok === false, 'junk is refused');
ok(parsePgn(Chess, '').ok === false, 'empty is refused');

/* ---------------------------------------------------------------- scores */

ok(toWhiteCp({ cp: 120 }, 'w') === 120, 'white score stays as it is');
ok(toWhiteCp({ cp: 120 }, 'b') === -120, 'a black score turns around');
ok(toWhiteCp({ mate: 3 }, 'w') > 19000, 'mate for white is a win for white');
ok(toWhiteCp({ mate: -3 }, 'b') > 19000, 'mate for black is a win for black');
ok(winPercent(0) === 50, 'a level position is 50%', winPercent(0));
ok(winPercent(400) > winPercent(100) && winPercent(-400) < winPercent(-100), 'win chance follows the eval');
ok(gradeOfWin(4) === 'fine' && gradeOfWin(6) === 'inaccuracy' && gradeOfWin(12) === 'mistake' && gradeOfWin(25) === 'blunder', 'the win bands');
ok(gradeOf(600) === 'blunder', 'the pawn bands still exist');
ok(accuracyFor(30, 30, 'w') > 99.9, 'the engine move is 100%', accuracyFor(30, 30, 'w'));
ok(accuracyFor(30, -300, 'w') < 40, 'throwing a piece is not');
ok(Math.abs(harmonicMean([100, 100, 100]) - 100) < 0.001, 'harmonic mean of equal moves');
ok(harmonicMean([100, 20]) < 33.4, 'one bad move pulls the game down', harmonicMean([100, 20]));
ok(harmonicMean([]) === 0, 'no moves, no accuracy');

/* ---------------------------------------------------------------- report */

// A game where white throws the queen on move 2 and black does nothing wrong.
const pgn = `[White "me"]
[Black "them"]
[Result "0-1"]

1. e4 e5 2. Qh5 Nc6 3. Qxf7+ Kxf7 0-1`;
const game = parsePgn(Chess, pgn);
const N = game.plies.length;
// evals[i] = the engine's answer for the position before move i
const evals = [
  { cp: 20, bestUci: 'e2e4', bestSan: 'e4' }, // start, white to move
  { cp: -20, bestUci: 'e7e5', bestSan: 'e5' }, // after e4, black to move
  { cp: 30, bestUci: 'g1f3', bestSan: 'Nf3' }, // white to move (played Qh5)
  { cp: 40, bestUci: 'b8c6', bestSan: 'Nc6' }, // black to move
  { cp: 900, bestUci: 'h5e5', bestSan: 'Qxe5+' }, // white to move (played Qxf7+)
  { cp: 900, bestUci: null, bestSan: null }, // black to move after the capture
  { cp: null, mate: 0, bestUci: null, bestSan: null }, // white is mated? no: black recaptures
];
const report = buildReport({ plies: game.plies, evals: evals.slice(0, N + 1) });
ok(report.moves.length === N, 'one record per move', report.moves.length);
ok(report.moves[0].tag === 'fine', 'a normal first move is fine', report.moves[0].tag);
ok(report.moves[2].san === 'Qh5' && report.moves[2].tag !== 'fine', 'Qh5 is graded down', report.moves[2].tag);
ok(report.moves[2].bestSan === 'Nf3', 'and says what was better', report.moves[2].bestSan);
ok(report.counts.w.blunder + report.counts.w.mistake + report.counts.w.inaccuracy >= 1, 'white has something counted', report.counts.w);
ok(report.accuracy.w < 100 && report.accuracy.w > 0, 'white accuracy is a number below 100', report.accuracy.w);
ok(report.turning && report.turning.color === 'w', 'the game turned on a white move', report.turning);
ok(report.graph.length === N + 1, 'the graph has one point per position', report.graph.length);

// The sign bug that would flip every black move: black's own good move must
// not be graded as a loss.
const blackOk = report.moves.find((m) => m.san === 'Nc6');
ok(blackOk && blackOk.tag === 'fine', 'a black move that keeps the eval is fine', blackOk && blackOk.tag);

/* -------------------------------------------------------------- patterns */

const hang = parsePgn(Chess, `[White "me"]
[Black "them"]

1. e4 e5 2. Bc4 Nf6 3. Nf3 Nxe4 0-1`);
const hangEvals = [
  { cp: 20, bestUci: 'e2e4', bestSan: 'e4' },
  { cp: -20, bestUci: 'e7e5', bestSan: 'e5' },
  { cp: 20, bestUci: 'g1f3', bestSan: 'Nf3' },
  { cp: -20, bestUci: 'b8c6', bestSan: 'Nc6' },
  { cp: 900, bestUci: 'f3e5', bestSan: 'Nxe5' }, // white to move and winning
  { cp: 900, bestUci: 'f6e4', bestSan: 'Nxe4' }, // after Nf3 black is the one winning
  { cp: 900, bestUci: null, bestSan: null },
];
const hangReport = buildReport({ plies: hang.plies, evals: hangEvals.slice(0, hang.plies.length + 1) });
const wPatterns = hangReport.patterns.w;
ok(wPatterns.some((p) => p.key === 'hanging'), 'a piece left hanging is caught', wPatterns.map((p) => p.key));
ok(wPatterns[0].examples.length >= 1, 'and comes with an example');
const advice = adviceFor(wPatterns);
ok(advice.length >= 1 && advice[0].startsWith('an.advice.'), 'advice points at an i18n key', advice);
ok(STRINGS.ar[advice[0]] && STRINGS.en[advice[0]], 'and the advice exists in both languages');

const deck = trainingDeck(hangReport.moves, 'w', 5);
ok(deck.length >= 1, 'there are positions to train on', deck.length);
ok(deck[0].fen && deck[0].bestSan, 'a training position carries the board and the answer', deck[0]);

const softDeck = trainingDeck(report.moves, 'w', 5);
ok(softDeck.length >= 1, 'a game with only slips still fills the deck', softDeck.length);

/* ---------------------------------------------------------------- history */

const summary = gameSummary({ label: 'me - them', color: 'w', report: hangReport, headers: hang.headers, id: 'x1' });
ok(summary.accuracy === Math.round(hangReport.accuracy.w * 10) / 10, 'the stored accuracy is the one on screen');
ok(summary.patterns.length === hangReport.patterns.w.length, 'patterns are stored with the game');
const across = acrossGames([summary, { ...summary, id: 'x2', label: 'second' }]);
ok(across.length === summary.patterns.length, 'the same habit across games is one row', across.length);
ok(across[0].count >= 2 && across[0].games === 2, 'counted once per game', across[0]);

/* ------------------------------------------------------------------ misc */

ok(pawns(674) === '6.7', 'pawns are shown in pawns', pawns(674));
ok(sanFor(Chess, new Chess().fen(), 'e2e4') === 'e4', 'a uci move has a san name');
ok(sanFor(Chess, new Chess().fen(), 'e2e5') === null, 'an illegal move has none');
ok(patternsFor([], 'w').length === 0, 'no moves, no habits');

// Every string the page asks for must exist in both languages.
const keys = Object.keys(STRINGS.en).filter((k) => k.startsWith('an.') || k.startsWith('pc.') || k === 'tab.analysis');
const missingAr = keys.filter((k) => !STRINGS.ar[k]);
const missingEn = keys.filter((k) => !STRINGS.en[k]);
ok(keys.length > 60, 'the page has its own words', keys.length);
ok(missingAr.length === 0, 'nothing is missing in Arabic', missingAr.slice(0, 5));
ok(missingEn.length === 0, 'nothing is missing in English', missingEn.slice(0, 5));
ok(timesInGames(1, 1) === 'once in one game', 'counting once in one game', timesInGames(1, 1));
ok(timesInGames(3, 2) === '3 times in 2 games', 'counting in English', timesInGames(3, 2));

const arabicSample = ['an.title', 'an.sub', 'an.patterns', 'an.training.answer', 'an.advice.hanging', 'pc.q'].map((k) => STRINGS.ar[k]);
ok(arabicSample.every((v) => /[\u0600-\u06FF]/.test(v)), 'Arabic is written in Arabic', arabicSample);

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
