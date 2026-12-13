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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const LONG_POLL_MS = 20000;
const MAX_BODY = 64 * 1024;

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

/* ------------------------------------------------------------------- store */

const sessions = new Map(); // token -> {id, account, name, keyOverride, createdAt}
const accounts = new Map(); // lowercase name -> {key, name, salt, hash, isOwner, createdAt}
const rooms = new Map(); // code -> room
const authFails = new Map(); // ip -> {count, resetAt}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

for (const s of readJson(path.join(DATA_DIR, 'sessions.json'), [])) sessions.set(s.token, s);
for (const a of readJson(path.join(DATA_DIR, 'accounts.json'), [])) accounts.set(a.key, a);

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
function coachFor(session) {
  if (!session) return false;
  if (session.keyOverride) return true;
  const account = accounts.get(session.account);
  return !!(account && account.isOwner);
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
    createdAt: room.createdAt,
    lastActive: room.lastActive,
    players: room.players,
    moves: room.moves,
    status: room.status,
    result: room.result,
    rematch: room.rematch,
    chat: room.chat,
  };
}

function newRoomObject(data) {
  return {
    ...data,
    chess: new Chess(),
    rev: 1,
    waiters: [],
    lastSeen: {},
  };
}

function hydrate(data) {
  const room = newRoomObject(data);
  for (const m of data.moves || []) {
    try {
      room.chess.move({ from: m.from, to: m.to, promotion: m.promotion });
    } catch {
      break;
    }
  }
  if (room.status === 'playing') refreshStatus(room);
  return room;
}

for (const data of readJson(path.join(DATA_DIR, 'rooms.json'), [])) {
  if (data && data.code) rooms.set(data.code, hydrate(data));
}

let saveTimer = null;
function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.writeFileSync(path.join(DATA_DIR, 'rooms.json'), JSON.stringify([...rooms.values()].map(roomToJson)));
      fs.writeFileSync(path.join(DATA_DIR, 'sessions.json'), JSON.stringify([...sessions.entries()].map(([token, s]) => ({ token, ...s }))));
      fs.writeFileSync(path.join(DATA_DIR, 'accounts.json'), JSON.stringify([...accounts.values()]));
    } catch (err) {
      console.error('save failed', err.message);
    }
  }, 400);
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

function seatOf(room, sessionId) {
  if (room.players.w && room.players.w.id === sessionId) return 'w';
  if (room.players.b && room.players.b.id === sessionId) return 'b';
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

function roomState(room, session) {
  const seat = session ? seatOf(room, session.id) : null;
  const chess = room.chess;
  return {
    code: room.code,
    rev: room.rev,
    createdAt: room.createdAt,
    fen: chess.fen(),
    turn: chess.turn(),
    moves: room.moves.map((m) => ({ san: m.san, from: m.from, to: m.to, color: m.color })),
    lastMove: lastMove(room),
    check: chess.isCheck(),
    status: room.status,
    result: room.result,
    players: {
      w: room.players.w ? { name: room.players.w.name, online: isOnline(room, 'w') } : null,
      b: room.players.b ? { name: room.players.b.name, online: isOnline(room, 'b') } : null,
    },
    rematch: room.rematch,
    chat: room.chat.slice(-60),
    you: session
      ? { name: session.name, color: seat || 'spectator', coach: coachFor(session) }
      : { name: null, color: 'spectator', coach: false },
  };
}

/* --------------------------------------------------------------- websockets */

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const sockets = new Set();

/* ------------------------------------------------------------------- engine */

const hintWorker = new Worker(new URL('./lib/hint-worker.js', import.meta.url));
let hintSeq = 0;
const hintPending = new Map();

hintWorker.on('message', (msg) => {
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

function askEngine(fen, timeMs, maxDepth) {
  return new Promise((resolve) => {
    const id = ++hintSeq;
    hintPending.set(id, { resolve });
    hintWorker.postMessage({ id, fen, timeMs, maxDepth });
    setTimeout(() => {
      if (hintPending.has(id)) {
        hintPending.delete(id);
        resolve({ result: null, error: 'engine timeout' });
      }
    }, timeMs + 5000).unref();
  });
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
    return json(res, 200, { name: account.name, coach: coachFor(session), isOwner: !!account.isOwner });
  }

  const session = sessionFrom(req);
  if (!session) return json(res, 401, { error: 'sign in first' });

  if (req.method === 'POST' && url.pathname === '/api/logout') {
    sessions.delete(session.token);
    saveSoon();
    res.setHeader('set-cookie', `cb_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure(req) ? '; Secure' : ''}`);
    return json(res, 200, { ok: true });
  }

  if (req.method === 'GET' && url.pathname === '/api/me') {
    const account = accounts.get(session.account);
    return json(res, 200, { name: session.name, coach: coachFor(session), isOwner: !!(account && account.isOwner) });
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

  if (req.method === 'POST' && url.pathname === '/api/rooms') {
    const color = ['w', 'b', 'random'].includes(body.color) ? body.color : 'w';
    const chosen = color === 'random' ? (crypto.randomInt(2) ? 'w' : 'b') : color;
    const code = makeCode();
    const room = newRoomObject({
      code,
      createdAt: Date.now(),
      lastActive: Date.now(),
      players: { w: null, b: null },
      moves: [],
      status: 'waiting',
      result: null,
      rematch: { w: false, b: false },
      chat: [],
    });
    room.players[chosen] = { id: session.id, name: session.name };
    rooms.set(code, room);
    broadcast(room);
    return json(res, 200, { code, color: chosen });
  }

  const m = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{4,8})(\/[a-z-]+)?$/);
  if (!m) return json(res, 404, { error: 'not found' });
  const room = rooms.get(m[1]);
  if (!room) return json(res, 404, { error: 'no such room' });
  const action = m[2] ? m[2].slice(1) : '';
  const seat = seatOf(room, session.id);
  room.lastSeen[session.id] = Date.now();

  if (req.method === 'GET' && action === '') {
    room.sockets = room.sockets || new Set();
    room.sockets.add(session.id);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'GET' && action === 'state') {
    room.sockets = room.sockets || new Set();
    room.sockets.add(session.id);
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
        if (room.status === 'waiting' && room.players.w && room.players.b) room.status = 'playing';
        broadcast(room);
      }
    }
    return json(res, 200, { ...roomState(room, session), color: mySeat || 'spectator' });
  }

  if (req.method === 'POST' && action === 'move') {
    if (!seat) return json(res, 403, { error: 'spectators cannot move' });
    if (room.status === 'waiting') return json(res, 409, { error: 'waiting for an opponent' });
    if (room.status !== 'playing') return json(res, 409, { error: 'game is over' });
    if (room.chess.turn() !== seat) return json(res, 409, { error: 'not your turn' });
    const from = String(body.from || '');
    const to = String(body.to || '');
    const promotion = ['q', 'r', 'b', 'n'].includes(body.promotion) ? body.promotion : undefined;
    let mv;
    try {
      mv = room.chess.move({ from, to, promotion });
    } catch {
      return json(res, 400, { error: 'illegal move' });
    }
    if (!mv) return json(res, 400, { error: 'illegal move' });
    room.moves.push({ san: mv.san, from: mv.from, to: mv.to, color: mv.color, promotion: mv.promotion || null });
    refreshStatus(room);
    room.rematch = { w: false, b: false };
    broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'resign') {
    if (!seat) return json(res, 403, { error: 'spectators cannot resign' });
    if (room.status !== 'playing' && room.status !== 'waiting') return json(res, 409, { error: 'game is over' });
    room.status = 'resigned';
    room.result = { winner: other(seat), reason: 'resignation' };
    broadcast(room);
    return json(res, 200, roomState(room, session));
  }

  if (req.method === 'POST' && action === 'rematch') {
    if (!seat) return json(res, 403, { error: 'spectators cannot rematch' });
    if (room.status === 'playing' || room.status === 'waiting') return json(res, 409, { error: 'game still going' });
    room.rematch[seat] = true;
    if (room.rematch.w && room.rematch.b) {
      const { w, b } = room.players;
      room.players = { w: b, b: w };
      room.chess = new Chess();
      room.moves = [];
      room.status = 'playing';
      room.result = null;
      room.rematch = { w: false, b: false };
      room.chat.push({ system: true, text: 'Rematch. Colours swapped.', ts: Date.now() });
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
    if (room.status !== 'playing') return json(res, 409, { error: 'game is over' });
    if (room.chess.turn() !== seat) return json(res, 409, { error: 'not your turn' });
    const now = Date.now();
    if (room.hintLockUntil && now < room.hintLockUntil) return json(res, 429, { error: 'slow down' });
    room.hintLockUntil = now + 400;
    const engineOut = await askEngine(room.chess.fen(), 900, 4);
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
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/vendor/chess.js') {
    return sendFile(res, path.join(__dirname, 'lib', 'chess.js'), '.js');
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
  console.log('  data lives in ./data (config.json, rooms.json, sessions.json)');
  console.log('');
});
