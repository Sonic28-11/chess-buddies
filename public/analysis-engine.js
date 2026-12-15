// Stockfish, in this browser, in a worker.
//
// The engine files are the same vendored build the coach uses (Stockfish 19
// Lite, single thread, GPL-3.0 — see public/engine/README.md). They are served
// as plain files and the build knows how to run as a Web Worker: it prints its
// UCI lines through postMessage and takes commands the same way. This file is
// the thin client around it: one search at a time, a promise per position.

const ENGINE_URL = '/engine/stockfish-19-lite-single.js';

export function createBrowserEngine({ url = ENGINE_URL, hashMb = 24 } = {}) {
  let worker = null;
  let ready = null;
  let queue = Promise.resolve();
  let pending = null;
  let dead = null;

  function settle(result) {
    if (!pending) return;
    const box = pending;
    pending = null;
    if (box.timer) clearTimeout(box.timer);
    if (box.grace) clearTimeout(box.grace);
    box.resolve(result);
  }

  function onLine(raw) {
    const line = String(raw || '').trim();
    if (!line) return;
    if (line === 'uciok') {
      worker.postMessage(`setoption name Hash value ${hashMb}`);
      worker.postMessage('setoption name Threads value 1');
      worker.postMessage('isready');
      return;
    }
    if (line === 'readyok') {
      if (ready && !ready.done) {
        ready.done = true;
        ready.resolve();
      }
      return;
    }
    if (!pending) return;
    if (line.startsWith('info ')) {
      // A bound is not a score, and the pv of a bound is not a plan.
      if (/\b(lower|upper)bound\b/.test(line)) return;
      if (/\bmultipv (\d+)/.test(line) && !/\bmultipv 1\b/.test(line)) return;
      const depth = /\bdepth (\d+)/.exec(line);
      const cp = /\bscore cp (-?\d+)/.exec(line);
      const mate = /\bscore mate (-?\d+)/.exec(line);
      const pv = /\bpv (.+)$/.exec(line);
      if (depth) pending.depth = Number(depth[1]);
      if (cp) {
        pending.cp = Number(cp[1]);
        pending.mate = null;
      } else if (mate) {
        pending.mate = Number(mate[1]);
        pending.cp = null;
      }
      if (pv) pending.pv = pv[1].trim().split(/\s+/).slice(0, 8);
      return;
    }
    if (line.startsWith('bestmove')) {
      const box = pending;
      const uci = line.split(/\s+/)[1] || null;
      settle({
        bestUci: uci && uci !== '(none)' ? uci : null,
        cp: box ? box.cp : null,
        mate: box ? box.mate : null,
        depth: box ? box.depth : 0,
        pv: box ? box.pv : [],
      });
    }
  }

  function start() {
    worker = new Worker(url);
    worker.onmessage = (event) => onLine(event.data);
    worker.onerror = (event) => {
      dead = (event && (event.message || event.type)) || 'engine failed to start';
      if (ready && !ready.done) {
        ready.done = true;
        ready.reject(new Error(dead));
      }
      settle(null);
    };
    ready = { done: false };
    ready.promise = new Promise((resolve, reject) => {
      ready.resolve = resolve;
      ready.reject = reject;
    });
    worker.postMessage('uci');
  }

  function waitReady() {
    if (!worker) start();
    return ready.promise;
  }

  function search(fen, { movetime = 0, depth = 0 } = {}) {
    const run = async () => {
      await waitReady();
      if (dead) throw new Error(dead);
      const answer = await new Promise((resolve) => {
        const box = { resolve, cp: null, mate: null, depth: 0, pv: [], timer: null, grace: null };
        // A depth target keeps one position comparable with the next; the clock
        // is only a guard for a phone that cannot get there in time.
        const budget = movetime || (depth ? depth * 220 + 3000 : 6000);
        box.timer = setTimeout(() => {
          worker.postMessage('stop');
          box.grace = setTimeout(() => settle(null), 2500);
        }, budget);
        pending = box;
        worker.postMessage(`position fen ${fen}`);
        worker.postMessage(depth ? `go depth ${Math.round(depth)}` : `go movetime ${Math.max(40, Math.round(movetime || 150))}`);
      });
      return answer;
    };
    const next = queue.then(run, run);
    queue = next.then(
      () => {},
      () => {}
    );
    return next;
  }

  return {
    ready: waitReady,
    search,
    quit() {
      try {
        worker && worker.terminate();
      } catch {
        /* already gone */
      }
      worker = null;
      dead = 'closed';
    },
    get failed() {
      return dead;
    },
  };
}
