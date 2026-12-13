# Stockfish, vendored

The coach's engine. Three files, copied unchanged out of the `stockfish` npm
package version 19.0.2 (`nmrugg/stockfish.js`), which builds the official
Stockfish sources for WebAssembly:

| File                             | What it is |
| -------------------------------- | ---------- |
| `stockfish-19-lite-single.cjs`   | the loader/host for the engine |
| `stockfish-19-lite-single.wasm`  | Stockfish 19, Lite net, single-threaded |
| `Copying.txt`                    | the GPL-3.0 text |

"Lite" is the small NNUE network: about 1.8 MB instead of 99 MB, still far
stronger than any human at the table. "Single" means one thread, because the
free host gives this process a fraction of one core and extra threads would only
fight over it.

The `.cjs` extension is load-bearing. This repo is `"type": "module"`, and the
build is CommonJS, so a plain `.js` name would make Node parse it as ESM and it
would fail on its first `require`. The build looks for its wasm next to itself
with the same base name, so keep the two files together.

`lib/engine.js` is the only thing that loads it: `createRequire` in, `uci`,
`position fen ...`, `go movetime ...` out, and the best move comes back as
`{ from, to, promotion, san, score, mateIn, depth, ms }`. `lib/hint-worker.js`
runs that in a worker thread so a search never blocks a move.

Nothing here is served to a browser: the static handler only serves `public/`.

Stockfish is GPL-3.0. A build that includes it is covered by that licence; the
source of this project is public, and `Copying.txt` is the licence text.
