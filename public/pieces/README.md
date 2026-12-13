# Piece sets

Three classic sets, copied unchanged from the Lichess repository
(`lichess-org/lila`, `public/piece/<set>/`). One file per piece, named
`<colour><PIECE>.svg`: `wK` is the white king, `bP` the black pawn, and so on.
The board loads them as plain images, so there is no build step and nothing is
fetched from the network.

| Folder     | Set        | Author                                                       | Licence |
| ---------- | ---------- | ------------------------------------------------------------ | ------- |
| `cburnett` | Cburnett   | [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett) | [GPLv2+](https://www.gnu.org/licenses/gpl-2.0.txt) |
| `merida`   | Merida     | Armando Hernandez Marroquin                                   | [GPLv2+](https://www.gnu.org/licenses/gpl-2.0.txt) |
| `maestro`  | Maestro    | [sadsnake1](https://lichess.org/@/sadsnake1)                  | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |

Licences as listed by Lichess in `COPYING.md` at the time these files were
taken. Two notes worth keeping in view:

- **Cburnett and Merida are GPLv2+.** They stay under that licence here: the
  files are unchanged, and this project is shared as source. If you redistribute
  a build, keep these files and this notice with it.
- **Maestro is CC BY-NC-SA 4.0: non-commercial.** It is fine for this private
  table, but it may not be used in anything sold or ad-supported. If that ever
  changes, delete the `maestro` folder and the `maestro` entry in
  `public/pieces.js`; the app falls back to Cburnett.

The names Cburnett, Merida and Maestro belong to their authors. Nothing here
claims otherwise.
