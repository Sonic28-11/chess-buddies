// Chess for the crew: private rooms, server-validated moves, and a coach that
// only one account can ask for. No dependencies outside Node itself.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { Chess } from './lib/chess.js';
import { commentFor, reasonFor } from './lib/teacher.js';
import {
  TARGET as DOMINO_TARGET,
  newRound as dominoNewRound,
  nextRound as dominoNextRound,
  play as dominoPlay,
  legalMoves as dominoLegal,
  legalFor as dominoLegalFor,
  endsOf as dominoEnds,
  handPips as dominoPips,
  bestMove as dominoBestMove,
} from './lib/domino.js';
import { chooseMove as dominoBotChoose, BOT_LEVELS as DOMINO_BOT_LEVELS } from './lib/domino-bot.js';
import { factsFor } from './public/coach.js';
import { createStore } from './lib/store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const LONG_POLL_MS = 20000;
const MAX_BODY = 64 * 1024;
const FLAG_TICK_MS = 400;

// The only clocks a room may be created with. 0 is the ordinary "no clock"
// choice, not a fallback: a room with no clock simply never looks at a flag.
const TIME_CHOICES = [1, 3, 5, 10, 15, 30];
const DEFAULT_MINUTES = 10;

fs.mkdirSync(DATA_DIR, { recursive: true });

/* ------------------------------------------------------------------ config */

const WORDS = ['falcon', 'tiger', 'cedar', 'mango', 'quartz', 'nova', 'ember', 'onyx', 'comet', 'willow', 'drift', 'amber', 'cobalt', 'lunar', 'pixel', 'raven', 'harbor', 'sable'];

function makeOwnerKey() {
  const pick = () => WORDS[crypto.randomInt(WORDS.length)];
  return `${pick()}-${pick()}-${crypto.randomInt(10, 99)}`;
}

const CONFIG_PATH = path.join(DATA_DIR, 'config.json');
let config = { ownerKey: process.env.OWNER_KEY || null };
if (fs.existsSync(CONFIG_PATH)) {
  try {
    config = { ...config, ...JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) };
  } catch {
    /* keep defaults */
  }
}
const OWNER_NAME = String(process.env.OWNER_NAME || config.ownerName || 'Sonic28_11').trim();
config.ownerName = OWNER_NAME;
if (!config.ownerKey) config.ownerKey = makeOwnerKey();
fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));

// One account sits at a warmer table: Gogo. Her welcome, her hearts and what
// Eslam says to her after a game are keyed to the account name here on the
// server, so they follow her from a phone to a laptop and no browser can
// switch them on. The owner's own coach is a separate thing and is not
// touched by any of this.
const VIP_KEYS = new Set(['gogo']);
function isVipName(name) {
  return !!name && VIP_KEYS.has(accountKey(name));
}

/* ------------------------------------------------------------------- store */

const sessions = new Map(); // token -> {id, account, name, keyOverride, createdAt}
const accounts = new Map(); // lowercase name -> {key, name, salt, hash, isOwner, createdAt}
const rooms = new Map(); // code -> room
const queue = []; // accounts waiting for a random opponent
const matchResults = new Map(); // account key -> { code, at }
const authFails = new Map(); // ip -> {count, resetAt}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

// Challenges live for ten minutes and only between friends. They are the small
// handshake that turns a friendship into a board.
const CHALLENGE_TTL = 10 * 60 * 1000;
const challenges = new Map(); // id -> challenge

// Accounts, sessions, friends and challenges come from a hosted Postgres when
// DATABASE_URL is set (so they survive a host with no disk), and from the JSON
// files in DATA_DIR otherwise (a local run, and the whole test suite).
const DB_URL = String(process.env.DATABASE_URL || '').trim();
const logStore = (msg) => console.log(`  ${msg}`);
let store = createStore({ dataDir: DATA_DIR, databaseUrl: DB_URL, log: logStore });
let seed = { accounts: [], sessions: [], challenges: [] };
try {
  seed = await store.load();
} catch (err) {
  console.error(`  the database did not answer (${err.message}).`);
  console.error('  falling back to the local files for now; new sign-ups will only live on this machine.');
  store = createStore({ dataDir: DATA_DIR, databaseUrl: '', log: logStore });
  seed = await store.load();
}
for (const s of seed.sessions) if (s && s.token) sessions.set(s.token, s);
for (const a of seed.accounts) if (a && a.key) accounts.set(a.key, ensureSocial(a));
for (const c of seed.challenges) if (c && c.id) challenges.set(c.id, c);

/* --------------------------------------------------------------- accounts */

function accountKey(name) {
  return String(name || '').trim().toLowerCase();
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

function makeAccount(name, password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const clean = String(name).trim().slice(0, 24);
  return {
    key: accountKey(clean),
    name: clean,
    salt,
    hash: hashPassword(password, salt),
    isOwner: accountKey(clean) === accountKey(OWNER_NAME),
    createdAt: Date.now(),
  };
}

function passwordMatches(account, password) {
  const attempt = Buffer.from(hashPassword(password, account.salt), 'hex');
  const stored = Buffer.from(String(account.hash || ''), 'hex');
  return attempt.length === stored.length && crypto.timingSafeEqual(attempt, stored);
}

// The coach is granted from server-side records only: the account itself, or a
// recovery key someone typed on this session. The client never decides this.
// The owner gets the deep search; any account can switch on the study coach for
// itself, which is the same engine thinking for less time.
function coachKind(session) {
  if (!session) return false;
  if (session.keyOverride) return 'deep';
  const account = accounts.get(session.account);
  if (!account) return false;
  if (account.isOwner) return 'deep';
  if (account.coachMode) return 'study';
  return false;
}

function coachFor(session) {
  return !!coachKind(session);
}

// Every account carries its own friends and the requests in flight. Accounts
// written before this feature existed simply start empty.
function ensureSocial(account) {
  if (!Array.isArray(account.friends)) account.friends = [];
  if (!Array.isArray(account.incoming)) account.incoming = [];
  if (!Array.isArray(account.outgoing)) account.outgoing = [];
  return account;
}

function accountOf(name) {
  return accounts.get(accountKey(name));
}

function nameOf(key) {
  const a = accounts.get(key);
  return a ? a.name : String(key || '');
}

function pruneChallenges(now = Date.now()) {
  for (const [id, c] of challenges) {
    const age = now - c.ts;
    // An unanswered challenge waits ten minutes. One that was answered is only
    // kept for a minute, long enough for the sender to be told the room code.
    if (c.state === 'open' ? age > CHALLENGE_TTL : age > 60 * 1000) challenges.delete(id);
  }
}

// Wins, losses, draws and a plain Elo, written once per finished game.
const START_RATING = 1200;
const BOT_RATING = { easy: 800, medium: 1200, strong: 1600, teacher: 1350 };

function recordOf(account) {
  if (!account.record) account.record = { wins: 0, losses: 0, draws: 0, rating: START_RATING };
  if (!account.vs) account.vs = {};
  return account.record;
}

function ratingOf(account) {
  return account && account.record ? account.record.rating : START_RATING;
}

function expectedScore(a, b) {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

function recordResult(room) {
  if (room.recorded) return;
  if (!['checkmate', 'stalemate', 'draw', 'resigned', 'timeout'].includes(room.status)) return;
  const seats = ['w', 'b'].filter((c) => room.players[c] && room.players[c].name);
  if (seats.length < 2) return;
  room.recorded = true;
  const res = room.result || {};
  const sides = seats.map((color) => {
    const player = room.players[color];
    const account = player.bot ? null : accounts.get(accountKey(player.name));
    const rating = player.bot ? BOT_RATING[player.bot] || START_RATING : ratingOf(account);
    return { color, player, account, rating };
  });
  for (const side of sides) {
    if (!side.account) continue;
    const record = recordOf(side.account);
    const foe = sides.find((x) => x.color !== side.color);
    const score = !res.winner ? 0.5 : res.winner === side.color ? 1 : 0;
    if (score === 1) record.wins += 1;
    else if (score === 0) record.losses += 1;
    else record.draws += 1;
    if (foe) {
      const k = 24;
      const delta = Math.round(k * (score - expectedScore(side.rating, foe.rating)));
      record.rating = Math.max(400, record.rating + delta);
      const vs = side.account.vs;
      const key = accountKey(foe.player.name);
      if (!vs[key]) vs[key] = { wins: 0, losses: 0, draws: 0 };
      vs[key][score === 1 ? 'wins' : score === 0 ? 'losses' : 'draws'] += 1;
    }
  }
  saveSoon();
  archiveGame(room, sides, res);
  vipEndLine(room, sides, res);
}

// Her game just ended. Eslam says one thing in the room's chat: warm if she
// won, kind and funny if she lost, easy if it was a draw. The seed is stored
// with the message so both players read the same line, and the next game
// reads a different one.
function vipEndLine(room, sides, res) {
  if (room.game === 'domino') return;
  const hers = sides.find((s) => s.player && !s.player.bot && isVipName(s.player.name));
  if (!hers) return;
  const tone = !res.winner ? 'draw' : res.winner === hers.color ? 'win' : 'loss';
  room.chat.push({
    name: 'engineer-teacher',
    nameKey: 'teacher.name',
    teacher: true,
    kind: 'gogo',
    tone,
    seed: room.moves.length * 7 + Math.floor(Date.now() / 60000),
    ts: Date.now(),
  });
  if (room.chat.length > 200) room.chat = room.chat.slice(-200);
  broadcast(room);
}

// Every finished game is kept on each human account, so it can be opened again
// later with whatever Eslam said about it. Newest first, and capped: this lives
// in the account record, not in a database of its own.
function archiveGame(room, sides, res) {
  const stamp = Date.now();
  const id = `${room.code}-${stamp.toString(36)}`;
  const moves = room.moves.map((m) => m.san);
  for (const side of sides) {
    if (!side.account) continue;
    const foe = sides.find((x) => x.color !== side.color);
    const entry = {
      id,
      code: room.code,
      ts: stamp,
      you: side.color,
      foeName: foe ? foe.player.name : null,
      foeKey: foe && foe.player.nameKey ? foe.player.nameKey : null,
      foeBot: foe && foe.player.bot ? foe.player.bot : null,
      moves,
      result: { winner: res.winner || null, reason: res.reason || null },
      timeControl: room.timeControl ? { minutes: room.timeControl.minutes, inc: room.timeControl.inc || 0 } : null,
      teacher: room.teacher || room.coach ? { review: room.review || [], grades: room.grades || null } : null,
    };
    if (!side.account.games) side.account.games = [];
    side.account.games.unshift(entry);
    if (side.account.games.length > 60) side.account.games.length = 60;
  }
  saveSoon();
}

/** The last room this account sat down in, so it can be offered back. */
function rememberRoom(session, code) {
  const account = accounts.get(session.account);
  if (!account) return;
  account.room = code;
  saveSoon();
}

function socialState(account) {
  ensureSocial(account);
  pruneChallenges();
  const key = account.key;
  const incomingChallenges = [];
  const outgoingChallenges = [];
  for (const c of challenges.values()) {
    if (c.to === key && c.state === 'open') {
      incomingChallenges.push({ id: c.id, from: c.fromName, time: c.time, color: c.color, ts: c.ts });
    }
    if (c.from === key && (c.state === 'open' || c.state === 'accepted')) {
      outgoingChallenges.push({ id: c.id, to: c.toName, time: c.time, state: c.state, roomCode: c.roomCode || null });
    }
  }
  incomingChallenges.sort((a, b) => b.ts - a.ts);
  return {
    name: account.name,
    isOwner: !!account.isOwner,
    record: recordOf(account),
    friends: account.friends.map((k) => {
      const friend = accounts.get(k);
      const vs = account.vs && account.vs[k] ? account.vs[k] : null;
      return { name: nameOf(k), rating: friend ? ratingOf(friend) : null, record: friend && friend.record ? friend.record : null, vs };
    }),
    incoming: account.incoming.map((k) => ({ name: nameOf(k) })),
    outgoing: account.outgoing.map((k) => ({ name: nameOf(k) })),
    challenges: { incoming: incomingChallenges, outgoing: outgoingChallenges },
  };
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}

function isSecure(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https' || !!req.socket.encrypted;
}

function sessionCookie(token, req) {
  const maxAge = 60 * 60 * 24 * 400;
  return `cb_sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure(req) ? '; Secure' : ''}`;
}

function roomToJson(room) {
  return {
    code: room.code,
    game: room.game || 'chess',
    domino: room.domino || null,
    createdAt: room.createdAt,
    lastActive: room.lastActive,
    players: room.players,
    moves: room.moves,
    status: room.status,
    result: room.result,
    rematch: room.rematch,
    chat: room.chat,
    timeControl: room.timeControl,
    clock: room.clock,
  };
}

function newRoomObject(data) {
  const timeControl = data.timeControl || { minutes: 0, ms: 0 };
  return {
    ...data,
    chess: new Chess(),
    rev: 1,
    waiters: [],
    lastSeen: {},
    timeControl,
    draw: { w: false, b: false },
    takeback: { w: false, b: false },
    clock: data.clock && typeof data.clock.w === 'number'
      ? { w: data.clock.w, b: data.clock.b, turnStartedAt: null }
      : { w: timeControl.ms || 0, b: timeControl.ms || 0, turnStartedAt: null },
  };
}

function hydrate(data) {
  const room = newRoomObject(data);
  if (room.game === 'domino') {
    room.domino = data.domino || dominoNewRound();
    return room;
  }
  for (const m of data.moves || []) {
    try {
      room.chess.move({ from: m.from, to: m.to, promotion: m.promotion });
    } catch {
      break;
    }
  }
  if (room.status === 'playing') {
    refreshStatus(room);
    // The clock keeps the time each side had when the process stopped. Downtime
    // is not charged to the player on move: a redeploy should not lose a game.
    if (clockOn(room) && room.status === 'playing') room.clock.turnStartedAt = Date.now();
  }
  return room;
}

for (const data of readJson(path.join(DATA_DIR, 'rooms.json'), [])) {
  if (data && data.code) rooms.set(data.code, hydrate(data));
}

let saveTimer = null;
function saveNow() {
  // rooms are always local: a room is a live thing that ends
  try {
    fs.writeFileSync(path.join(DATA_DIR, 'rooms.json'), JSON.stringify([...rooms.values()].map(roomToJson)));
  } catch (err) {
    console.error('save failed', err.message);
  }
  return store
    .save({
      accounts: [...accounts.values()],
      sessions: [...sessions.entries()].map(([token, s]) => ({ token, ...s })),
      challenges: [...challenges.values()],
    })
    .catch((err) => console.error('save failed', err.message));
}

function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveNow();
  }, 400);
}

// A redeploy or a Ctrl-C should not lose the last few hundred milliseconds of
// accounts, friends and challenges, so anything still pending is written now.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, async () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    await saveNow();
    process.exit(0);
  });
}

/* ------------------------------------------------------------------ helpers */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
  } while (rooms.has(code));
  return code;
}

/** The local calendar day, so a streak counts days the way the phone does. */
function dayKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('bad json'));
      }
    });
    req.on('error', reject);
  });
}

function sessionFrom(req) {
  const cookies = parseCookies(req.headers.cookie);
  let token = cookies.cb_sid;
  if (!token) {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) token = header.slice(7);
    else if (req.headers['x-token']) token = req.headers['x-token'];
  }
  if (!token) return null;
  const record = sessions.get(String(token));
  if (!record) return null;
  record.token = String(token);
  record.lastSeen = Date.now();
  return record;
}

function seatOf(room, sessionId, sessionName) {
  if (room.players.w && room.players.w.id === sessionId) return 'w';
  if (room.players.b && room.players.b.id === sessionId) return 'b';
  // Signing in again on another phone is the same account, so the seat follows
  // the name: a challenge accepted on the laptop is still your game on the phone.
  if (sessionName) {
    const wanted = accountKey(sessionName);
    for (const color of ['w', 'b']) {
      const p = room.players[color];
      if (p && p.name && accountKey(p.name) === wanted) {
        p.id = sessionId;
        return color;
      }
    }
  }
  return null;
}

function other(color) {
  return color === 'w' ? 'b' : 'w';
}

function refreshStatus(room) {
  const c = room.chess;
  if (c.isCheckmate()) {
    room.status = 'checkmate';
    room.result = { winner: other(c.turn()), reason: 'checkmate' };
  } else if (c.isStalemate()) {
    room.status = 'stalemate';
    room.result = { winner: null, reason: 'stalemate' };
  } else if (c.isInsufficientMaterial()) {
    room.status = 'draw';
    room.result = { winner: null, reason: 'insufficient material' };
  } else if (c.isThreefoldRepetition()) {
    room.status = 'draw';
    room.result = { winner: null, reason: 'threefold repetition' };
  } else if (c.isDrawByFiftyMoves && c.isDrawByFiftyMoves()) {
    room.status = 'draw';
    room.result = { winner: null, reason: 'fifty-move rule' };
  } else if (c.isDraw()) {
    room.status = 'draw';
    room.result = { winner: null, reason: 'draw' };
  } else {
    room.status = 'playing';
    room.result = null;
  }
}

/* ------------------------------------------------------------------ clocks */

// A room either has a clock or it does not. "No clock" is a real choice, so
// every clock path below returns early for it: such a game can never be lost
// on time, only on the board or by resigning.
function clockOn(room) {
  return !!(room.timeControl && room.timeControl.ms > 0 && room.clock);
}

// The increment, in seconds, added to a side's clock after each of its moves.
// Zero means the plain clock the site has always had.
function parseIncrement(body) {
  const raw = body ? body.inc : undefined;
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(60, n);
}

function parseTimeControl(body) {
  const raw = body ? (body.time !== undefined ? body.time : body.minutes) : undefined;
  const inc = parseIncrement(body);
  if (raw === 0 || raw === '0' || raw === 'none' || raw === 'off' || raw === null) {
    return { minutes: 0, ms: 0, inc: 0 };
  }
  const n = Number(raw);
  if (Number.isFinite(n) && TIME_CHOICES.includes(n)) return { minutes: n, ms: n * 60 * 1000, inc };
  return { minutes: DEFAULT_MINUTES, ms: DEFAULT_MINUTES * 60 * 1000, inc };
}

// What a side has left right now. The side to move is charged for the time since
// the turn began, so a closed tab, a dead socket or a fresh reload changes
// nothing: the number the server reports is the number the clock really has.
function remainingMs(room, color, now = Date.now()) {
  if (!clockOn(room)) return null;
  let left = Number(room.clock[color] || 0);
  if (room.status === 'playing' && room.clock.turnStartedAt && room.chess.turn() === color) {
    left -= Math.max(0, now - room.clock.turnStartedAt);
  }
  return Math.max(0, left);
}

function clockStart(room) {
  if (!clockOn(room)) return;
  room.clock.turnStartedAt = Date.now();
}

function clockStop(room) {
  if (!clockOn(room)) return;
  room.clock.turnStartedAt = null;
}

function clockReset(room) {
  if (!clockOn(room)) return;
  room.clock.w = room.timeControl.ms;
  room.clock.b = room.timeControl.ms;
  room.clock.turnStartedAt = null;
}

// Charge the mover for the turn that just ended and hand the clock to the other
// side. Called once per accepted move, so the arithmetic cannot drift.
function clockCharge(room, mover) {
  if (!clockOn(room)) return;
  const now = Date.now();
  const spent = room.clock.turnStartedAt ? Math.max(0, now - room.clock.turnStartedAt) : 0;
  const left = Math.max(0, Number(room.clock[mover] || 0) - spent);
  room.clock[mover] = left + (room.timeControl.inc || 0) * 1000;
  room.clock.turnStartedAt = now;
}

// The server decides a flag fall. The browser only ever draws what it is told.
function checkFlag(room, now = Date.now()) {
  if (!clockOn(room) || room.status !== 'playing') return false;
  const turn = room.chess.turn();
  if (remainingMs(room, turn, now) > 0) return false;
  room.clock[turn] = 0;
  room.clock.turnStartedAt = null;
  room.status = 'timeout';
  room.result = { winner: other(turn), reason: 'timeout', flag: turn };
  recordResult(room);
  return true;
}

function clockJson(room) {
  if (!clockOn(room)) return { enabled: false, minutes: 0 };
  return {
    enabled: true,
    minutes: room.timeControl.minutes,
    inc: room.timeControl.inc || 0,
    w: remainingMs(room, 'w'),
    b: remainingMs(room, 'b'),
    running: room.status === 'playing',
    turn: room.status === 'playing' ? room.chess.turn() : null,
    at: Date.now(),
  };
}

function lastMove(room) {
  const m = room.moves[room.moves.length - 1];
  return m ? { from: m.from, to: m.to } : null;
}

function isOnline(room, color) {
  const p = room.players[color];
  if (!p) return false;
  if (room.sockets && room.sockets.has(p.id)) return true;
  const seen = room.lastSeen[p.id] || 0;
  return Date.now() - seen < 15000;
}

/**
 * A domino room, as one player is allowed to see it: the board, the open ends,
 * the scores, his own hand, and how many tiles the other side is holding. The
 * opponent's tiles never leave the server while the round is being played.
 */
function dominoState(room, session) {
  const seat = session ? seatOf(room, session.id, session.name) : null;
  const game = room.domino;
  const mine = seat === 'w' || seat === 'b' ? game.hands[seat] : [];
  const foe = seat === 'w' ? 'b' : 'w';
  const shown = game.status !== 'playing';
  return {
    game: 'domino',
    code: room.code,
    rev: room.rev,
    createdAt: room.createdAt,
    status: room.status,
    roundStatus: game.status,
    turn: game.turn,
    board: game.board.map((t) => ({ a: t.a, b: t.b })),
    ends: dominoEnds(game.board),
    boneyard: (game.boneyard || []).length,
    openingTile: game.openingTile ? [...game.openingTile] : null,
    round: game.round,
    scores: { ...game.scores },
    target: DOMINO_TARGET,
    result: game.result,
    log: game.log.slice(-14),
    hand: mine.map((t) => [t[0], t[1]]),
    myPips: seat ? dominoPips(mine) : 0,
    foeCount: (seat === 'w' || seat === 'b') && room.players[foe] ? game.hands[foe].length : 0,
    foePips: shown && seat ? dominoPips(game.hands[foe]) : null,
    legal: seat ? dominoLegalFor(game, seat) : [],
    players: {
      w: room.players.w
        ? { name: room.players.w.name, nameKey: room.players.w.nameKey || null, online: isOnline(room, 'w') }
        : null,
      b: room.players.b
        ? { name: room.players.b.name, nameKey: room.players.b.nameKey || null, online: isOnline(room, 'b') }
        : null,
    },
    chat: room.chat.slice(-40),
    rematch: room.rematch,
    serverNow: Date.now(),
    you: session
      ? {
          name: session.name,
          color: seat || 'spectator',
          coach: coachFor(session),
          coachMode: coachKind(session) || false,
          vip: isVipName(session.name),
        }
      : { name: null, color: 'spectator', coach: false, coachMode: false, vip: false },
  };
}

function roomState(room, session) {
  const seat = session ? seatOf(room, session.id, session.name) : null;
  if (room.game === 'domino') return dominoState(room, session);
  const chess = room.chess;
  return {
    code: room.code,
    rev: room.rev,
    createdAt: room.createdAt,
    fen: chess.fen(),
    turn: chess.turn(),
    moves: room.moves.map((m) => ({
      san: m.san,
      from: m.from,
      to: m.to,
      color: m.color,
      capture: m.capture || null,
      check: !!m.check,
      mate: !!m.mate,
    })),
    lastMove: lastMove(room),
    check: chess.isCheck(),
    status: room.status,
    result: room.result,
    timeControl: { minutes: room.timeControl ? room.timeControl.minutes : 0, inc: room.timeControl ? room.timeControl.inc || 0 : 0 },
    clock: clockJson(room),
    serverNow: Date.now(),
    players: {
      w: room.players.w
        ? { name: room.players.w.name, nameKey: room.players.w.nameKey || null, online: isOnline(room, 'w') }
        : null,
      b: room.players.b
        ? { name: room.players.b.name, nameKey: room.players.b.nameKey || null, online: isOnline(room, 'b') }
        : null,
    },
    teacher: room.teacher || null,
    coach: !!room.coach,
    eslam: room.eslam || null,
    draw: room.draw || { w: false, b: false },
    review: room.teacher || room.coach ? room.review || [] : [],
    grades: room.teacher || room.coach ? room.grades || null : null,
    takeback: room.takeback || { w: false, b: false },
    rematch: room.rematch,
    chat: room.chat.slice(-60),
    you: session
      ? {
          name: session.name,
          color: seat || 'spectator',
          coach: coachFor(session),
          coachMode: coachKind(session) || false,
          vip: isVipName(session.name),
        }
      : { name: null, color: 'spectator', coach: false, coachMode: false, vip: false },
  };
}

/* --------------------------------------------------------------- websockets */

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const sockets = new Set();

/* ------------------------------------------------------------------- engine */

// Stockfish, in a worker thread of its own. The engine files stay on this
// server, so a browser never sees them and no friend can call the coach.
const COACH_MS = Number(process.env.COACH_MS || 3000);
const STUDY_MS = Number(process.env.STUDY_MS || 900);
let hintWorker = null;
let hintSeq = 0;
const hintPending = new Map();

function startHintWorker() {
  hintWorker = new Worker(new URL('./lib/hint-worker.js', import.meta.url));
  hintWorker.on('message', (msg) => {
    if (msg.ready !== undefined) {
      console.log(msg.ready ? 'coach engine ready' : `coach engine failed: ${msg.error}`);
      return;
    }
    const pending = hintPending.get(msg.id);
    if (pending) {
      hintPending.delete(msg.id);
      pending.resolve(msg);
    }
  });
  hintWorker.on('error', (err) => {
    console.error('hint worker error', err.message);
    for (const pending of hintPending.values()) pending.resolve({ result: null, error: 'engine error' });
    hintPending.clear();
  });
  hintWorker.on('exit', (code) => {
    for (const pending of hintPending.values()) pending.resolve({ result: null, error: 'engine error' });
    hintPending.clear();
    if (code !== 0) {
      console.error(`hint worker exited (${code}), restarting`);
      setTimeout(startHintWorker, 1000).unref();
    }
  });
}

startHintWorker();

function askEngine(fen, timeMs = COACH_MS, skill = null) {
  return new Promise((resolve) => {
    const id = ++hintSeq;
    hintPending.set(id, { resolve });
    hintWorker.postMessage({ id, fen, timeMs, skill });
    setTimeout(() => {
      if (hintPending.has(id)) {
        hintPending.delete(id);
        resolve({ result: null, error: 'engine timeout' });
      }
    }, timeMs + 9000).unref();
  });
}

/* --------------------------------------------------------------------- bots */

// A bot is an ordinary account marked as one, seated in an ordinary room, so
// the board, the clocks and the rules need to know nothing about it. It plays
// with the same engine the coach uses, at the strength its level names.
const TEACHER = { name: 'engineer-teacher', label: 'teacher', skill: 8, ms: 700, delay: 700, nameKey: 'teacher.name' };
const BOTS = {
  teacher: TEACHER,
  easy: { name: 'bot-easy', label: 'easy', skill: 2, ms: 400, delay: 420 },
  medium: { name: 'bot-medium', label: 'medium', skill: 8, ms: 650, delay: 520 },
  strong: { name: 'bot-strong', label: 'strong', skill: 15, ms: 1100, delay: 620 },
};
const BOT_NAMES = Object.values(BOTS).map((b) => b.name);

function botAccount(level) {
  const cfg = BOTS[level] || BOTS.medium;
  const key = accountKey(cfg.name);
  let account = accounts.get(key);
  if (!account) {
    account = makeAccount(cfg.name, crypto.randomBytes(18).toString('hex'));
    account.isBot = true;
    account.botLevel = level;
    accounts.set(key, account);
    saveSoon();
  }
  return account;
}

/**
 * The computer's turn at the domino table. It is given the room's real state but
 * lib/domino-bot.js only ever reads what is public: its own hand, the line, the
 * boneyard count, and how many tiles the other side is holding.
 */
function scheduleDominoBotMove(room) {
  if (!room || room.game !== 'domino' || !room.domino) return;
  const seat = botSeat(room);
  if (!seat) return;
  if (room.status !== 'playing' || room.domino.status !== 'playing') return;
  if (room.domino.turn !== seat) return;
  if (botThinking.has(room.code)) return;
  const level = (room.players[seat] && room.players[seat].bot) || 'medium';
  const cfg = BOTS[level] || BOTS.medium;
  botThinking.add(room.code);
  const timer = setTimeout(() => {
    botThinking.delete(room.code);
    try {
      if (room.status !== 'playing' || room.domino.status !== 'playing') return;
      if (room.domino.turn !== seat) return;
      const move = dominoBotChoose(room.domino, seat, level);
      if (!move) return;
      const out = dominoPlay(room.domino, seat, move);
      if (!out.ok) return;
      room.lastSeen[`bot:${room.players[seat].name}`] = Date.now();
      room.lastActive = Date.now();
      if (room.domino.status === 'matchOver') room.status = 'over';
      broadcast(room);
    } catch (err) {
      console.error('domino bot:', err && err.message);
    }
  }, cfg.delay || 520);
  if (timer.unref) timer.unref();
}

function botSeat(room) {
  for (const color of ['w', 'b']) {
    const player = room.players[color];
    if (player && player.bot) return color;
  }
  return null;
}

function applyMove(room, mv) {
  const wasCapture = mv.captured || null;
  const gaveCheck = room.chess.isCheck();
  refreshStatus(room);
  room.moves.push({
    san: mv.san,
    from: mv.from,
    to: mv.to,
    color: mv.color,
    promotion: mv.promotion || null,
    // plain chess facts the table can see: a capture, a check, a mate. Nothing
    // here is ever derived from anything a single account asked for.
    capture: wasCapture,
    check: gaveCheck,
    mate: room.status === 'checkmate',
  });
  if (room.status === 'playing') clockCharge(room, mv.color);
  else {
    clockStop(room);
    recordResult(room);
  }
  room.rematch = { w: false, b: false };
  broadcast(room);
}

const botThinking = new Set();

// Called after anything that could hand the move to a bot: a human move, a new
// bot room, a rematch. One search at a time per room, and it gives up quietly if
// the room moved on while it was thinking.
function scheduleBotMove(room) {
  const seat = botSeat(room);
  if (!seat) return;
  if (room.status !== 'playing' || room.chess.turn() !== seat) return;
  if (botThinking.has(room.code)) return;
  const cfg = BOTS[room.players[seat].bot] || BOTS.medium;
  botThinking.add(room.code);
  const timer = setTimeout(async () => {
    try {
      // Two tries: on a busy host the engine may be answering the coach at the
      // moment the bot asks, and a lost answer would leave the game waiting on
      // a bot that never moves.
      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (room.status !== 'playing' || room.chess.turn() !== seat) return;
        const out = await askEngine(room.chess.fen(), cfg.ms, cfg.skill);
        if (!out || !out.result) {
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
        if (room.status !== 'playing' || room.chess.turn() !== seat) return;
        const fenBefore = room.chess.fen();
        let mv = null;
        try {
          mv = room.chess.move({
            from: out.result.from,
            to: out.result.to,
            promotion: out.result.promotion || undefined,
          });
        } catch {
          mv = null;
        }
        if (!mv) return;
        room.lastSeen[`bot:${room.players[seat].name}`] = Date.now();
        applyMove(room, mv);
        // When he is the opponent he is a player too: he says what he is
        // playing and why, in the same voice the strip above the board uses.
        if (room.eslam && room.status === 'playing') {
          room.chat.push({
            name: 'engineer-teacher',
            nameKey: 'teacher.name',
            teacher: true,
            kind: 'mine',
            san: mv.san,
            reason: reasonFor(fenBefore, mv),
            facts: factsFor(Chess, fenBefore, mv),
            ts: Date.now(),
          });
          if (room.chat.length > 200) room.chat = room.chat.slice(-200);
          broadcast(room);
        }
        return;
      }
    } catch (err) {
      console.error('bot move failed', err.message);
    } finally {
      botThinking.delete(room.code);
    }
  }, cfg.delay);
  if (timer.unref) timer.unref();
}

/* ---------------------------------------------------------------- teacher */

// After the player moves, the teacher looks at the position the player was
// looking at, finds the move he would have played, and measures what the move
// on the board cost. He then says it plainly in the room, and the browser puts
// it into the language on screen.
const TEACH_MS = Number(process.env.TEACH_MS || 700);
const teaching = new Set();

function scheduleTeacherComment(room, { fenBefore, mv }) {
  if (teaching.has(room.code)) return;
  teaching.add(room.code);
  (async () => {
    try {
      const humanSign = mv.color === 'w' ? 1 : -1;
      // The first search after the engine starts can come back empty; ask once
      // more, longer, so the teacher names the better move instead of hedging.
      let best = await askEngine(fenBefore, TEACH_MS, null);
      if (!best || !best.result) best = await askEngine(fenBefore, 1400, null);
      const bestMove = best && best.result ? best.result : null;
      let afterScore = null;
      let mateAgainst = false;
      if (!bestMove || bestMove.san !== mv.san) {
        const probe = new Chess(fenBefore);
        let played = null;
        try {
          played = probe.move({ from: mv.from, to: mv.to, promotion: mv.promotion || undefined });
        } catch {
          played = null;
        }
        if (played && !probe.isGameOver()) {
          // The opponent is to move now, so a mate for them is a mate against us.
          const after = await askEngine(probe.fen(), 500, null);
          if (after && after.result) {
            afterScore = after.result.score;
            mateAgainst = typeof after.result.mateIn === 'number' && after.result.mateIn > 0;
          }
        }
      }
      const comment = commentFor({
        fenBefore,
        playedSan: mv.san,
        played: { from: mv.from, to: mv.to, promotion: mv.promotion || null },
        best: bestMove,
        afterScore,
        humanSign,
        mateAgainst,
      });
      room.chat.push({
        name: 'engineer-teacher',
        nameKey: 'teacher.name',
        teacher: true,
        // which move in room.moves he is talking about, so the browser can
        // walk back to that position when someone asks to see it
        ply: room.moves.length - 1,
        ...comment,
      });
      // What he will want to say again at the end: the moves that cost
      // something, and how the game went overall.
      room.grades = room.grades || { good: 0, fine: 0, inaccuracy: 0, mistake: 0 };
      if (room.grades[comment.grade] !== undefined) room.grades[comment.grade] += 1;
      if (comment.grade === 'inaccuracy' || comment.grade === 'mistake') {
        room.review = room.review || [];
        room.review.push({
          n: Math.ceil(room.moves.length / 2),
          ply: room.moves.length - 1,
          san: comment.san,
          best: comment.best,
          bestFrom: comment.bestFrom,
          bestTo: comment.bestTo,
          grade: comment.grade,
          reason: comment.reason,
        });
      }
      if (room.chat.length > 200) room.chat = room.chat.slice(-200);
      broadcast(room);
    } catch (err) {
      console.error('teacher comment failed', err.message);
    } finally {
      teaching.delete(room.code);
    }
  })();
}

/* -------------------------------------------------------------- open play */

function pruneQueue() {
  const now = Date.now();
  for (let i = queue.length - 1; i >= 0; i--) {
    if (now - queue[i].at > 120000) queue.splice(i, 1);
  }
  for (const [key, hit] of matchResults) {
    if (now - hit.at > 120000) matchResults.delete(key);
  }
}

// Two waiting accounts become a room of their own, colours drawn at random.
function matchPair(a, b) {
  const code = makeCode();
  const room = newRoomObject({
    code,
    createdAt: Date.now(),
    lastActive: Date.now(),
    players: { w: null, b: null },
    moves: [],
    status: 'playing',
    result: null,
    rematch: { w: false, b: false },
    chat: [{ system: true, key: 'chat.random', text: 'Random match. Say hello.', ts: Date.now() }],
    timeControl: { minutes: 10, ms: 10 * 60 * 1000 },
  });
  const aIsWhite = crypto.randomInt(2) === 0;
  room.players.w = { id: aIsWhite ? a.id : b.id, name: aIsWhite ? a.name : b.name };
  room.players.b = { id: aIsWhite ? b.id : a.id, name: aIsWhite ? b.name : a.name };
  rooms.set(code, room);
  clockStart(room);
  matchResults.set(a.key, { code, at: Date.now() });
  matchResults.set(b.key, { code, at: Date.now() });
  broadcast(room);
  return code;
}

function sendFrame(conn, opcode, payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeUInt32BE(0, 2);
    header.writeUInt32BE(len, 6);
  }
  try {
    conn.socket.write(Buffer.concat([header, payload]));
  } catch {
    /* socket gone */
  }
}

function sendJson(conn, obj) {
  sendFrame(conn, 0x1, Buffer.from(JSON.stringify(obj), 'utf8'));
}

function handleText(conn, text) {
  let msg;
  try {
    msg = JSON.parse(text);
  } catch {
    return;
  }
  if (msg.type === 'hello') {
    if (!conn.session) {
      sendJson(conn, { type: 'error', error: 'unknown session' });
      return;
    }
    const room = rooms.get(String(msg.code || '').toUpperCase());
    if (room) {
      if (conn.roomCode && conn.roomCode !== room.code) leaveSocketRoom(conn);
      conn.roomCode = room.code;
      room.sockets.add(conn.session.id);
      room.lastSeen[conn.session.id] = Date.now();
      sendJson(conn, { type: 'state', state: roomState(room, conn.session) });
      pushPresence(room);
    }
  } else if (msg.type === 'bye') {
    leaveSocketRoom(conn);
  } else if (msg.type === 'ping') {
    sendJson(conn, { type: 'pong' });
  }
}

function leaveSocketRoom(conn) {
  const room = conn.roomCode ? rooms.get(conn.roomCode) : null;
  conn.roomCode = null;
  if (!room) return;
  const stillHere = [...sockets].some((c) => c !== conn && c.roomCode === room.code && c.session && c.session.id === conn.session?.id);
  if (!stillHere && room.sockets) room.sockets.delete(conn.session?.id);
  pushPresence(room);
}

function drain(conn) {
  let frag = null;
  for (;;) {
    const b = conn.buf;
    if (b.length < 2) return;
    const fin = (b[0] & 0x80) !== 0;
    const opcode = b[0] & 0x0f;
    const masked = (b[1] & 0x80) !== 0;
    let len = b[1] & 0x7f;
    let off = 2;
    if (len === 126) {
      if (b.length < 4) return;
      len = b.readUInt16BE(2);
      off = 4;
    } else if (len === 127) {
      if (b.length < 10) return;
      len = b.readUInt32BE(2) * 4294967296 + b.readUInt32BE(6);
      off = 10;
    }
    if (len > 1 << 20) {
      conn.socket.destroy();
      return;
    }
    const maskLen = masked ? 4 : 0;
    if (b.length < off + maskLen + len) return;
    const mask = masked ? b.subarray(off, off + 4) : null;
    const payload = Buffer.from(b.subarray(off + maskLen, off + maskLen + len));
    if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
    conn.buf = b.subarray(off + maskLen + len);
    if (opcode === 0x8) {
      sendFrame(conn, 0x8, Buffer.alloc(0));
      conn.socket.end();
      return;
    }
    if (opcode === 0x9) {
      sendFrame(conn, 0xa, payload);
      continue;
    }
    if (opcode === 0xa) continue;
    if (opcode === 0x0) {
      frag = frag ? Buffer.concat([frag, payload]) : payload;
      if (fin) {
        handleText(conn, frag.toString('utf8'));
        frag = null;
      }
      continue;
    }
    if (opcode === 0x1) {
      if (fin) handleText(conn, payload.toString('utf8'));
      else frag = payload;
    }
  }
}

/* ------------------------------------------------------------------- pushes */

function broadcast(room) {
  room.rev += 1;
  room.lastActive = Date.now();
  saveSoon();
  for (const conn of sockets) {
    if (conn.roomCode === room.code && conn.session) {
      sendJson(conn, { type: 'state', state: roomState(room, conn.session) });
    }
  }
  const waiting = room.waiters || [];
  room.waiters = [];
  for (const w of waiting) {
    clearTimeout(w.timer);
    if (!w.res.writableEnded) json(w.res, 200, roomState(room, w.session));
  }
}

function pushPresence(room) {
  room.rev += 1;
  for (const conn of sockets) {
    if (conn.roomCode === room.code && conn.session) {
      sendJson(conn, { type: 'state', state: roomState(room, conn.session) });
    }
  }
}

/* ------------------------------------------------------------------ routing */

/* --------------------------------------------------------------- chess.com */

// The analysis page reads his own finished games from chess.com's public API.
// These are the same endpoints anyone can open in a browser: no login, no
// scraping, no writing anything back. Answers are cached for a few minutes so
// one visit is a couple of requests, not twenty, and each visitor gets a small
// budget so the site never turns into somebody's proxy.
const chesscomCache = new Map();
const chesscomBudget = new Map();

function ipOf(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
}

function chesscomAllowed(ip) {
  const now = Date.now();
  const slot = chesscomBudget.get(ip);
  if (!slot || now > slot.resetAt) {
    chesscomBudget.set(ip, { count: 1, resetAt: now + 60 * 1000 });
    return true;
  }
  if (slot.count >= 30) return false;
  slot.count += 1;
  return true;
}

async function chesscomJson(pathname) {
  const hit = chesscomCache.get(pathname);
  if (hit && hit.until > Date.now()) return hit.data;
  const answer = await fetch(`https://api.chess.com/pub${pathname}`, {
    headers: {
      'user-agent': 'chess-buddies/1.0 (personal chess site, analysis page)',
      accept: 'application/json',
    },
    signal: AbortSignal.timeout(9000),
  });
  if (answer.status === 404) throw new Error('not-found');
  if (!answer.ok) throw new Error(`chess.com said ${answer.status}`);
  const data = await answer.json();
  chesscomCache.set(pathname, { data, until: Date.now() + 5 * 60 * 1000 });
  if (chesscomCache.size > 300) chesscomCache.clear();
  return data;
}

function chesscomSide(side) {
  if (!side) return null;
  return { username: side.username || '', rating: side.rating || null, result: side.result || null };
}

function chesscomGame(raw) {
  const url = String(raw.url || '');
  const id = (url.match(/(\d{6,})\s*$/) || [])[1] || null;
  return {
    id,
    url,
    pgn: raw.pgn,
    timeClass: raw.time_class || '',
    timeControl: raw.time_control || '',
    rated: !!raw.rated,
    endTime: Number(raw.end_time) || 0,
    white: chesscomSide(raw.white),
    black: chesscomSide(raw.black),
    accuracies: raw.accuracies || null,
    eco: raw.eco || null,
  };
}

async function recentChesscomGames(user, limit) {
  const name = user.toLowerCase();
  const player = await chesscomJson(`/player/${name}`);
  const archives = await chesscomJson(`/player/${name}/games/archives`);
  const months = (archives.archives || []).slice(-2).reverse();
  const games = [];
  for (const month of months) {
    const pathname = String(month).replace('https://api.chess.com/pub', '');
    let data;
    try {
      data = await chesscomJson(pathname);
    } catch {
      continue;
    }
    for (const raw of data.games || []) {
      if (raw.rules !== 'chess' || !raw.pgn) continue;
      games.push(chesscomGame(raw));
    }
    if (games.length >= limit * 2) break;
  }
  games.sort((a, b) => b.endTime - a.endTime);
  return {
    player: { username: player.username || name, name: player.name || '', url: player.url || '' },
    games: games.slice(0, limit),
  };
}

async function handleApi(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const body = ['POST', 'PUT'].includes(req.method) ? await readBody(req) : {};

  if (req.method === 'POST' && url.pathname === '/api/session') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const guard = authFails.get(ip);
    if (guard && guard.count >= 30 && Date.now() < guard.resetAt) return json(res, 429, { error: 'too many tries, wait a bit' });

    const username = String(body.username || body.name || '').trim().slice(0, 24);
    const password = String(body.password || '');
    const ownerKeyTyped = String(body.ownerKey || body.key || '').trim().toLowerCase();
    const keyOk = !!ownerKeyTyped && ownerKeyTyped === String(config.ownerKey).toLowerCase();

    if (username.length < 2) return json(res, 400, { error: 'a name needs at least 2 characters' });
    if (password.length < 4) return json(res, 400, { error: 'a password needs at least 4 characters' });
    if (BOT_NAMES.includes(accountKey(username))) return json(res, 403, { error: 'that name is a bot' });

    const key = accountKey(username);
    let account = accounts.get(key);
    if (account) {
      if (!passwordMatches(account, password)) {
        const next = { count: (guard && Date.now() < guard.resetAt ? guard.count : 0) + 1, resetAt: Date.now() + 10 * 60 * 1000 };
        authFails.set(ip, next);
        return json(res, 401, { error: 'wrong password for that name' });
      }
    } else {
      if (key === accountKey(OWNER_NAME) && !keyOk) {
        return json(res, 403, { error: 'that name belongs to the owner', needsKey: true });
      }
      account = makeAccount(username, password);
      accounts.set(key, account);
      saveSoon();
    }

    const token = crypto.randomBytes(24).toString('hex');
    const session = {
      id: crypto.randomUUID(),
      account: key,
      name: account.name,
      keyOverride: keyOk,
      createdAt: Date.now(),
      lastSeen: Date.now(),
    };
    sessions.set(token, session);
    saveSoon();
    res.setHeader('set-cookie', sessionCookie(token, req));
    return json(res, 200, {
      name: account.name,
      coach: coachFor(session),
      isOwner: !!account.isOwner,
      vip: isVipName(account.name),
    });
  }

  // His own finished games, for the analysis tab. Public data, so it works
  // before sign-in too, with a per-visitor budget and a cache in front of it.
  if (req.method === 'GET' && url.pathname === '/api/chesscom/recent') {
    if (!chesscomAllowed(ipOf(req))) return json(res, 429, { error: 'slow down a bit' });
    const user = String(url.searchParams.get('user') || '').trim();
    if (!/^[A-Za-z0-9_-]{2,40}$/.test(user)) return json(res, 400, { error: 'bad name' });
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 12));
    try {
      return json(res, 200, await recentChesscomGames(user, limit));
    } catch (err) {
      const missing = String((err && err.message) || '') === 'not-found';
      return json(res, missing ? 404 : 502, { error: missing ? 'no such player' : 'chess.com is not answering' });
    }
  }

  const session = sessionFrom(req);
  if (!session) return json(res, 401, { error: 'sign in first' });

  if (req.method === 'POST' && url.pathname === '/api/logout') {
    sessions.delete(session.token);
    saveSoon();
    res.setHeader('set-cookie', `cb_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure(req) ? '; Secure' : ''}`);
    return json(res, 200, { ok: true });
  }

  if (req.method === 'GET' && url.pathname === '/api/resume') {
    const account = accounts.get(session.account);
    const room = account && account.room ? rooms.get(account.room) : null;
    if (!room) return json(res, 200, { code: null });
    const seat = room.players.w && room.players.w.id === session.id
      ? 'w'
      : room.players.b && room.players.b.id === session.id
        ? 'b'
        : null;
    if (!seat || !['playing', 'waiting'].includes(room.status)) return json(res, 200, { code: null });
    const foe = room.players[other(seat)];
    return json(res, 200, {
      code: room.code,
      color: seat,
      status: room.status,
      moves: room.moves.length,
      opponent: foe ? foe.name : null,
      opponentKey: foe ? foe.nameKey || null : null,
      teacher: !!room.teacher,
    });
  }

  if (req.method === 'GET' && url.pathname === '/api/games') {
    const account = accounts.get(session.account);
    const games = ((account && account.games) || []).map((g) => ({
      id: g.id,
      ts: g.ts,
      you: g.you,
      foeName: g.foeName,
      foeKey: g.foeKey || null,
      foeBot: g.foeBot || null,
      moves: g.moves.length,
      result: g.result,
      teacher: !!g.teacher,
      timeControl: g.timeControl || null,
    }));
    return json(res, 200, { games });
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/games/')) {
    const id = decodeURIComponent(url.pathname.slice('/api/games/'.length));
    const account = accounts.get(session.account);
    const game = ((account && account.games) || []).find((g) => g.id === id);
    if (!game) return json(res, 404, { error: 'no such game' });
    return json(res, 200, { game });
  }

  if (url.pathname === '/api/puzzles' && req.method === 'GET') {
    const account = accounts.get(session.account);
    return json(res, 200, { solved: account && account.puzzles ? Object.keys(account.puzzles) : [] });
  }

  if (url.pathname === '/api/puzzles' && req.method === 'POST') {
    const account = accounts.get(session.account);
    if (!account) return json(res, 401, { error: 'sign in first' });
    const id = String(body.id || '');
    if (!/^p\d{2,4}$/.test(id)) return json(res, 400, { error: 'unknown puzzle' });
    if (!account.puzzles) account.puzzles = {};
    if (!account.puzzles[id]) {
      account.puzzles[id] = Date.now();
      saveSoon();
    }
    return json(res, 200, { solved: Object.keys(account.puzzles) });
  }

  // ---- the lesson path ---------------------------------------------------
  // XP, the streak and which lessons are done, kept per account so the path
  // carries on from the same node on any phone. The server decides the XP and
  // the streak, so a replayed lesson cannot farm either.

  if (url.pathname === '/api/learn' && req.method === 'GET') {
    const account = accounts.get(session.account);
    const learn = (account && account.learn) || {};
    return json(res, 200, {
      xp: learn.xp || 0,
      streak: learn.streak || 0,
      lastDay: learn.lastDay || null,
      done: learn.done || {},
    });
  }

  if (url.pathname === '/api/learn' && req.method === 'POST') {
    const account = accounts.get(session.account);
    if (!account) return json(res, 401, { error: 'sign in first' });
    const node = String(body.node || '');
    if (!/^u[1-9]l[1-9]$/.test(node)) return json(res, 400, { error: 'unknown lesson' });
    if (!account.learn) account.learn = { xp: 0, streak: 0, lastDay: null, done: {} };
    const learn = account.learn;
    if (!learn.done) learn.done = {};
    let earned = 0;
    if (!learn.done[node]) {
      earned = 10 + (body.perfect ? 5 : 0);
      learn.done[node] = Date.now();
      learn.xp = (learn.xp || 0) + earned;
    }
    const today = dayKey(new Date());
    if (learn.lastDay !== today) {
      const yesterday = dayKey(new Date(Date.now() - 86400000));
      learn.streak = learn.lastDay === yesterday ? (learn.streak || 0) + 1 : 1;
      learn.lastDay = today;
    }
    saveSoon();
    return json(res, 200, { xp: learn.xp, streak: learn.streak, earned, done: learn.done });
  }

  if (req.method === 'GET' && url.pathname === '/api/me') {
    const account = accounts.get(session.account);
    return json(res, 200, {
      name: session.name,
      coach: coachFor(session),
      coachMode: coachKind(session) || false,
      isOwner: !!(account && account.isOwner),
      vip: isVipName(session.name),
    });
  }

  // ---- friends and challenges -------------------------------------------
  // All of it is per account and lives on the server, so the same friends are
  // there on a phone, a laptop, or after the server restarts.

  if (req.method === 'GET' && url.pathname === '/api/social') {
    const account = accounts.get(session.account);
    if (!account) return json(res, 401, { error: 'sign in again' });
    return json(res, 200, socialState(account));
  }

  if (req.method === 'GET' && url.pathname === '/api/people') {
    const me = ensureSocial(accounts.get(session.account));
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    if (q.length < 2) return json(res, 200, { people: [] });
    const people = [];
    for (const a of accounts.values()) {
      if (a.isBot) continue;
      if (a.key === me.key || !a.key.includes(q)) continue;
      people.push({
        name: a.name,
        friend: me.friends.includes(a.key),
        incoming: me.incoming.includes(a.key),
        outgoing: me.outgoing.includes(a.key),
      });
    }
    people.sort((x, y) => {
      const px = x.name.toLowerCase().startsWith(q) ? 0 : 1;
      const py = y.name.toLowerCase().startsWith(q) ? 0 : 1;
      return px - py || x.name.localeCompare(y.name);
    });
    return json(res, 200, { people: people.slice(0, 8) });
  }

  if (req.method === 'POST' && url.pathname === '/api/friends/request') {
    const me = ensureSocial(accounts.get(session.account));
    const target = accountOf(body.name);
    if (!target) return json(res, 404, { error: 'nobody here is called that' });
    const them = ensureSocial(target);
    if (target.key === me.key) return json(res, 400, { error: 'that is you' });
    if (me.friends.includes(target.key)) return json(res, 200, socialState(me));
    if (me.incoming.includes(target.key)) {
      // they asked first: asking back is the same as saying yes
      me.incoming = me.incoming.filter((k) => k !== target.key);
      them.outgoing = them.outgoing.filter((k) => k !== me.key);
      me.friends.push(target.key);
      them.friends.push(me.key);
      saveSoon();
      return json(res, 200, socialState(me));
    }
    if (!them.incoming.includes(me.key)) them.incoming.push(me.key);
    if (!me.outgoing.includes(target.key)) me.outgoing.push(target.key);
    saveSoon();
    return json(res, 200, socialState(me));
  }

  if (req.method === 'POST' && url.pathname === '/api/friends/accept') {
    const me = ensureSocial(accounts.get(session.account));
    const target = accountOf(body.name);
    if (!target) return json(res, 404, { error: 'nobody here is called that' });
    const them = ensureSocial(target);
    if (!me.incoming.includes(target.key)) return json(res, 400, { error: 'no request from them' });
    me.incoming = me.incoming.filter((k) => k !== target.key);
    them.outgoing = them.outgoing.filter((k) => k !== me.key);
    if (!me.friends.includes(target.key)) me.friends.push(target.key);
    if (!them.friends.includes(me.key)) them.friends.push(me.key);
    saveSoon();
    return json(res, 200, socialState(me));
  }

  if (req.method === 'POST' && url.pathname === '/api/friends/decline') {
    const me = ensureSocial(accounts.get(session.account));
    const target = accountOf(body.name);
    if (!target) return json(res, 404, { error: 'nobody here is called that' });
    const them = ensureSocial(target);
    me.incoming = me.incoming.filter((k) => k !== target.key);
    them.outgoing = them.outgoing.filter((k) => k !== me.key);
    saveSoon();
    return json(res, 200, socialState(me));
  }

  if (req.method === 'POST' && url.pathname === '/api/friends/remove') {
    const me = ensureSocial(accounts.get(session.account));
    const target = accountOf(body.name);
    if (!target) return json(res, 404, { error: 'nobody here is called that' });
    const them = ensureSocial(target);
    me.friends = me.friends.filter((k) => k !== target.key);
    them.friends = them.friends.filter((k) => k !== me.key);
    me.outgoing = me.outgoing.filter((k) => k !== target.key);
    them.incoming = them.incoming.filter((k) => k !== me.key);
    me.incoming = me.incoming.filter((k) => k !== target.key);
    them.outgoing = them.outgoing.filter((k) => k !== me.key);
    for (const [id, c] of challenges) {
      if (c.state === 'open' && ((c.from === me.key && c.to === target.key) || (c.from === target.key && c.to === me.key))) challenges.delete(id);
    }
    saveSoon();
    return json(res, 200, socialState(me));
  }

  if (req.method === 'POST' && url.pathname === '/api/challenges') {
    const me = ensureSocial(accounts.get(session.account));
    const target = accountOf(body.name);
    if (!target) return json(res, 404, { error: 'nobody here is called that' });
    if (!me.friends.includes(target.key)) return json(res, 403, { error: 'add them as a friend first' });
    const color = ['w', 'b', 'random'].includes(body.color) ? body.color : 'random';
    const timeControl = parseTimeControl(body);
    pruneChallenges();
    for (const [id, c] of challenges) {
      if (c.state === 'open' && c.from === me.key && c.to === target.key) challenges.delete(id);
    }
    const id = crypto.randomBytes(8).toString('hex');
    challenges.set(id, {
      id,
      from: me.key,
      fromName: me.name,
      fromSession: session.id,
      to: target.key,
      toName: target.name,
      time: timeControl.minutes,
      color,
      ts: Date.now(),
      state: 'open',
      roomCode: null,
    });
    saveSoon();
    return json(res, 200, { id, ...socialState(me) });
  }

  if (req.method === 'POST' && url.pathname === '/api/challenges/accept') {
    pruneChallenges();
    const c = challenges.get(String(body.id || ''));
    if (!c) return json(res, 404, { error: 'that challenge is gone' });
    if (c.to !== session.account) return json(res, 403, { error: 'that one is not for you' });
    if (c.state !== 'open') return json(res, 409, { error: 'that challenge is already answered' });
    const me = accounts.get(session.account);
    const them = accounts.get(c.from);
    if (!me || !them) return json(res, 404, { error: 'that account is gone' });
    // The challenger's chosen colour is theirs; a coin decides if they asked for random.
    const chosen = c.color === 'random' ? (crypto.randomInt(2) ? 'w' : 'b') : c.color;
    const timeControl = c.time === 0 ? { minutes: 0, ms: 0 } : { minutes: c.time, ms: c.time * 60 * 1000 };
    const code = makeCode();
    const room = newRoomObject({
      code,
      createdAt: Date.now(),
      lastActive: Date.now(),
      players: { w: null, b: null },
      moves: [],
      status: 'playing',
      result: null,
      rematch: { w: false, b: false },
      chat: [{ system: true, key: 'chat.challenged', vars: { a: them.name, b: me.name }, text: `${them.name} challenged ${me.name}.`, ts: Date.now() }],
      timeControl,
    });
    room.players[chosen] = { id: c.fromSession || null, name: them.name };
    room.players[other(chosen)] = { id: session.id, name: me.name };
    rooms.set(code, room);
    clockStart(room);
    c.state = 'accepted';
    c.roomCode = code;
    c.ts = Date.now();
    saveSoon();
    broadcast(room);
    return json(res, 200, { code, color: other(chosen), ...socialState(me) });
  }

  if (req.method === 'POST' && url.pathname === '/api/challenges/decline') {
    const c = challenges.get(String(body.id || ''));
    if (!c) return json(res, 404, { error: 'that challenge is gone' });
    if (c.to !== session.account && c.from !== session.account) return json(res, 403, { error: 'not yours' });
    if (c.state !== 'open') return json(res, 409, { error: 'that challenge is already answered' });
    c.state = c.to === session.account ? 'declined' : 'cancelled';
    c.ts = Date.now();
    saveSoon();
    const account = accounts.get(session.account);
    return json(res, 200, socialState(account));
  }

  if (req.method === 'POST' && url.pathname === '/api/claim') {
    const key = String(body.key || '').trim().toLowerCase();
    if ((session.claimFails || 0) >= 10) return json(res, 429, { error: 'too many tries' });
    if (!key) return json(res, 400, { error: 'no key' });
    if (key !== String(config.ownerKey).toLowerCase()) {
      session.claimFails = (session.claimFails || 0) + 1;
      saveSoon();
      return json(res, 403, { error: 'nope' });
    }
    session.keyOverride = true;
    session.claimFails = 0;
    saveSoon();
    return json(res, 200, { coach: true });
  }

  if (req.method === 'POST' && url.pathname === '/api/queue') {
    pruneQueue();
    if (!accounts.get(session.account)) return json(res, 404, { error: 'no such account' });
    const done = matchResults.get(session.account);
    if (done && rooms.has(done.code)) return json(res, 200, { matched: done.code });
    const partnerAt = queue.findIndex((e) => e.key !== session.account && accounts.has(e.key));
    if (partnerAt >= 0) {
      const partner = queue.splice(partnerAt, 1)[0];
      const code = matchPair(partner, { key: session.account, name: session.name, id: session.id });
      return json(res, 200, { matched: code });
    }
    if (!queue.some((e) => e.key === session.account)) {
      queue.push({ key: session.account, name: session.name, id: session.id, at: Date.now() });
    }
    return json(res, 200, { waiting: true, inQueue: queue.length });
  }

  if (req.method === 'GET' && url.pathname === '/api/queue') {
    pruneQueue();
    const done = matchResults.get(session.account);
    if (done && rooms.has(done.code)) return json(res, 200, { matched: done.code });
    return json(res, 200, { waiting: queue.some((e) => e.key === session.account) });
  }

  if (req.method === 'POST' && url.pathname === '/api/queue/leave') {
    const at = queue.findIndex((e) => e.key === session.account);
    if (at >= 0) queue.splice(at, 1);
    matchResults.delete(session.account);
    return json(res, 200, { waiting: false });
  }

  if (req.method === 'POST' && url.pathname === '/api/bot') {
    const level = Object.prototype.hasOwnProperty.call(BOTS, String(body.level)) ? String(body.level) : 'medium';
    const bot = botAccount(level);
    const asked = ['w', 'b', 'random'].includes(body.color) ? body.color : 'w';
    const myColor = asked === 'random' ? (crypto.randomInt(2) ? 'w' : 'b') : asked;
    // Eslam himself can sit down as the opponent. He plays the level picked
    // before the game, he says what he is playing as well as what he thinks of
    // your moves, and the game has no clock: take all the time you want.
    const vsEslam = !!body.eslam;
    const timeControl = vsEslam ? { minutes: 0, ms: 0, inc: 0 } : parseTimeControl(body);
    const code = makeCode();
    const room = newRoomObject({
      code,
      createdAt: Date.now(),
      lastActive: Date.now(),
      players: { w: null, b: null },
      moves: [],
      status: 'playing',
      result: null,
      rematch: { w: false, b: false },
      chat: vsEslam
        ? [{ name: 'engineer-teacher', nameKey: 'teacher.name', teacher: true, kind: 'sitting', level, ts: Date.now() }]
        : [{ system: true, key: 'chat.botSits', vars: { name: bot.name, level: bot.label || 'easy' }, text: `${bot.name} sits down. Good luck.`, ts: Date.now() }],
      timeControl,
    });
    room.players[myColor] = { id: session.id, name: session.name };
    room.players[other(myColor)] = vsEslam
      ? { id: `bot:${bot.name}`, name: bot.name, bot: level, nameKey: 'teacher.name' }
      : { id: `bot:${bot.name}`, name: bot.name, bot: level };
    // Eslam stands beside the board in every game against the computer too,
    // but this is not the lesson: no end-of-game report, just his voice.
    room.coach = true;
    room.coachSeat = myColor;
    if (vsEslam) room.eslam = { level };
    rememberRoom(session, code);
    rooms.set(code, room);
    clockStart(room);
    broadcast(room);
    scheduleBotMove(room);
    return json(res, 200, { code, color: myColor, level, bot: bot.name, eslam: vsEslam });
  }

  if (req.method === 'POST' && url.pathname === '/api/teacher') {
    const bot = botAccount('teacher');
    const asked = ['w', 'b'].includes(body.color) ? body.color : 'w';
    const myColor = asked;
    const timeControl = parseTimeControl(body);
    const code = makeCode();
    const room = newRoomObject({
      code,
      createdAt: Date.now(),
      lastActive: Date.now(),
      players: { w: null, b: null },
      moves: [],
      status: 'playing',
      result: null,
      rematch: { w: false, b: false },
      chat: [{ name: 'engineer-teacher', nameKey: 'teacher.name', teacher: true, kind: 'hello', ts: Date.now() }],
      timeControl,
    });
    room.players[myColor] = { id: session.id, name: session.name };
    room.players[other(myColor)] = { id: `bot:${bot.name}`, name: bot.name, bot: 'teacher', nameKey: 'teacher.name' };
    rememberRoom(session, code);
    room.teacher = { seat: other(myColor), human: myColor };
    rooms.set(code, room);
    clockStart(room);
    broadcast(room);
    scheduleBotMove(room);
    return json(res, 200, { code, color: myColor, teacher: true });
  }

  if (req.method === 'POST' && url.pathname === '/api/coach') {
    const account = accounts.get(session.account);
    if (!account) return json(res, 404, { error: 'no such account' });
    if (account.isOwner) return json(res, 200, { coach: true, coachMode: 'deep' });
    account.coachMode = !!body.on;
    saveSoon();
    return json(res, 200, { coach: coachFor(session), coachMode: coachKind(session) || false });
  }

  if (req.method === 'POST' && url.pathname === '/api/rooms') {
    const game = body.game === 'domino' ? 'domino' : 'chess';
    const color = ['w', 'b', 'random'].includes(body.color) ? body.color : 'w';
    const chosen = color === 'random' ? (crypto.randomInt(2) ? 'w' : 'b') : color;
    const timeControl = parseTimeControl(body);
    const code = makeCode();
    const room = newRoomObject({
      code,
      game,
      createdAt: Date.now(),
      lastActive: Date.now(),
      players: { w: null, b: null },
      moves: [],
      status: 'waiting',
      result: null,
      rematch: { w: false, b: false },
      chat: [],
      timeControl: game === 'domino' ? { minutes: 0, ms: 0, inc: 0 } : timeControl,
    });
    if (game === 'domino') room.domino = dominoNewRound();
    room.players[chosen] = { id: session.id, name: session.name };
    // A domino room can be opened against the computer, which sits in the other
    // chair straight away so he can play alone.
    const botLevel = game === 'domino' && DOMINO_BOT_LEVELS.includes(String(body.bot)) ? String(body.bot) : null;
    if (botLevel) {
      const bot = BOTS[botLevel] || BOTS.medium;
      const seat = other(chosen);
      room.players[seat] = { id: `bot:${bot.name}`, name: bot.name, bot: botLevel, nameKey: 'dm.botSeat' };
      room.status = 'playing';
      room.botLevel = botLevel;
      room.chat.push({ system: true, key: 'dm.botSits', vars: {}, text: 'the computer sits down.', ts: Date.now() });
    }
    rememberRoom(session, code);
    rooms.set(code, room);
    broadcast(room);
    if (botLevel) scheduleDominoBotMove(room);
    return json(res, 200, { code, color: chosen, bot: botLevel, timeControl: { minutes: timeControl.minutes, inc: timeControl.inc || 0 } });
  }

  const m = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{4,8})(\/[a-z-]+)?$/);
  if (!m) return json(res, 404, { error: 'not found' });
  const room = rooms.get(m[1]);
  if (!room) return json(res, 404, { error: 'no such room' });
  const action = m[2] ? m[2].slice(1) : '';
  const seat = seatOf(room, session.id, session.name);
  room.lastSeen[session.id] = Date.now();

  if (req.method === 'GET' && action === '') {
    room.sockets = room.sockets || new Set();
    room.sockets.add(session.id);
    if (checkFlag(room)) broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'GET' && action === 'state') {
    room.sockets = room.sockets || new Set();
    room.sockets.add(session.id);
    if (checkFlag(room)) broadcast(room);
    const since = Number(url.searchParams.get('rev') || 0);
    if (room.rev > since) return json(res, 200, roomState(room, session));
    return new Promise((resolve) => {
      const waiter = { res, session, timer: null };
      waiter.timer = setTimeout(() => {
        room.waiters = room.waiters.filter((w) => w !== waiter);
        if (!res.writableEnded) json(res, 200, roomState(room, session));
        resolve();
      }, LONG_POLL_MS);
      room.waiters.push(waiter);
      res.on('close', () => {
        clearTimeout(waiter.timer);
        room.waiters = room.waiters.filter((w) => w !== waiter);
        resolve();
      });
    });
  }

  if (req.method === 'POST' && action === 'join') {
    room.sockets = room.sockets || new Set();
    room.sockets.add(session.id);
    let mySeat = seat;
    if (!mySeat) {
      if (!room.players.w) mySeat = 'w';
      else if (!room.players.b) mySeat = 'b';
      if (mySeat) {
        room.players[mySeat] = { id: session.id, name: session.name };
        rememberRoom(session, room.code);
        if (room.status === 'waiting' && room.players.w && room.players.b) {
          room.status = 'playing';
          clockStart(room);
        }
        broadcast(room);
      }
    }
    return json(res, 200, { ...roomState(room, session), color: mySeat || 'spectator' });
  }

  if (req.method === 'POST' && action === 'move') {
    if (!seat) return json(res, 403, { error: 'spectators cannot move' });
    if (checkFlag(room)) {
      broadcast(room);
      return json(res, 409, { error: 'time ran out', state: roomState(room, session) });
    }
    if (room.status === 'waiting') return json(res, 409, { error: 'waiting for an opponent' });
    if (room.status !== 'playing') return json(res, 409, { error: 'game is over' });
    if (room.chess.turn() !== seat) return json(res, 409, { error: 'not your turn' });
    const from = String(body.from || '');
    const to = String(body.to || '');
    const promotion = ['q', 'r', 'b', 'n'].includes(body.promotion) ? body.promotion : undefined;
    const fenBefore = room.chess.fen();
    let mv;
    try {
      mv = room.chess.move({ from, to, promotion });
    } catch {
      return json(res, 400, { error: 'illegal move' });
    }
    if (!mv) return json(res, 400, { error: 'illegal move' });
    applyMove(room, mv);
    if (room.teacher && seat === room.teacher.human) scheduleTeacherComment(room, { fenBefore, mv });
    if (room.coach && seat === room.coachSeat) scheduleTeacherComment(room, { fenBefore, mv });
    scheduleBotMove(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'domino') {
    if (room.game !== 'domino') return json(res, 400, { error: 'not a domino room' });
    if (!seat) return json(res, 403, { error: 'spectators cannot play' });
    if (room.status === 'waiting') return json(res, 409, { error: 'waiting for an opponent' });
    if (body.next) {
      if (room.domino.status === 'playing') return json(res, 409, { error: 'the round is still going' });
      if (room.domino.status === 'matchOver') {
        room.domino = dominoNewRound();
        room.rematch = { w: false, b: false };
        room.status = 'playing';
        broadcast(room);
        scheduleDominoBotMove(room);
        return json(res, 200, dominoState(room, session));
      }
      room.domino = dominoNextRound(room.domino);
      room.rematch = { w: false, b: false };
      room.status = 'playing';
      broadcast(room);
      scheduleDominoBotMove(room);
      return json(res, 200, dominoState(room, session));
    }
    const out = dominoPlay(room.domino, seat, { tile: body.tile, end: body.end });
    if (!out.ok) return json(res, out.error === 'not your turn' ? 409 : 400, { error: out.error });
    if (room.domino.status === 'matchOver') room.status = 'over';
    room.rematch = { w: false, b: false };
    broadcast(room);
    scheduleDominoBotMove(room);
    return json(res, 200, dominoState(room, session));
  }

  if (req.method === 'POST' && action === 'resign') {
    if (!seat) return json(res, 403, { error: 'spectators cannot resign' });
    if (room.status !== 'playing' && room.status !== 'waiting') return json(res, 409, { error: 'game is over' });
    room.status = 'resigned';
    room.result = { winner: other(seat), reason: 'resignation' };
    clockStop(room);
    recordResult(room);
    broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'rematch') {
    if (!seat) return json(res, 403, { error: 'spectators cannot rematch' });
    if (room.status === 'playing' || room.status === 'waiting') return json(res, 409, { error: 'game still going' });
    room.rematch[seat] = true;
    // A bot has no opinion: asking for another game is the whole answer.
    const foe = room.players[other(seat)];
    if (foe && foe.bot) room.rematch[other(seat)] = true;
    if (room.rematch.w && room.rematch.b) {
      const { w, b } = room.players;
      room.players = { w: b, b: w };
      room.chess = new Chess();
      room.moves = [];
      room.status = 'playing';
      room.result = null;
      room.rematch = { w: false, b: false };
      if (room.teacher) room.teacher = { seat: room.teacher.human, human: room.teacher.seat };
      // Colours swap, so the seat Eslam coaches has to swap with them or he
      // would start grading the bot's moves instead of the player's.
      if (room.coachSeat) room.coachSeat = other(room.coachSeat);
      clockReset(room);
      clockStart(room);
      room.chat.push({ system: true, key: 'chat.rematch', text: 'Rematch. Colours swapped.', ts: Date.now() });
      scheduleBotMove(room);
    }
    broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'draw') {
    if (!seat) return json(res, 403, { error: 'spectators cannot move' });
    if (room.status !== 'playing') return json(res, 409, { error: 'game is over' });
    const foe = other(seat);
    const how = body.action === 'decline' ? 'decline' : 'ask';
    if (how === 'decline') {
      room.draw = { w: false, b: false };
      broadcast(room);
      return json(res, 200, roomState(room, session));
    }
    room.draw[seat] = true;
    // A bot answers for itself: a dead level position is a draw, anything else
    // is not. It never makes the player wait.
    const foePlayer = room.players[foe];
    if (foePlayer && foePlayer.bot) {
      const out = await askEngine(room.chess.fen(), 400, null);
      const score = out && out.result ? Math.abs(out.result.score) : 999;
      if (score <= 40) {
        room.draw[foe] = true;
      } else {
        room.draw = { w: false, b: false };
        room.chat.push({ name: foePlayer.name, nameKey: foePlayer.nameKey, teacher: !!room.teacher, kind: 'decline', what: 'draw', ts: Date.now() });
        broadcast(room);
        return json(res, 200, roomState(room, session));
      }
    }
    if (room.draw.w && room.draw.b) {
      room.status = 'draw';
      room.result = { winner: null, reason: 'agreement' };
      room.draw = { w: false, b: false };
      clockStop(room);
      recordResult(room);
    }
    broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'takeback') {
    if (!seat) return json(res, 403, { error: 'spectators cannot move' });
    if (room.status !== 'playing') return json(res, 409, { error: 'game is over' });
    const foe = other(seat);
    if (body.action === 'decline') {
      room.takeback = { w: false, b: false };
      broadcast(room);
      return json(res, 200, roomState(room, session));
    }
    // Asking is only for the side to move; answering is for anyone.
    if (!room.takeback[foe] && room.chess.turn() !== seat) return json(res, 409, { error: 'not your turn' });
    room.takeback[seat] = true;
    const foePlayer = room.players[foe];
    if (foePlayer && foePlayer.bot) room.takeback[foe] = true;
    if (room.takeback.w && room.takeback.b) {
      // Take the asker's move and the reply off, so they are to move again.
      const asker = room.takeback.w ? 'w' : 'b';
      const plies = Math.min(2, room.moves.length);
      for (let i = 0; i < plies; i++) {
        room.chess.undo();
        room.moves.pop();
      }
      while (room.moves.length && room.chess.turn() !== asker) {
        room.chess.undo();
        room.moves.pop();
      }
      room.takeback = { w: false, b: false };
      room.rematch = { w: false, b: false };
      room.status = 'playing';
      room.result = null;
      if (room.clock) room.clock.turnStartedAt = Date.now();
      refreshStatus(room);
    }
    broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'chat') {
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) return json(res, 400, { error: 'empty' });
    room.chat.push({ name: session.name, color: seat, text, ts: Date.now() });
    if (room.chat.length > 200) room.chat = room.chat.slice(-200);
    broadcast(room);
    return json(res, 200, { ok: true });
  }

  if (req.method === 'POST' && action === 'hint') {
    // The whole point: this gate lives on the server. Nobody else's browser
    // ever learns a suggested move, and a friend calling this gets nothing.
    if (!coachFor(session)) return json(res, 403, { error: 'forbidden' });
    if (!seat) return json(res, 403, { error: 'forbidden' });
    if (room.game === 'domino') {
      if (room.status !== 'playing' || room.domino.status !== 'playing') return json(res, 409, { error: 'game is over' });
      if (room.domino.turn !== seat) return json(res, 409, { error: 'not your turn' });
      const advice = dominoBestMove(room.domino, seat);
      return json(res, 200, { tile: advice });
    }
    if (room.status !== 'playing') return json(res, 409, { error: 'game is over' });
    if (room.chess.turn() !== seat) return json(res, 409, { error: 'not your turn' });
    const now = Date.now();
    if (room.hintLockUntil && now < room.hintLockUntil) return json(res, 429, { error: 'slow down' });
    room.hintLockUntil = now + 400;
    const kind = coachKind(session) || 'study';
    const engineOut = await askEngine(room.chess.fen(), kind === 'deep' ? COACH_MS : STUDY_MS);
    if (!engineOut.result) return json(res, 503, { error: engineOut.error || 'engine busy' });
    return json(res, 200, { move: engineOut.result, rev: room.rev });
  }

  return json(res, 404, { error: 'not found' });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/vendor/chess.js') {
    return sendFile(res, path.join(__dirname, 'lib', 'chess.js'), '.js');
  }
  // The analysis page loads the engine in the browser; the wasm stays in one
  // place on disk instead of being copied into public/.
  if (rel === '/engine/stockfish-19-lite-single.wasm') {
    return sendFile(res, path.join(__dirname, 'lib', 'stockfish', 'stockfish-19-lite-single.wasm'), '.wasm');
  }
  const filePath = path.join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  sendFile(res, filePath, path.extname(filePath));
}

function sendFile(res, filePath, ext) {
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
      return;
    }
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'content-length': buf.length,
      'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
    });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname === '/healthz') return json(res, 200, { ok: true });
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end('method not allowed');
      return;
    }
    serveStatic(req, res, url);
  } catch (err) {
    if (!res.writableEnded) json(res, 400, { error: err.message || 'bad request' });
  }
});

server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://localhost');
  const key = req.headers['sec-websocket-key'];
  if (url.pathname !== '/ws' || !key) {
    socket.destroy();
    return;
  }
  const session = sessionFrom(req);
  if (!session) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    ['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${accept}`, '', ''].join('\r\n')
  );
  socket.setNoDelay(true);
  const conn = { socket, session, roomCode: null, buf: Buffer.alloc(0) };
  sockets.add(conn);
  socket.on('data', (d) => {
    conn.buf = Buffer.concat([conn.buf, d]);
    try {
      drain(conn);
    } catch {
      socket.destroy();
    }
  });
  const cleanup = () => {
    sockets.delete(conn);
    leaveSocketRoom(conn);
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

setInterval(() => {
  for (const conn of sockets) sendFrame(conn, 0x9, Buffer.alloc(0));
}, 25000).unref();

// Flag falls here, on the server, whether or not any browser is awake to see it.
// A room with no clock is skipped, so such a game can never end this way.
setInterval(() => {
  for (const room of rooms.values()) {
    if (checkFlag(room)) broadcast(room);
  }
}, FLAG_TICK_MS).unref();

setInterval(() => {
  const cutoff = Date.now() - 1000 * 60 * 60 * 24;
  for (const [code, room] of rooms) {
    if (room.lastActive < cutoff) rooms.delete(code);
  }
  for (const [token, s] of sessions) {
    if (s.createdAt < Date.now() - 1000 * 60 * 60 * 24 * 60) sessions.delete(token);
  }
  saveSoon();
}, 1000 * 60 * 30).unref();

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  chess-buddies is up');
  console.log(`  local:   http://localhost:${PORT}`);
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family === 'IPv4' && !a.internal) console.log(`  network: http://${a.address}:${PORT}   (${name})`);
    }
  }
  console.log('');
  console.log(`  owner account: ${OWNER_NAME}  (only this account gets the coach)`);
  console.log('  its password is set the first time it signs in.');
  console.log('');
  console.log('  recovery key (use it if you forget the password, or to claim the');
  console.log('  owner name the first time):');
  console.log(`  -->  ${config.ownerKey}  <--`);
  console.log('');
  console.log(`  open this once on your own device:  http://localhost:${PORT}/?key=${config.ownerKey}`);
  console.log('');
  if (store.mode === 'postgres') {
    console.log(`  accounts, sessions, friends and challenges: postgres at ${store.where}`);
    console.log(`  rooms: ${DATA_DIR}/rooms.json`);
  } else {
    console.log(`  everything lives in ${DATA_DIR} (config, accounts, sessions, rooms, challenges)`);
    console.log('  keep that folder on a disk, or set DATABASE_URL, if accounts should survive a deploy.');
  }
  console.log('');
});
