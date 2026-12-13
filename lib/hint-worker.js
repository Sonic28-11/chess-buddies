// The engine runs off the main thread so a suggestion never stalls the game.
import { parentPort } from 'node:worker_threads';
import { bestMove } from './engine.js';

parentPort.on('message', ({ id, fen, timeMs, maxDepth }) => {
  try {
    const result = bestMove(fen, { timeMs, maxDepth });
    parentPort.postMessage({ id, result });
  } catch (err) {
    parentPort.postMessage({ id, result: null, error: err.message });
  }
});
