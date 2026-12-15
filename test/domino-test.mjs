// الدومينو: the rules on their own, then the room over HTTP.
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
  newRound,
  nextRound,
  play,
  legalMoves,
  canPlay,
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

const round = newRound({ rand: () => 0.5 });
ok(round.hands.w.length === 14 && round.hands.b.length === 14, 'fourteen each', [round.hands.w.length, round.hands.b.length]);
const dealt = [...round.hands.w, ...round.hands.b].map((t) => `${t[0]}-${t[1]}`);
ok(new Set(dealt).size === 28, 'all 28 tiles are dealt, none left over');
ok(['w', 'b'].includes(round.turn), 'somebody starts', round.turn);
ok(round.status === 'playing' && round.board.length === 0, 'the board starts empty');
ok(round.scores.w === 0 && round.scores.b === 0, 'the scores start at nothing');

// the holder of 6-6 starts
const sixSix = newRound({ rand: (() => { let i = 0; return () => [0.99, 0.98][i++ % 2]; })() });
const holder = sixSix.hands.w.some((t) => t[0] === 6 && t[1] === 6) ? 'w' : sixSix.hands.b.some((t) => t[0] === 6 && t[1] === 6) ? 'b' : null;
ok(holder === null || sixSix.turn === holder, 'the double six starts the round', { turn: sixSix.turn, holder });

// a hand-built position so the arithmetic is checkable by eye
function position({ hand, foeHand, board = [], turn = 'w', scores = { w: 0, b: 0 } }) {
  return {
    round: 1,
    scores: { ...scores },
    hands: { w: hand.map((t) => [...t]), b: foeHand.map((t) => [...t]) },
    board: board.map((t) => ({ a: t[0], b: t[1] })),
    turn,
    log: [],
    status: 'playing',
    result: null,
  };
}

ok(legalMoves([], [[1, 2], [3, 4]]).length === 2, 'on an empty board every tile can go down');
const line = [{ a: 3, b: 5 }];
const moves = legalMoves(line, [[5, 1], [2, 3], [6, 6], [0, 1]]);
ok(moves.length === 2, 'only tiles that match an end are playable', moves);
ok(moves.some((m) => m.tile[0] === 5 && m.end === 'r'), 'a 5 can go on the open 5');
ok(moves.some((m) => m.tile[0] === 2 && m.end === 'l'), 'a 3 can go on the open 3');
ok(!moves.some((m) => m.tile[0] === 0), 'a tile that matches nothing is not offered');
ok(endsOf(line).left === 3 && endsOf(line).right === 5, 'the two open ends are read off the line');

// five count: the 3 is open on the left, the 2 on the right
const s1 = position({ hand: [[4, 2], [6, 6]], foeHand: [[1, 1]], board: [[2, 3]] });
const out1 = play(s1, 'w', { tile: [4, 2], end: 'l' });
ok(out1.ok, 'a legal tile goes down', out1);
ok(s1.board.length === 2 && s1.board[0].a === 4 && s1.board[0].b === 2, 'it lands on the end it was played to', s1.board);
ok(s1.scores.w === 0, 'seven on the ends is not a five', s1.scores);

const s2 = position({ hand: [[5, 0], [2, 4]], foeHand: [[1, 1]], board: [[3, 2]] });
const out2 = play(s2, 'w', { tile: [2, 4], end: 'r' });
ok(out2.ok && s2.scores.w === 0, 'a non-five scores nothing', s2.scores);

// 3 and 2 are open; a 2-2 on the right keeps the 2, so 3 + 2 = 5
const s3 = position({ hand: [[2, 2]], foeHand: [[1, 1]], board: [[3, 2]] });
const out3 = play(s3, 'w', { tile: [2, 2], end: 'r' });
ok(out3.ok && s3.scores.w === 5, 'two and three make five', s3.scores);
ok(s3.log[s3.log.length - 1].points === 5, 'the log records the points');

// a double five on the table: playing the other double five leaves 5 and 5
const s4 = position({ hand: [[5, 5]], foeHand: [[1, 1]], board: [[5, 5]] });
const out4 = play(s4, 'w', { tile: [5, 5], end: 'r' });
ok(out4.ok && s4.scores.w === 10, 'five and five make ten', s4.scores);

// a turn out of order, a tile that is not yours, an end that does not fit
const s5 = position({ hand: [[1, 1]], foeHand: [[2, 2]], board: [[3, 4]] });
ok(!play(s5, 'b', { tile: [2, 2], end: 'l' }).ok, 'the wrong side cannot move');
ok(!play(s5, 'w', { tile: [2, 2], end: 'l' }).ok, 'a tile that is not in the hand is refused');
ok(!play(s5, 'w', { tile: [1, 1], end: 'l' }).ok, 'a tile that does not fit the end is refused');

// going out ends the round: the loser's pips, in fives
const s6 = position({ hand: [[5, 5]], foeHand: [[6, 6], [4, 4]], board: [[2, 5]] });
const out6 = play(s6, 'w', { tile: [5, 5], end: 'r' });
ok(out6.ok, 'the last tile goes down', out6);
ok(s6.status === 'roundOver', 'the round is over', s6.status);
ok(s6.result && s6.result.winner === 'w' && s6.result.reason === 'domino', 'the one who went out wins', s6.result);
ok(s6.result.points === 20, 'twenty pips is twenty points', s6.result);
ok(s6.scores.w === 20, 'and the score is the round', s6.scores);

// a closed board: nobody can move, the lighter hand takes the difference
const s7 = position({ hand: [[6, 6], [5, 5]], foeHand: [[2, 2]], board: [[6, 4]] });
const out7 = play(s7, 'w', { tile: [6, 6], end: 'l' });
ok(out7.ok && s7.status === 'roundOver', 'a closed board ends the round', s7.status);
ok(s7.result.reason === 'blocked', 'and it says why', s7.result);
ok(s7.result.winner === 'b', 'the lighter hand wins a blocked round', s7.result);
ok(s7.result.points === 5, 'ten against four is six, so five', s7.result);

// a passed turn: the opponent cannot answer, so the same side plays again
const s8 = position({ hand: [[1, 2], [3, 4]], foeHand: [[6, 6]], board: [[2, 3]] });
const out8 = play(s8, 'w', { tile: [1, 2], end: 'l' });
ok(out8.ok, 'a tile that shuts the other side out', out8);
ok(s8.turn === 'w', 'the same side plays again', s8.turn);
ok(s8.log.some((entry) => entry.pass), 'and the pass is written in the log');

// the match ends at the target
const s9 = position({ hand: [[5, 5]], foeHand: [[6, 6]], board: [[5, 5]], scores: { w: 85, b: 0 } });
play(s9, 'w', { tile: [5, 5], end: 'r' });
ok(s9.status === 'matchOver', 'a hundred points ends the match', s9.status);
ok(s9.scores.w >= TARGET, 'the winner is past the target', s9.scores);

// the next round keeps the scores and starts with the winner
const s10 = position({ hand: [[5, 5]], foeHand: [[6, 6]], board: [[2, 5]] });
play(s10, 'w', { tile: [5, 5], end: 'r' });
const next = nextRound(s10, () => 0.4);
ok(next.round === 2, 'the round number goes up', next.round);
ok(next.scores.w === s10.scores.w, 'the score carries over', next.scores);
ok(next.turn === 'w', 'the round winner starts the next one', next.turn);
ok(next.hands.w.length === 14 && next.hands.b.length === 14, 'a fresh fourteen each');

/* ------------------------------------------------------------------- coach */

const hintState = position({ hand: [[2, 5], [6, 1], [3, 3]], foeHand: [[1, 1], [0, 4]], board: [[3, 2]] });
const advice = bestMove(hintState, 'w');
ok(advice && Array.isArray(advice.tile), 'the coach answers with a tile', advice);
ok(legalMoves(hintState.board, hintState.hands.w).some((m) => m.tile[0] === advice.tile[0] && m.tile[1] === advice.tile[1]), 'and it is a tile that can actually go down', advice);
ok(advice.points >= 5, 'it takes the five when there is one', advice);
ok(bestMove(position({ hand: [], foeHand: [[1, 1]] }), 'w') === null, 'no tiles, no advice');
const before = clone(hintState);
bestMove(hintState, 'w');
ok(JSON.stringify(before) === JSON.stringify(hintState), 'thinking does not change the game');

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
  ok(Array.isArray(waiting.data.hand) && waiting.data.hand.length === 14, 'the owner is dealt fourteen', waiting.data.hand && waiting.data.hand.length);
  ok(waiting.data.foeCount === 0, 'nobody else is seated yet', waiting.data.foeCount);
  ok(waiting.data.target === TARGET, 'the room says what the match is to', waiting.data.target);

  const joined = await call('POST', `/api/rooms/${code}/join`, {}, friend);
  ok(joined.status === 200 && joined.data.status === 'playing', 'the friend sits down and it starts', joined.data.status);
  ok(joined.data.hand.length === 14, 'the friend gets fourteen too', joined.data.hand.length);
  ok(!('hands' in joined.data) && joined.data.foeCount === 14, 'the other hand is a count, not the tiles', joined.data.foeCount);
  ok(joined.data.foePips === null, 'and the opponent pips stay hidden while the round runs', joined.data.foePips);
  ok(JSON.stringify(joined.data.hand) !== JSON.stringify(waiting.data.hand), 'each side was dealt a different fourteen');

  // who starts, and only that side may move
  const fresh = await call('GET', `/api/rooms/${code}`, undefined, owner);
  const first = fresh.data.turn === 'w' ? owner : friend;
  const second = first === owner ? friend : owner;
  const firstState = first === owner ? fresh.data : (await call('GET', `/api/rooms/${code}`, undefined, friend)).data;
  const tile = firstState.hand[0];

  const secondState = (await call('GET', `/api/rooms/${code}`, undefined, second)).data;
  const early = await call('POST', `/api/rooms/${code}/domino`, { tile: secondState.hand[0], end: 'r' }, second);
  ok(early.status === 409, 'the side that is not on move is refused', early.data);

  const played = await call('POST', `/api/rooms/${code}/domino`, { tile, end: 'r' }, first);
  ok(played.status === 200, 'a tile goes down over HTTP', played.data && played.data.board);
  ok(played.data.board.length === 1, 'the board has one tile', played.data.board && played.data.board.length);
  ok(played.data.turn !== firstState.you.color, 'the turn passes', played.data.turn);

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
