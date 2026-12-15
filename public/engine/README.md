# Stockfish, served to the browser

The analysis page runs the engine on the visitor's own device, so these two
files are fetched by the browser instead of being loaded on the server.

| File                             | What it is |
| -------------------------------- | ---------- |
| `stockfish-19-lite-single.js`    | the loader/host for the engine, also usable as a Web Worker |
| `Copying.txt`                    | the GPL-3.0 text |

The `.wasm` is not copied here: `server.js` serves
`/engine/stockfish-19-lite-single.wasm` straight out of
`lib/stockfish/stockfish-19-lite-single.wasm`, so the 1.8 MB network file exists
once in the repo and the build still finds it next to its own URL.

They are the same bytes as `lib/stockfish/` (the coach's copy), copied out of the
`stockfish` npm package version 19.0.2 (`nmrugg/stockfish.js`) and renamed from
`.cjs` to `.js` so the browser serves it as a script. The build finds its wasm
next to itself, so the two files stay together. `server.js` sends `.wasm` as
`application/wasm` so it can be compiled while it streams.

This is the analysis engine only. It reads finished games; nothing here is wired
to a live board.

Stockfish is GPL-3.0. A build that includes it is covered by that licence; the
source of this project is public, and `Copying.txt` is the licence text.
