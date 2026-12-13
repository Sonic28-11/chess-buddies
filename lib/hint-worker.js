// The coach runs off the main thread so a suggestion never stalls the game.
import { parentPort } from 'node:worker_threads';
import { createCoach } from './engine.js';

const coach = createCoach({ hashMb: 32 });

coach
  .ready()
  .then(() => parentPort.postMessage({ ready: true }))
  .catch((err) => parentPort.postMessage({ ready: false, error: err.message }));

parentPort.on('message', async ({ id, fen, timeMs }) => {
  try {
    const result = await coach.bestMove(fen, timeMs);
    parentPort.postMessage({ id, result });
  } catch (err) {
    parentPort.postMessage({ id, result: null, error: err.message });
  }
});
