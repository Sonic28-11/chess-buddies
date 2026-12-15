// الدومينو: the rules on their own, then the room over HTTP.
//
// The rules under test are the published Egyptian 1v1 ones: seven each and a
// fourteen-tile boneyard, draw until you can play, nothing scored during play,
// the round pays the opponent's whole hand, a blocked round pays the whole hand
// to the lighter side, and the match is to 101.
//
//   node test/domino-test.mjs
//
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TILES,
  TARGET,
  HAND_SIZE,
  newRound,
  nextRound,
  play,
  legalMoves,
  legalFor,
  canPlay,
  openingOf,
  endsOf,
  pips,
  handPips,
  bestMove,
  clone,
} from '../lib/domino.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8196);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-domino');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass += 1;
    console.log('  ok   ' + label);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 300) : ''}`);
  }
}

/* ------------------------------------------------------------------- rules */

ok(TILES.length === 28, 'a double-six set is 28 tiles', TILES.length);
ok(TILES.every((t) => t[0] <= t[1] && t[1] <= 6), 'every tile is ordered and inside the set');
ok(new Set(TILES.map((t) => `${t[0]}-${t[1]}`)).size === 28, 'no tile repeats');
ok(TARGET === 101, 'the match is to 101', TARGET);
ok(HAND_SIZE === 7, 'a hand is seven tiles', HAND_SIZE);

/* -------------------------------------------------------------- the deal */

const round = newRound({ rand: () => 0.5 });
ok(round.hands.w.length === 7 && round.hands.b.length === 7, 'seven tiles each', [round.hands.w.length, round.hands.b.length]);
ok(round.boneyard.length === 14, 'fourteen face down in the boneyard', round.boneyard.length);
const dealt = [...round.hands.w, ...round.hands.b, ...round.boneyard].map((t) => `${t[0]}-${t[1]}`);
ok(dealt.length === 28 && new Set(dealt).size === 28, 'the whole set is accounted for, none twice');
ok(round.status === 'playing' && round.board.length === 0, 'the board starts empty');
ok(round.scores.w === 0 && round.scores.b === 0, 'the scores start at nothing');

/* -------------------------------------------------------------- who opens */

const withDosh = { w: [[1, 2]], b: [[6, 6], [0, 0]] };
ok(openingOf(withDosh).seat === 'b' && openingOf(withDosh).tile[0] === 6, 'the double six opens when it was dealt', openingOf(withDosh));
const noDosh = { w: [[5, 5]], b: [[3, 3]] };
ok(openingOf(noDosh).seat === 'w' && openingOf(noDosh).tile[0] === 5, 'with the dosh in the boneyard the highest double opens', openingOf(noDosh));
const noDoubles = { w: [[6, 5]], b: [[5, 4]] };
ok(openingOf(noDoubles).seat === 'w' && openingOf(noDoubles).tile[0] === 6, 'no doubles at all: the heaviest tile opens', openingOf(noDoubles));
const samePips = { w: [[5, 4]], b: [[6, 3]] };
ok(openingOf(samePips).seat === 'b', 'a tie on pips goes to the higher face', openingOf(samePips));

const opened = newRound({ rand: () => 0.5 });
const opener = openingOf(opened.hands);
ok(opened.turn === opener.seat, 'the deal makes that side the one on move', { turn: opened.turn, opener });
ok(JSON.stringify(opened.openingTile) === JSON.stringify(opener.tile), 'and the tile it must open with is on the table state', opened.openingTile);

// a hand-built position so the arithmetic is checkable by eye
function position({ hand, foeHand, board = [], turn = 'w', scores = { w: 0, b: 0 }, boneyard = [], openingTile = null }) {
  return {
    round: 1,
    scores: { ...scores },
    hands: { w: hand.map((t) => [...t]), b: foeHand.map((t) => [...t]) },
    boneyard: boneyard.map((t) => [...t]),
    board: board.map((t) => ({ a: t[0], b: t[1] })),
    turn,
    openingTile: openingTile ? [...openingTile] : null,
    log: [],
    status: 'playing',
    result: null,
  };
}

/* ------------------------------------------------------- the opening tile */

const openState = position({ hand: [[6, 6], [2, 3]], foeHand: [[1, 1]], openingTile: [6, 6] });
ok(legalFor(openState, 'w').length === 1, 'only the double may open the round', legalFor(openState, 'w'));
const wrongOpen = play(openState, 'w', { tile: [2, 3], end: 'r' });
ok(!wrongOpen.ok && /double/.test(wrongOpen.error), 'opening with anything else is refused', wrongOpen);
ok(play(openState, 'w', { tile: [6, 6], end: 'r' }).ok, 'the double goes down');
ok(openState.board.length === 1 && openState.board[0].a === 6 && openState.board[0].b === 6, 'and it is on the table', openState.board);
ok(openState.openingTile !== null, 'the requirement stays on the state for the record');

/* -------------------------------------------------------- matching and ends */

ok(legalMoves([], [[1, 2], [3, 4]]).length === 2, 'on an empty board every tile can go down');
const line = [{ a: 3, b: 5 }];
const moves = legalMoves(line, [[5, 1], [2, 3], [6, 6], [0, 1]]);
ok(moves.length === 2, 'only tiles that match an end are playable', moves);
ok(moves.some((m) => m.tile[0] === 5 && m.end === 'r'), 'a 5 can go on the open 5');
ok(moves.some((m) => m.tile[0] === 2 && m.end === 'l'), 'a 3 can go on the open 3');
ok(!moves.some((m) => m.tile[0] === 0), 'a tile that matches nothing is not offered');
ok(endsOf(line).left === 3 && endsOf(line).right === 5, 'the two open ends are read off the line');

// a turn out of order, a tile that is not yours, an end that does not fit
const s5 = position({ hand: [[1, 1]], foeHand: [[2, 2]], board: [[3, 4]] });
ok(!play(s5, 'b', { tile: [2, 2], end: 'l' }).ok, 'the wrong side cannot move');
ok(!play(s5, 'w', { tile: [2, 2], end: 'l' }).ok, 'a tile that is not in the hand is refused');
ok(!play(s5, 'w', { tile: [1, 1], end: 'l' }).ok, 'a tile that does not fit the end is refused');

/* ------------------------------------------------------- nothing for fives */

const five = position({ hand: [[2, 2], [6, 6]], foeHand: [[1, 1], [3, 4]], board: [[3, 2]] });
const outFive = play(five, 'w', { tile: [2, 2], end: 'r' });
ok(outFive.ok, 'a tile that makes five on the ends goes down', outFive);
ok(five.scores.w === 0 && five.scores.b === 0, 'and it scores nothing: the round is the only score', five.scores);
ok(!('points' in five.log[five.log.length - 1]), 'the log keeps no points during play', five.log);

/* ----------------------------------------------------------- the draw rule */

const drew = position({ hand: [[2, 2], [6, 6]], foeHand: [[5, 5]], board: [[3, 2]], boneyard: [[3, 6], [4, 4], [6, 6]] });
const drewOut = play(drew, 'w', { tile: [2, 2], end: 'r' });
ok(drewOut.ok, 'the move goes down', drewOut);
ok(drew.turn === 'b', 'the turn passes to the other side', drew.turn);
ok(drew.log.some((e) => e.seat === 'b' && e.draw === 3), 'the side that cannot play drew until it could', drew.log);
ok(drew.hands.b.length === 4, 'the drawn tiles are in its hand', drew.hands.b.length);
ok(drew.boneyard.length === 0, 'and they came out of the boneyard', drew.boneyard.length);
ok(!drew.log.some((e) => e.pass), 'nobody passed while the boneyard had tiles', drew.log);

const drewThenStuck = position({ hand: [[2, 2], [3, 3]], foeHand: [[5, 5]], board: [[3, 2]], boneyard: [[4, 4], [6, 6]] });
play(drewThenStuck, 'w', { tile: [2, 2], end: 'r' });
ok(drewThenStuck.log.some((e) => e.seat === 'b' && e.pass), 'with the boneyard empty and nothing fitting, that side passes', drewThenStuck.log);
ok(drewThenStuck.turn === 'w' && drewThenStuck.status === 'playing', 'and the turn comes back to the other side', { turn: drewThenStuck.turn, status: drewThenStuck.status });

/* --------------------------------------------------------- going out pays */

const s6 = position({ hand: [[5, 5]], foeHand: [[6, 4], [3, 0]], board: [[2, 5]] });
const out6 = play(s6, 'w', { tile: [5, 5], end: 'r' });
ok(out6.ok, 'the last tile goes down', out6);
ok(s6.status === 'roundOver', 'the round is over', s6.status);
ok(s6.result && s6.result.winner === 'w' && s6.result.reason === 'domino', 'the one who went out wins', s6.result);
ok(s6.result.points === 13, 'the other hand is paid whole: thirteen pips is thirteen points', s6.result);
ok(s6.scores.w === 13, 'and the score is the round', s6.scores);

/* ------------------------------------------------------------ the القفلة */

const s7 = position({ hand: [[6, 6], [5, 5]], foeHand: [[2, 2]], board: [[6, 4]] });
const out7 = play(s7, 'w', { tile: [6, 6], end: 'l' });
ok(out7.ok && s7.status === 'roundOver', 'a closed board ends the round', s7.status);
ok(s7.result.reason === 'blocked', 'and it says why', s7.result);
ok(s7.result.winner === 'b', 'the lighter hand takes a blocked round', s7.result);
ok(s7.result.points === 10 && s7.result.points !== 6, 'it takes the whole hand, not the difference', s7.result);
ok(s7.scores.b === 10, 'and the score says so', s7.scores);

const tie = position({ hand: [[2, 2], [5, 5]], foeHand: [[4, 6]], board: [[3, 2]] });
play(tie, 'w', { tile: [2, 2], end: 'r' });
ok(tie.status === 'roundOver' && tie.result.reason === 'blocked', 'equal hands close the round too', tie.result);
ok(tie.result.winner === null && tie.result.points === 0, 'a tied block pays nobody', tie.result);
ok(tie.scores.w === 0 && tie.scores.b === 0, 'and the scores do not move', tie.scores);

/* -------------------------------------------------------------- the match */

const s9 = position({ hand: [[5, 5]], foeHand: [[6, 6]], board: [[2, 5]], scores: { w: 88, b: 0 } });
play(s9, 'w', { tile: [5, 5], end: 'r' });
ok(s9.scores.w === 100, 'eighty eight plus twelve is a hundred', s9.scores);
ok(s9.status === 'roundOver', 'a hundred does not win: the target is 101', s9.status);

const s9b = position({ hand: [[5, 5]], foeHand: [[6, 6]], board: [[2, 5]], scores: { w: 90, b: 0 } });
play(s9b, 'w', { tile: [5, 5], end: 'r' });
ok(s9b.status === 'matchOver', 'past 101 the match is over', s9b.status);
ok(s9b.scores.w >= TARGET, 'the winner is past the target', s9b.scores);

/* --------------------------------------------------------- the next round */

const s10 = position({ hand: [[5, 5]], foeHand: [[6, 6]], board: [[2, 5]] });
play(s10, 'w', { tile: [5, 5], end: 'r' });
const next = nextRound(s10, () => 0.4);
ok(next.round === 2, 'the round number goes up', next.round);
ok(next.scores.w === s10.scores.w, 'the score carries over', next.scores);
ok(next.turn === 'w', 'the side that took the round starts the next one', next.turn);
ok(next.openingTile === null, 'and it may open with any tile', next.openingTile);
ok(next.hands.w.length === 7 && next.boneyard.length === 14, 'a fresh seven each and a full boneyard', [next.hands.w.length, next.boneyard.length]);

const afterTie = nextRound(tie, () => 0.4);
ok(afterTie.openingTile !== null, 'after a tied block the highest double opens again', afterTie.openingTile);

const afterBlock = nextRound(s7, () => 0.4);
ok(afterBlock.turn === 'b' && afterBlock.openingTile === null, 'after a blocked round the side that took it opens freely', { turn: afterBlock.turn, openingTile: afterBlock.openingTile });

/* ------------------------------------------------------------------- coach */

const hintState = position({ hand: [[2, 5], [6, 1], [3, 3]], foeHand: [[1, 1], [0, 4]], board: [[3, 2]], boneyard: [[2, 2], [5, 5]] });
const advice = bestMove(hintState, 'w');
ok(advice && Array.isArray(advice.tile), 'the coach answers with a tile', advice);
ok(legalMoves(hintState.board, hintState.hands.w).some((m) => m.tile[0] === advice.tile[0] && m.tile[1] === advice.tile[1]), 'and it is a tile that can actually go down', advice);
ok(!('points' in advice), 'the advice carries no fives, because there are none', advice);
ok(bestMove(position({ hand: [], foeHand: [[1, 1]] }), 'w') === null, 'no tiles, no advice');
const before = clone(hintState);
bestMove(hintState, 'w');
ok(JSON.stringify(before) === JSON.stringify(hintState), 'thinking does not change the game');

// the coach must not walk into the opening rule either
const openAdvice = bestMove(position({ hand: [[6, 6], [2, 3]], foeHand: [[1, 1]], openingTile: [6, 6] }), 'w');
ok(openAdvice && openAdvice.tile[0] === 6 && openAdvice.tile[1] === 6, 'the coach opens with the double it has to', openAdvice);

/* --------------------------------------------------------------------- api */

const srv = spawn(process.execPath, [SERVER], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stderr.on('data', (d) => process.stderr.write(d));
await new Promise((r) => setTimeout(r, 1200));

const person = () => ({ cookie: '' });
async function call(method, pathname, body, who) {
  const headers = { 'content-type': 'application/json' };
  if (who && who.cookie) headers.cookie = who.cookie;
  const res = await fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (who) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (set.length) who.cookie = set.map((c) => c.split(';')[0]).join('; ');
  }
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

try {
  const ownerKey = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;
  const owner = person();
  const friend = person();
  await call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1', ownerKey }, owner);
  await call('POST', '/api/session', { username: 'hager', password: 'friend-pass-1' }, friend);

  const made = await call('POST', '/api/rooms', { game: 'domino' }, owner);
  ok(made.status === 200 && made.data.code, 'a domino room is created', made.data);
  const code = made.data.code;

  const waiting = await call('GET', `/api/rooms/${code}`, undefined, owner);
  ok(waiting.data.game === 'domino', 'the room says it is domino', waiting.data.game);
  ok(waiting.data.status === 'waiting', 'it waits for the other side', waiting.data.status);
  ok(Array.isArray(waiting.data.hand) && waiting.data.hand.length === 7, 'the owner is dealt seven', waiting.data.hand && waiting.data.hand.length);
  ok(waiting.data.boneyard === 14, 'the boneyard count is public: fourteen', waiting.data.boneyard);
  ok(waiting.data.openingTile === null || waiting.data.openingTile.length === 2, 'the opening tile is on the state', waiting.data.openingTile);
  ok(waiting.data.foeCount === 0, 'nobody else is seated yet', waiting.data.foeCount);
  ok(waiting.data.target === TARGET, 'the room says what the match is to', waiting.data.target);

  const joined = await call('POST', `/api/rooms/${code}/join`, {}, friend);
  ok(joined.status === 200 && joined.data.status === 'playing', 'the friend sits down and it starts', joined.data.status);
  ok(joined.data.hand.length === 7, 'the friend gets seven too', joined.data.hand.length);
  ok(!('hands' in joined.data) && joined.data.foeCount === 7, 'the other hand is a count, not the tiles', joined.data.foeCount);
  ok(joined.data.boneyard === 14, 'and the boneyard is still fourteen', joined.data.boneyard);
  ok(!('boneyardTiles' in joined.data), 'the boneyard tiles themselves stay on the server', Object.keys(joined.data).length);
  ok(joined.data.foePips === null, 'the opponent pips stay hidden while the round runs', joined.data.foePips);
  ok(JSON.stringify(joined.data.hand) !== JSON.stringify(waiting.data.hand), 'each side was dealt a different seven');

  // who starts, and only that side may move
  const fresh = await call('GET', `/api/rooms/${code}`, undefined, owner);
  const first = fresh.data.turn === 'w' ? owner : friend;
  const second = first === owner ? friend : owner;
  const firstState = first === owner ? fresh.data : (await call('GET', `/api/rooms/${code}`, undefined, friend)).data;
  const opening = firstState.legal[0];
  ok(firstState.legal.length === 1, 'the opening move is the only legal one', firstState.legal);

  const secondState = (await call('GET', `/api/rooms/${code}`, undefined, second)).data;
  const early = await call('POST', `/api/rooms/${code}/domino`, { tile: secondState.hand[0], end: 'r' }, second);
  ok(early.status === 409, 'the side that is not on move is refused', early.data);

  const notDouble = firstState.hand.find((t) => t[0] !== opening.tile[0] || t[1] !== opening.tile[1]);
  if (notDouble) {
    const badOpen = await call('POST', `/api/rooms/${code}/domino`, { tile: notDouble, end: 'r' }, first);
    ok(badOpen.status === 400, 'a tile that is not the opening double is refused', badOpen.data);
  }

  const played = await call('POST', `/api/rooms/${code}/domino`, { tile: opening.tile, end: opening.end }, first);
  ok(played.status === 200, 'the double goes down over HTTP', played.data && played.data.board);
  ok(played.data.board.length === 1, 'the board has one tile', played.data.board && played.data.board.length);
  ok(played.data.turn !== firstState.you.color, 'the turn passes', played.data.turn);
  ok(played.data.scores.w === 0 && played.data.scores.b === 0, 'and nothing was scored on the way', played.data.scores);

  const cheat = await call('POST', `/api/rooms/${code}/domino`, { tile: [6, 6], end: 'r' }, second);
  ok(cheat.status === 400, 'a tile that is not in the hand is refused', cheat.data);

  // the coach: the friend gets nothing, the owner gets a tile that is legal
  const friendHint = await call('POST', `/api/rooms/${code}/hint`, {}, friend);
  ok(friendHint.status === 403, 'a normal account gets no coach', friendHint.data);

  // play on until it is the owner's turn
  for (let i = 0; i < 4; i++) {
    const mine = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
    if (mine.turn === mine.you.color) break;
    const theirs = (await call('GET', `/api/rooms/${code}`, undefined, friend)).data;
    const move = theirs.legal[0];
    if (!move) break;
    await call('POST', `/api/rooms/${code}/domino`, { tile: move.tile, end: move.end }, friend);
  }
  const onMove = (await call('GET', `/api/rooms/${code}`, undefined, owner)).data;
  const ownerHint = await call('POST', `/api/rooms/${code}/hint`, {}, owner);
  ok(onMove.turn === onMove.you.color, 'it is the owner turn', onMove.turn);
  ok(ownerHint.status === 200 && ownerHint.data.tile && Array.isArray(ownerHint.data.tile.tile), 'the owner gets a tile from the coach', ownerHint.data);
  ok(onMove.legal.some((m) => m.tile[0] === ownerHint.data.tile.tile[0] && m.tile[1] === ownerHint.data.tile.tile[1]), 'and it is one of his legal moves', ownerHint.data);
  const spect = await call('GET', `/api/rooms/${code}`, undefined, person());
  ok(spect.status === 401, 'no session, no state', spect.status);

  // a chess room still behaves like a chess room
  const chess = await call('POST', '/api/rooms', { color: 'w', time: 5 }, owner);
  const chessState = await call('GET', `/api/rooms/${chess.data.code}`, undefined, owner);
  ok(!chessState.data.game && chessState.data.fen, 'a chess room is unchanged', Object.keys(chessState.data).slice(0, 4));
} catch (err) {
  fails.push('crashed: ' + err.message);
  console.log('  FAIL crashed: ' + err.message);
} finally {
  srv.kill();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
