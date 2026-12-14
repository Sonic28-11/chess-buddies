// The coach's brain: Stockfish, compiled to WebAssembly and vendored under
// lib/stockfish so the app still installs nothing and builds nothing. It runs
// here on the server, never in a browser, so nobody visiting the site can find
// the assistant, read its evaluation, or ask it for a move.
//
// The engine files are Stockfish 19 (Lite, single-threaded WASM) as built by
// nmrugg/stockfish.js from the official Stockfish sources. Stockfish is
// GPL-3.0: lib/stockfish/Copying.txt carries the licence and
// lib/stockfish/README.md says where the build came from.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from './chess.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_FILE = path.join(HERE, 'stockfish', 'stockfish-19-lite-single.cjs');
const require = createRequire(import.meta.url);

// How long the coach is allowed to think. Even a weak free host reaches
// double-digit depth in this time, which is far past anyone at the table.
export const COACH_MS = Number(process.env.COACH_MS || 1400);

/**
 * Start the engine and return a small client for it.
 * `bestMove(fen, ms)` resolves to { from, to, promotion, san, score, mateIn,
 * depth, ms } for the side to move, or null when the position is already over.
 */
export function createCoach({ hashMb = 32 } = {}) {
  const start = require(ENGINE_FILE);
  let engine = null;
  const queued = [];
  const send = (cmd) => {
    if (engine) engine.processCommand(cmd);
    else queued.push(cmd);
  };

  let pending = null;
  let readyDone = false;
  let markReady = () => {};
  const ready = new Promise((resolve) => {
    markReady = resolve;
  });

  // The engine answers inside its own command loop, so anything sent straight
  // from a listener is dropped. Options and the readiness probe go out on the
  // next tick, and a probe repeats until the engine answers.
  const probe = () => {
    send(`setoption name Hash value ${hashMb}`);
    send('setoption name Threads value 1');
    send('isready');
  };

  const onLine = (raw) => {
    const line = String(raw).trim();
    if (line === 'uciok') {
      setTimeout(probe, 0);
      return;
    }
    if (line === 'readyok') {
      if (!readyDone) {
        readyDone = true;
        markReady();
      }
      return;
    }
    if (!pending) return;
    if (line.startsWith('info ')) {
      // A bound is not a real score, so it never overwrites the last one.
      if (/\b(lower|upper)bound\b/.test(line)) return;
      const depth = /\bdepth (\d+)/.exec(line);
      const cp = /\bscore cp (-?\d+)/.exec(line);
      const mate = /\bscore mate (-?\d+)/.exec(line);
      if (depth) pending.depth = Number(depth[1]);
      if (cp) {
        pending.cp = Number(cp[1]);
        pending.mate = null;
      } else if (mate) {
        pending.mate = Number(mate[1]);
        pending.cp = null;
      }
      return;
    }
    if (line.startsWith('bestmove')) {
      const done = pending;
      pending = null;
      if (done.timer) clearTimeout(done.timer);
      done.resolve({
        uci: line.split(/\s+/)[1] || null,
        depth: done.depth,
        cp: done.cp,
        mate: done.mate,
      });
    }
  };

  // The build takes its output through a listener property, not an argument:
  // anything it prints before the listener is attached goes to stdout instead.
  engine = start();
  engine.listener = onLine;
  for (const cmd of queued.splice(0)) engine.processCommand(cmd);
  send('uci');

  const probeTimer = setInterval(() => {
    if (readyDone) {
      clearInterval(probeTimer);
      return;
    }
    setTimeout(probe, 0);
  }, 700);
  if (probeTimer.unref) probeTimer.unref();

  function search(fen, timeMs, skill) {
    return new Promise((resolve) => {
      const box = { resolve, depth: 0, cp: null, mate: null, timer: null };
      box.timer = setTimeout(() => {
        if (pending !== box) return;
        pending = null;
        send('stop');
        resolve(null);
      }, timeMs + 8000);
      if (box.timer.unref) box.timer.unref();
      pending = box;
      // A bot level is just the engine told to play weaker; the coach leaves it
      // at full strength.
      if (skill !== null && skill !== undefined) {
        const level = Math.max(0, Math.min(20, Math.round(skill)));
        send(`setoption name Skill Level value ${level}`);
      } else {
        send('setoption name Skill Level value 20');
      }
      send(`position fen ${fen}`);
      send(`go movetime ${Math.max(150, Math.round(timeMs))}`);
    });
  }

  // One search at a time. The engine has a single pending slot, so two callers
  // asking at once (the coach grading a move while a bot looks at its reply)
  // would answer each other and lose both moves. Every request waits its turn.
  let queue = Promise.resolve();
  function oneAtATime(task) {
    const run = queue.then(task, task);
    queue = run.then(
      () => {},
      () => {}
    );
    return run;
  }

  return {
    ready: () => ready,
    bestMove(fen, timeMs = COACH_MS, skill = null) {
      return oneAtATime(async () => {
        await ready;
        const root = new Chess(fen);
        if (root.isGameOver()) return null;
        const started = Date.now();
        const out = await search(fen, timeMs, skill);
        if (!out || !out.uci || out.uci === '(none)') return null;
        const from = out.uci.slice(0, 2);
        const to = out.uci.slice(2, 4);
        const promotion = out.uci.length > 4 ? out.uci[4] : undefined;
        const legal = root
          .moves({ verbose: true })
          .find((m) => m.from === from && m.to === to && (m.promotion || null) === (promotion || null));
        if (!legal) return null;
        // The engine scores from the side to move; the card reads white's side.
        const sign = root.turn() === 'w' ? 1 : -1;
        return {
          from,
          to,
          promotion: promotion || null,
          san: legal.san,
          score: out.cp === null || out.cp === undefined ? 0 : out.cp * sign,
          mateIn: out.mate === null || out.mate === undefined ? null : out.mate,
          depth: out.depth || 0,
          ms: Date.now() - started,
        };
      });
    },
    close() {
      try {
        engine.terminate();
      } catch {
        /* already gone */
      }
    },
  };
}
