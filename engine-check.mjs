import { createCoach } from '/tmp/cb/lib/engine.js';
const coach = createCoach({ hashMb: 32 });
const best = await coach.bestMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 300);
console.log('engine said', JSON.stringify(best));
coach.close();
