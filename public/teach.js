// Why the coach likes a move, in words a beginner can use.
//
// The engine gives a move and a score; this turns that into one plain sentence
// about what the move does. It reads the position with chess.js, so the reason
// is about this board, not a template. English and Egyptian Arabic.

import { Chess } from '/vendor/chess.js';

const PIECE = {
  en: { p: 'a pawn', n: 'a knight', b: 'a bishop', r: 'a rook', q: 'the queen', k: 'the king' },
  ar: { p: 'بيدق', n: 'الحصان', b: 'الفيل', r: 'الرخ', q: 'الوزير', k: 'الملك' },
};

const SAY = {
  en: {
    mate: 'That is mate: the king has nowhere to go.',
    check: 'Check: the king has to deal with it right now.',
    capture: 'It takes {piece} off the board.',
    castle: 'Castling: the king tucks away and the rook joins the game.',
    promote: 'The pawn becomes a queen: a big upgrade.',
    develop: 'It brings {piece} out and covers more of the board.',
    centre: 'It takes the middle of the board, where the pieces work best.',
    attack: 'It puts pressure on {piece}.',
    quiet: 'The strongest move here: it improves your position without risk.',
    opening: 'Opening rule: pieces out first, then attack.',
  },
  ar: {
    mate: 'كش مات: الملك ملقاش فين يروح، خلصت.',
    check: 'كش: الملك لازم يتصرف في الحال.',
    capture: 'بتاخد {piece} من الخصم وترميها برة.',
    castle: 'تحصين: الملك بيتخبى والرخ بيدخل يلعب.',
    promote: 'البيدق بقى وزير، ترقية كبيرة.',
    develop: 'بتطلّع {piece} من بيته وتسيطر على مربعات أكتر.',
    centre: 'بتاخد وسط البورد، أهم مكان في الشطرنج.',
    attack: 'بتهدد {piece} بتاع الخصم.',
    quiet: 'أقوى نقلة في اللحظة دي: بتحسّن وضعك من غير مخاطرة.',
    opening: 'قاعدة الافتتاح: طلّع القطع الأول، وبعدين اهجم.',
  },
};

const CENTRE = new Set(['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5']);

function pieceName(type, lang) {
  const table = PIECE[lang] || PIECE.en;
  return table[type] || table.p;
}

/**
 * One sentence on what `move` does in `fen`.
 * @param {string} fen position before the move
 * @param {{from:string,to:string,promotion?:string|null}} move
 * @param {string} lang 'en' or 'ar'
 */
export function explainMove(fen, move, lang = 'en') {
  const say = SAY[lang] || SAY.en;
  if (!fen || !move || !move.from || !move.to) return '';
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return '';
  }
  const piece = game.get(move.from);
  if (!piece) return '';
  let played;
  try {
    played = game.move({ from: move.from, to: move.to, promotion: move.promotion || undefined });
  } catch {
    return '';
  }
  if (!played) return '';

  if (game.isCheckmate()) return say.mate;
  if (played.captured) {
    const taken = pieceName(played.captured, lang);
    if (played.promotion) return `${say.capture} ${say.promote}`.replace('{piece}', taken);
    return say.capture.replace('{piece}', taken);
  }
  if (played.promotion) return say.promote;
  if (played.san === 'O-O' || played.san === 'O-O-O') return say.castle;
  if (game.isCheck()) return say.check;

  // Does the piece it just moved now look at something?
  const threats = game.moves({ square: played.to, verbose: true }).filter((m) => m.captured);
  if (threats.length) {
    const worst = threats.sort(
      (a, b) => ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[b.captured] || 0) - ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[a.captured] || 0)
    )[0];
    return say.attack.replace('{piece}', pieceName(worst.captured, lang));
  }

  // A pawn into the middle, or a piece off the back rank.
  const backRank = piece.color === 'w' ? '1' : '8';
  if (piece.type === 'p' && CENTRE.has(played.to)) return say.centre;
  if (played.from[1] === backRank && (piece.type === 'n' || piece.type === 'b')) {
    return say.develop.replace('{piece}', pieceName(piece.type, lang));
  }
  if (piece.type === 'p' && CENTRE.has(played.to)) return say.centre;
  return say.quiet;
}
