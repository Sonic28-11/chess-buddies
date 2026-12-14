import { sfx } from '/sfx.js';

// The teaching system, built the way Duolingo builds one.
//
// Two screens: a path of lessons you walk down, and a lesson you play through.
// The lesson has the pieces the reference app has, and nothing invented:
// a top bar with hearts, energy and a progress bar, a "new concept" tag, a big
// prompt, Eslam in the corner with a speech bubble, the board, a hint bulb and
// one big button at the bottom. Right answers turn green, wrong ones turn red
// and show the move that was right, and the last screen says what the lesson
// earned: XP, accuracy and the streak.
//
// Content is not new: the ideas come from lessons.js, the exercises come from
// the same engine-confirmed tactics set the trainer used, so every move here
// has been checked by Stockfish before it shipped. Solving a position in a
// lesson marks it solved in the old set too, so his progress carries over.
import { Chess } from '/vendor/chess.js';
import { pieceImg } from '/pieces.js';
import { t, getLang } from '/i18n.js';
import { PUZZLES } from '/puzzles.js';
import { boardSummary } from '/coach.js';

const FILES = 'abcdefgh';
const PUZZLES_PER_LESSON = 4;
const XP_PER_LESSON = 10;
const XP_PERFECT = 5;

// words that get Duolingo's purple treatment inside a hint
const KEY_WORDS = [
  'كش مات', 'التحصين', 'الشوكة', 'التثبيت', 'الوزير', 'الرخ', 'الفيل', 'الحصان',
  'البيدق', 'الملك', 'الوسط', 'الافتتاح', 'المربعات', 'الخط', 'القطر',
  'checkmate', 'castling', 'fork', 'pin', 'queen', 'rook', 'bishop', 'knight',
  'pawn', 'king', 'centre', 'center', 'opening', 'file', 'diagonal',
];

const P = {
  xp: 0,
  streak: 0,
  done: {},          // nodeId -> timestamp
  solved: new Set(), // puzzle ids, same set the trainer kept
  signedIn: false,
  loaded: false,
  error: false,
};

/* ------------------------------------------------------------------ helpers */

function fenBoard(fen) {
  const rows = fen.split(' ')[0].split('/');
  const out = [];
  for (let r = 0; r < 8; r++) {
    const line = [];
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) line.push(null);
      else line.push({ type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' });
    }
    out.push(line);
  }
  return out;
}

function sanOf(puzzle) {
  if (puzzle.san) return puzzle.san;
  try {
    const game = new Chess(puzzle.fen);
    const move = game.move({ from: puzzle.from, to: puzzle.to, promotion: puzzle.promotion || undefined });
    return move ? move.san : `${puzzle.from}${puzzle.to}`;
  } catch {
    return `${puzzle.from}${puzzle.to}`;
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/** The hint line, with the one word that matters picked out the way Duolingo does. */
function highlight(text) {
  const safe = escapeHtml(text);
  const lang = getLang();
  const words = lang === 'ar' ? KEY_WORDS.slice(0, 15) : KEY_WORDS.slice(15);
  for (const word of words) {
    const at = safe.indexOf(word);
    if (at >= 0) {
      return `${safe.slice(0, at)}<b class="duo-hi">${word}</b>${safe.slice(at + word.length)}`;
    }
  }
  return safe;
}


/* Small inline icons: the app ships no emoji font, and a missing glyph is a
   box on the screen. These are plain paths, coloured by CSS. */
const ICON = {
  flame: '<path d="M12 3c2.6 3.2 5 5.6 5 9a5 5 0 0 1-10 0c0-2 .9-3.6 2.2-5.2.3 1.4 1 2.4 2 2.9-.6-2.2-.3-4.5.8-6.7z"/>',
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>',
  heart: '<path d="M12 21s-8-4.6-8-10a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.4-8 10-8 10z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
  lock: '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/>',
  check: '<path d="M4 12.5 9.5 18 20 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  bulb: '<path d="M12 2a7 7 0 0 1 4 12.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3A7 7 0 0 1 12 2zM9 21h6v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-1z"/>',
  trophy: '<path d="M7 4h10v3a5 5 0 0 1-4 4.9V15h3v2H8v-2h3v-3.1A5 5 0 0 1 7 7V4zM4 5h3v3a4 4 0 0 1-3-4zm16 0h-3v3a4 4 0 0 0 3-4z"/>',
};

function icon(name, cls = '') {
  return `<svg class="duo-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] || ''}</svg>`;
}

/* ---------------------------------------------------------------- progress */

async function loadProgress() {
  try {
    const [learn, puzzles] = await Promise.all([
      fetch('/api/learn', { credentials: 'same-origin' }),
      fetch('/api/puzzles', { credentials: 'same-origin' }),
    ]);
    if (learn.status === 401) {
      P.signedIn = false;
      P.loaded = true;
      return;
    }
    const data = await learn.json();
    P.xp = Number(data.xp) || 0;
    P.streak = Number(data.streak) || 0;
    P.done = data.done && typeof data.done === 'object' ? data.done : {};
    P.signedIn = true;
    if (puzzles.ok) {
      const pz = await puzzles.json();
      P.solved = new Set(pz.solved || []);
    }
  } catch {
    P.error = true;
  }
  P.loaded = true;
}

async function savePuzzle(id) {
  if (!P.signedIn || P.solved.has(id)) return;
  P.solved.add(id);
  try {
    await fetch('/api/puzzles', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  } catch {
    /* the board still works offline, the server copy catches up next time */
  }
}

async function saveLesson(nodeId, perfect) {
  P.done[nodeId] = Date.now();
  let earned = XP_PER_LESSON + (perfect ? XP_PERFECT : 0);
  P.xp += earned;
  if (!P.signedIn) return earned;
  try {
    const res = await fetch('/api/learn', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ node: nodeId, perfect: !!perfect }),
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data.xp === 'number') P.xp = data.xp;
      if (typeof data.streak === 'number') P.streak = data.streak;
      if (typeof data.earned === 'number') earned = data.earned;
      if (data.done && typeof data.done === 'object') P.done = data.done;
    }
  } catch {
    /* keep the local copy */
  }
  return earned;
}

/* ------------------------------------------------------------------ content */

// The curriculum, from nothing to playing: seven stages, three lessons each.
// A stage opens when the one before it is finished, and the tactics inside a
// lesson come from the same engine-confirmed set the trainer used, at the
// level the stage has reached. The first stage is not tactics at all: it is
// the board, the pieces, and how each one travels.
export const CURRICULUM = [
  {
    id: 'basics',
    level: 1,
    title: { ar: 'الأساسيات', en: 'the basics' },
    sub: { ar: 'من الصفر: البورد والقطع', en: 'from zero: the board and the pieces' },
    lessons: [
      {
        title: { ar: 'البورد والرخ', en: 'the board and the rook' },
        body: {
          ar: 'البورد ٨ صفوف × ٨ أعمدة. كل لاعب عنده ملك ووزير ورخين وفيلين وحصانين وتمانية بيادق. الرخ بيمشي على الخطوط المستقيمة، طول وعرض، لأي مسافة.',
          en: 'The board is 8 by 8. Each side has a king, a queen, two rooks, two bishops, two knights and eight pawns. A rook travels in straight lines, as far as it likes.',
        },
        tip: { ar: 'الملك أهم قطعة. الوزير أقوى قطعة.', en: 'The king matters most. The queen hits hardest.' },
        drills: [
          { fen: '7k/8/8/3R4/8/8/8/4K3 w - - 0 1', ask: { ar: 'حرّك الرخ لأي مربع على خطه', en: 'move the rook anywhere along its lines' }, why: { ar: 'الرخ بيمشي على الخطوط المستقيمة: طول أو عرض، لأي مسافة.', en: 'The rook goes along files and ranks, as far as the board lets it.' } },
          { fen: '7k/8/8/8/8/8/8/R3K3 w - - 0 1', ask: { ar: 'الرخ في a1. حرّكه', en: 'the rook is on a1. move it' }, why: { ar: 'من الزاوية، الرخ عنده ١٤ مربع قدامه.', en: 'From a corner the rook has fourteen squares to choose from.' } },
          { fen: '7k/8/8/p7/8/8/8/R3K3 w - - 0 1', ask: { ar: 'خد البيدق بالرخ', en: 'take the pawn with the rook' }, why: { ar: 'الرخ بياكل بنفس طريق مشيه: على الخط، لأي مسافة.', en: 'A rook captures the way it moves: along the line, any distance.' } },
          { fen: '7k/8/8/8/8/8/8/4K2R w - - 0 1', ask: { ar: 'الرخ في h1. حرّكه', en: 'the rook is on h1. move it' }, why: { ar: 'الرخ بيوصل لآخر البورد في نقلة واحدة، لو الطريق فاضي.', en: 'A rook crosses the whole board in one move when the line is clear.' } },
        ],
      },
      {
        title: { ar: 'البيدق', en: 'the pawn' },
        body: {
          ar: 'البيدق بيتقدم خطوة واحدة للأمام، وخطوتين في أول نقلة. بياخد مايل قدامه، مش على طول. وعمره ما بيرجع لورا.',
          en: 'A pawn steps one square forward, or two on its first move. It captures diagonally, never straight ahead, and it never goes back.',
        },
        tip: { ar: 'البيدق اللي بيوصل آخر البورد بيترقّى لوزير.', en: 'A pawn that reaches the far end becomes a queen.' },
        drills: [
          { fen: '7k/8/8/8/8/8/4P3/4K3 w - - 0 1', ask: { ar: 'قدّم البيدق', en: 'push the pawn' }, why: { ar: 'البيدق بيتقدم خطوة، أو خطوتين في أول نقلة ليه.', en: 'A pawn steps forward, or two squares on its first move.' } },
          { fen: '7k/8/8/8/8/3p4/4P3/4K3 w - - 0 1', ask: { ar: 'خد البيدق اللي جنبه', en: 'take the pawn beside it' }, why: { ar: 'البيدق بياكل مايل، مش على طول.', en: 'A pawn captures on the slant, never straight ahead.' } },
          { fen: '7k/8/8/8/4P3/8/8/4K3 w - - 0 1', ask: { ar: 'البيدق في e4. قدّمه', en: 'the pawn is on e4. push it' }, why: { ar: 'بعد أول نقلة، البيدق خطوة واحدة بس كل مرة.', en: 'After its first move a pawn advances one square at a time.' } },
          { fen: '7k/8/8/3p4/4P3/8/8/4K3 w - - 0 1', ask: { ar: 'خد بيدق d5', en: 'take the pawn on d5' }, why: { ar: 'البيدق اللي في e4 بياكل اللي في d5 لأنه قدامه مايل.', en: 'The e4 pawn takes on d5 because that is the square it attacks.' } },
        ],
      },
      {
        title: { ar: 'الحصان والفيل', en: 'the knight and the bishop' },
        body: {
          ar: 'الحصان بينط حرف L: مربعين في اتجاه ومربع على الجنب، وبينط فوق القطع. الفيل بيمشي على القطر بس، وكل فيل بيفضل على لون واحد طول الجيم.',
          en: 'The knight jumps in an L: two squares one way, one the other, over anything in the way. The bishop stays on one colour for the whole game, along the diagonals.',
        },
        tip: { ar: 'الحصان في الوسط بيشوف تمانية مربعات، على الجنب اتنين.', en: 'A knight in the middle sees eight squares; on the edge, two.' },
        drills: [
          { fen: '7k/8/8/3N4/8/8/8/4K3 w - - 0 1', ask: { ar: 'انط بالحصان', en: 'jump with the knight' }, why: { ar: 'الحصان بينط حرف L، ومش بيتأثر بأي قطعة في طريقه.', en: 'The knight jumps in an L and nothing can block it.' } },
          { fen: '7k/8/8/8/8/8/8/1N2K3 w - - 0 1', ask: { ar: 'الحصان في b1. حرّكه', en: 'the knight is on b1. move it' }, why: { ar: 'من الزاوية الحصان عنده مربعين بس، ومن الوسط تمانية.', en: 'From the corner a knight has two squares; from the middle, eight.' } },
          { fen: '7k/8/8/3B4/8/8/8/4K3 w - - 0 1', ask: { ar: 'حرّك الفيل على قطره', en: 'move the bishop along its diagonal' }, why: { ar: 'الفيل بيمشي على القطر بس، وبيعيش على لون واحد طول الجيم.', en: 'A bishop only moves on diagonals, and stays on one colour all game.' } },
          { fen: '7k/1p6/8/8/3B4/8/8/4K3 w - - 0 1', ask: { ar: 'خد البيدق بالفيل', en: 'take the pawn with the bishop' }, why: { ar: 'الفيل في d4 شايف القطر لحد b6، فالبيدق في مرماه.', en: 'The d4 bishop sees the whole diagonal to b6, so that pawn is in range.' } },
        ],
      },
    ],
  },
  {
    id: 'openings',
    level: 1,
    title: { ar: 'الافتتاحيات', en: 'the openings' },
    sub: { ar: 'أول عشر نقلات', en: 'the first ten moves' },
    lessons: [
      {
        title: { ar: 'ابدأ من الوسط', en: 'start in the middle' },
        body: {
          ar: 'ابدأ ببيدق في الوسط، e4 أو d4. الحركة دي بتفتح الطريق للفيل والوزير وبتدي قطعك مساحة تلعب فيها.',
          en: 'Open with a centre pawn, e4 or d4. It frees your bishop and queen and gives your pieces room to work.',
        },
        tip: { ar: 'بيدقين في الوسط أحسن من عشر حركات على الجنب.', en: 'Two centre pawns beat ten side moves.' },
      },
      {
        title: { ar: 'طلّع قطعك', en: 'bring the pieces out' },
        body: {
          ar: 'الحصان اللي قاعد في بيته مش بيعمل حاجة. طلّع الحصنة والفيلة قبل ما تفكر تهجم، ومتحركش نفس القطعة مرتين من غير سبب.',
          en: 'A knight on the back rank does nothing. Get the knights and bishops out before you look for an attack, and do not move the same piece twice without a reason.',
        },
        tip: { ar: 'القطعة اللي متحركتش عمرها ما ساعدت.', en: 'A piece that never moved never helped.' },
      },
      {
        title: { ar: 'حصّن بدري', en: 'castle early' },
        body: {
          ar: 'التحصين بيحط الملك ورا البيادق وبيقرّب الرخ من الوسط. اعمله في أول عشر حركات، قبل ما البورد يتفتح.',
          en: 'Castling puts the king behind pawns and brings a rook towards the middle. Do it in the first ten moves, before the board opens up.',
        },
        tip: { ar: 'الملك اللي لسه ما اتحصّنش هدف سهل.', en: 'An uncastled king is a target.' },
      },
    ],
  },
  {
    id: 'attack',
    level: 2,
    title: { ar: 'الهجوم', en: 'attacking play' },
    sub: { ar: 'تهجم على الملك', en: 'going at the king' },
    lessons: [
      {
        title: { ar: 'اهجم على الملك', en: 'attack the king' },
        body: {
          ar: 'الهجوم الحقيقي بيبدأ لما قطعك كلها بتبص على نفس الناحية. قبل ما تهجم، اسأل: مين هيشترك معايا؟',
          en: 'A real attack starts when your pieces all look at the same side of the board. Before you attack, ask who is coming with you.',
        },
        tip: { ar: 'قطعة واحدة لوحدها مش هجوم، دي تهديد.', en: 'One piece alone is a threat, not an attack.' },
      },
      {
        title: { ar: 'افتح خط على الملك', en: 'open a line to the king' },
        body: {
          ar: 'لو ملكه متحصّن ورا بيادقه، البيادق دي هي السور. ضربة بيدق أو تضحية قطعة بتفتح الخط، وبعدها القطع بتوصل.',
          en: 'If his king sits behind its pawns, those pawns are the wall. A pawn break or a sacrifice opens the line, and then the pieces arrive.',
        },
        tip: { ar: 'السور اللي بيتفتح مرة، بيفضل مفتوح.', en: 'A wall you break once stays broken.' },
      },
      {
        title: { ar: 'التضحية بتحسب', en: 'sacrifice with a reason' },
        body: {
          ar: 'التضحية مش شجاعة، دي حساب: بتدي قطعة وتاخد ملك. لو مش شايف الكش مات في الآخر، مترميش حاجة.',
          en: 'A sacrifice is arithmetic, not bravery: you give a piece and take the king. If you cannot see the mate at the end, do not throw anything away.',
        },
        tip: { ar: 'لو الحساب مش مظبوط، التضحية غلطة غالية.', en: 'If the count is off, a sacrifice is an expensive mistake.' },
      },
    ],
  },
  {
    id: 'defense',
    level: 2,
    title: { ar: 'الدفاع', en: 'defence' },
    sub: { ar: 'تشوف الخطر قبل ما ييجي', en: 'seeing it coming' },
    lessons: [
      {
        title: { ar: 'شوف هو بيهدد إيه', en: 'what is he threatening?' },
        body: {
          ar: 'قبل كل نقلة بتاعتك، بص على آخر نقلة بتاعته واسأل: هو بيهدد إيه دلوقتي؟ الإجابة دي بتحدد نقلتك.',
          en: 'Before every move of yours, look at his last one and ask what it threatens. That answer decides your move.',
        },
        tip: { ar: 'اللي بيحسب نقلته بس، بيخسر.', en: 'The player who only counts his own moves loses.' },
      },
      {
        title: { ar: 'دافع بالقطع مش بالخوف', en: 'defend with pieces' },
        body: {
          ar: 'الدفاع مش بيادق قدام الملك وبس. قطعة بتحمي مربع ضعيف أحسن من بيدق بيتحرك ويخلي مكانه فاضي.',
          en: 'Defence is not only pawns in front of the king. A piece covering the weak square beats a pawn that moves and leaves a hole.',
        },
        tip: { ar: 'المربع الضعيف اللي محدش بيحميه، هو اللي بيتضرب.', en: 'The square nobody guards is the one that gets hit.' },
      },
      {
        title: { ar: 'وانت كسبان، بدّل', en: 'when ahead, trade' },
        body: {
          ar: 'لو انت كسبان قطعة، كل تبديل بيقرّبك من الفوز. لو انت خسران، دوّر على تعقيد البورد مش على التبديل.',
          en: 'If you are a piece up, every trade brings the win closer. If you are down, look to complicate, not to trade.',
        },
        tip: { ar: 'القطع الأقل على البورد، الحساب أسهل.', en: 'Fewer pieces on the board means easier counting.' },
      },
    ],
  },
  {
    id: 'mate',
    level: 1,
    title: { ar: 'كش مات', en: 'checkmate' },
    sub: { ar: 'أنماط بتخلص الجيم', en: 'the patterns that end games' },
    lessons: [
      {
        title: { ar: 'كش مات في نقلة', en: 'mate in one' },
        body: {
          ar: 'قبل أي حاجة، بص: هو الملك عنده مربع يهرب فيه؟ لو مفيش، ونقلتك بتقفل آخر مربع، دي كش مات.',
          en: 'Before anything else, look: does his king have a square to run to? If not, and your move shuts the last one, that is mate.',
        },
        tip: { ar: 'الكش مش مات. المربع اللي بيقفل، هو اللي بيكسب.', en: 'Check is not mate. The square you close is what wins.' },
      },
      {
        title: { ar: 'مات الصف الأخير', en: 'the back-rank mate' },
        body: {
          ar: 'ملك محصور ورا بيادقه، ورخ بيدخل من الصف الأخير: أشهر مات في الشطرنج. دايماً سيب مربع للملك بتاعك.',
          en: 'A king stuck behind its own pawns and a rook arriving on the back rank: the most common mate there is. Always leave your own king a square.',
        },
        tip: { ar: 'بيدق واحد متحرك بيفتح الباب.', en: 'One pawn moved forward opens the door.' },
      },
      {
        title: { ar: 'الملك والوزير', en: 'king and queen' },
        body: {
          ar: 'لو انت لوحدك مع الوزير والملك، قرّب ملكك الأول، وبعدين ادفع ملكه للجنب بالوزير. الوزير لوحده بيعمل كش ومش بيعمل مات.',
          en: 'With only a queen and king, walk your king up first, then drive his king to the edge with the queen. The queen alone gives checks, not mate.',
        },
        tip: { ar: 'الوزير بيدفع، الملك بيقفل.', en: 'The queen pushes; the king closes.' },
      },
    ],
  },
  {
    id: 'endgame',
    level: 2,
    title: { ar: 'النهايات', en: 'the endgame' },
    sub: { ar: 'لما البورد يفضى', en: 'when the board empties' },
    lessons: [
      {
        title: { ar: 'الملك بيشتغل', en: 'the king goes to work' },
        body: {
          ar: 'في النهاية الملك مش بيتخبى، ده بيطلع يشتغل. ملك في الوسط أقوى من ملك قاعد في بيته.',
          en: 'In the endgame the king is not hiding, it is working. A king in the middle is stronger than a king at home.',
        },
        tip: { ar: 'كل نقلة ملك قريبة من الوسط بتفرق.', en: 'Every step the king takes towards the middle counts.' },
      },
      {
        title: { ar: 'البيدق اللي بيترقّى', en: 'the pawn that promotes' },
        body: {
          ar: 'بيدق واحد حر بيوصل آخر البورد ويبقى وزير. ادفعه، وملكك يمشي قدامه يفتح له الطريق.',
          en: 'One free pawn reaching the far end becomes a queen. Push it, and walk your king in front to clear the road.',
        },
        tip: { ar: 'البيدق اللي بيقف قدامه ملك لوحده، بيقف.', en: 'A pawn facing a king alone goes nowhere.' },
      },
      {
        title: { ar: 'التعادل مش خسارة', en: 'a draw is not a loss' },
        body: {
          ar: 'لو انت خسران قطعة، التعادل نتيجة حلوة. لو انت كسبان، خلي بالك: البيدق الزيادة في الجناب مش بيكسب.',
          en: 'If you are a piece down, a draw is a good result. If you are ahead, be careful: an extra rook pawn does not win on its own.',
        },
        tip: { ar: 'الملك قدام البيدق = تعادل.', en: 'King in front of the pawn means a draw.' },
      },
    ],
  },
  {
    id: 'tactics',
    level: 3,
    title: { ar: 'التكتيك', en: 'tactics' },
    sub: { ar: 'الضربات اللي بتكسب قطع', en: 'the blows that win material' },
    lessons: [
      {
        title: { ar: 'الشوكة', en: 'the fork' },
        body: {
          ar: 'قطعة واحدة بتهدد حاجتين في نفس الوقت. الحصان أشطر واحد في ده: بيضرب الملك والوزير في نقلة واحدة.',
          en: 'One piece attacks two things at once. The knight is best at it: it can hit a king and a queen on the same move.',
        },
        tip: { ar: 'قبل كل نقلة، دوّر على شوكة.', en: 'Before every move, look for a fork.' },
      },
      {
        title: { ar: 'التثبيت', en: 'the pin' },
        body: {
          ar: 'قطعة قدام حاجة أغلى منها مش قادرة تتحرك: لو اتحركت هتاخد اللي وراها. الرخ والفيل والوزير بيعملوا التثبيت على الخطوط.',
          en: 'A piece in front of something more valuable cannot really move: if it does, you take what was behind it. Rooks, bishops and queens pin along lines.',
        },
        tip: { ar: 'ثبّتها، وبعدين كبّر الضغط عليها.', en: 'Pin it, then pile on it.' },
      },
      {
        title: { ar: 'الهجوم المكشوف', en: 'the discovered attack' },
        body: {
          ar: 'قطعة بتتحرك، والقطعة اللي وراها بتفتح على الملك أو الوزير. الحركة واحدة، والتهديد اتنين.',
          en: 'One piece steps aside and the piece behind it opens up on the king or the queen. One move, two threats.',
        },
        tip: { ar: 'اسأل دايماً: لو القطعة دي اتحركت، مين هيفتح؟', en: 'Always ask: if this piece moves, what opens up?' },
      },
    ],
  },
];

export const STAGE_COUNT = CURRICULUM.length;
export const LESSONS_PER_UNIT = 3;

export function unitOf(index) {
  const stage = CURRICULUM[index] || CURRICULUM[0];
  const lang = getLang();
  return {
    id: `u${index + 1}`,
    index,
    title: stage.title[lang] || stage.title.en,
    sub: stage.sub ? stage.sub[lang] || stage.sub.en : '',
    level: stage.level || 1,
  };
}

export function nodeId(unitIndex, lessonIndex) {
  return `u${unitIndex + 1}l${lessonIndex + 1}`;
}

/** The puzzles one lesson uses: the stage's level, unsolved first, never repeating inside a lesson. */
export function lessonPuzzles(unitIndex, lessonIndex, solved = new Set()) {
  const stage = CURRICULUM[unitIndex] || CURRICULUM[0];
  const level = stage.level || 1;
  const pool = PUZZLES.filter((p) => p.level === level);
  if (!pool.length) return [];
  const fresh = pool.filter((p) => !solved.has(p.id));
  const used = pool.filter((p) => solved.has(p.id));
  const ordered = fresh.length >= PUZZLES_PER_LESSON ? fresh.concat(used) : pool.slice();
  const start = (lessonIndex * PUZZLES_PER_LESSON) % ordered.length;
  const picks = [];
  for (let k = 0; k < PUZZLES_PER_LESSON; k++) picks.push(ordered[(start + k) % ordered.length]);
  return picks;
}

/** The steps of one lesson: problems, from the first tap. Nothing is explained
 *  before he moves; the idea arrives as the answer to a problem he just solved,
 *  and the one line worth keeping is on the last screen. */
export function lessonSteps(unitIndex, lessonIndex, solved = new Set()) {
  const stage = CURRICULUM[unitIndex] || CURRICULUM[0];
  const lesson = stage.lessons[lessonIndex % stage.lessons.length];
  const lang = getLang();
  const steps = [];
  for (const drill of lesson.drills || []) {
    steps.push({
      kind: 'reach',
      fen: drill.fen,
      ask: drill.ask ? drill.ask[lang] || drill.ask.en : '',
      why: drill.why ? drill.why[lang] || drill.why.en : '',
    });
  }
  const puzzles = lessonPuzzles(unitIndex, lessonIndex, solved);
  puzzles.forEach((p, i) => {
    steps.push({ kind: i % 2 === 1 ? 'choice' : 'board', puzzle: p });
  });
  return steps;
}

/** A lesson is open once the one before it is finished. */
export function isUnlocked(unitIndex, lessonIndex) {
  if (lessonIndex === 0) {
    if (unitIndex === 0) return true;
    return !!P.done[nodeId(unitIndex - 1, LESSONS_PER_UNIT - 1)];
  }
  return !!P.done[nodeId(unitIndex, lessonIndex - 1)];
}

function firstOpenNode() {
  for (let u = 0; u < STAGE_COUNT; u++) {
    for (let l = 0; l < LESSONS_PER_UNIT; l++) {
      if (!P.done[nodeId(u, l)]) return { unit: u, lesson: l };
    }
  }
  return { unit: STAGE_COUNT - 1, lesson: LESSONS_PER_UNIT - 1 };
}

/* -------------------------------------------------------------------- path */

const OFFSETS = [2, 1, 0, 1];
let pathHost = null;

function pathHTML() {
  const open = firstOpenNode();
  const units = CURRICULUM.map((stage, u) => {
    const unit = unitOf(u);
    const nodes = [];
    for (let l = 0; l < LESSONS_PER_UNIT; l++) {
      const id = nodeId(u, l);
      const done = !!P.done[id];
      const locked = !done && !isUnlocked(u, l);
      const current = !done && !locked && open.unit === u && open.lesson === l;
      const state = done ? 'done' : locked ? 'locked' : current ? 'current' : 'open';
      const mark = done ? icon('check') : locked ? icon('lock') : icon('star');
      const label = t('duo.lessonN', { n: l + 1 });
      nodes.push(`
        <div class="duo-node-wrap" data-off="${OFFSETS[l % OFFSETS.length]}">
          <button type="button" class="duo-node" data-node="${id}" data-state="${state}"
                  aria-label="${escapeHtml(`${unit.title} · ${label}`)}">
            <span class="duo-node-ic">${mark}</span>
          </button>
          ${current ? `<span class="duo-start"><span>${escapeHtml(t('duo.start'))}</span><i dir="ltr">+${XP_PER_LESSON} XP</i></span>` : ''}
          ${current ? `<span class="duo-node-label">${escapeHtml(label)}</span>` : ''}
        </div>`);
    }
    return `
      <section class="duo-unit" data-unit="${u}">
        <header class="duo-unit-head">
          <span class="duo-unit-tag">${escapeHtml(t('duo.unit', { n: u + 1 }))}</span>
          <b class="duo-unit-title">${escapeHtml(unit.title)}</b>
          <span class="duo-unit-sub">${escapeHtml(unit.sub || t(`duo.level${unit.level}`))}</span>
        </header>
        <div class="duo-nodes">${nodes.join('')}</div>
      </section>`;
  });

  const solved = P.solved.size;
  return `
    <div class="duo-hud">
      <span class="duo-chip duo-chip-flame">${icon('flame')}<b>${P.streak}</b></span>
      <span class="duo-chip duo-chip-xp">${icon('bolt')}<b>${P.xp}</b></span>
      <span class="duo-chip duo-chip-hearts">${icon('heart')}<b>∞</b></span>
    </div>
    <p class="duo-sub">${escapeHtml(t('duo.solvedOf', { n: solved, total: PUZZLES.length }))}</p>
    ${units.join('')}
    <p class="duo-foot">${escapeHtml(t('duo.foot'))}</p>
    <div class="duo-notice" hidden></div>`;
}

function notice(host, text) {
  const el = host.querySelector('.duo-notice');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.hidden = true; }, 2200);
}

function bindPath(host) {
  host.querySelectorAll('.duo-node').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.node;
      const state = btn.dataset.state;
      if (state === 'locked') {
        notice(host, t('duo.lockedHint'));
        btn.classList.remove('shake');
        void btn.offsetWidth;
        btn.classList.add('shake');
        return;
      }
      const m = /^u(\d)l(\d)$/.exec(id);
      if (!m) return;
      openLesson(Number(m[1]) - 1, Number(m[2]) - 1);
    });
  });
}

export function mountPath(host) {
  if (!host) return;
  pathHost = host;
  host.innerHTML = pathHTML();
  host.dir = getLang() === 'ar' ? 'rtl' : 'ltr';
  bindPath(host);
  if (!P.loaded) {
    loadProgress().then(() => {
      if (pathHost === host) mountPath(host);
    });
  }
}

export function refreshPath() {
  if (pathHost) mountPath(pathHost);
}

function scrollToCurrent() {
  if (!pathHost) return;
  const node = pathHost.querySelector('.duo-node[data-state="current"]');
  if (node) node.scrollIntoView({ block: 'center', behavior: 'auto' });
}

/* ------------------------------------------------------------------ lesson */

const L = {
  open: false,
  unit: 0,
  lesson: 0,
  steps: [],
  i: 0,
  sel: null,
  answer: null,
  checked: null,
  options: [],
  removed: -1,
  hint: false,
  right: 0,
  wrong: 0,
  earned: 0,
  startedAt: 0,
  finished: false,
};

function root() {
  return document.getElementById('lessonRoot');
}

function step() {
  return L.steps[L.i] || null;
}

function pct() {
  const total = L.steps.length || 1;
  const done = L.i + (L.checked ? 1 : 0);
  return Math.max(2, Math.round((done / total) * 100));
}

function choiceOptions(puzzle) {
  const right = sanOf(puzzle);
  const out = [{ san: right, right: true }];
  try {
    const game = new Chess(puzzle.fen);
    const all = game.moves({ verbose: true }).map((m) => m.san).filter((s) => s !== right);
    // a wrong move that looks plausible: the same piece first, then the rest
    const samePiece = all.filter((s) => s[0] === right[0]);
    const pool = (samePiece.length ? samePiece : all).slice();
    for (let k = 0; k < 2 && pool.length; k++) {
      const at = Math.floor(Math.random() * pool.length);
      out.push({ san: pool.splice(at, 1)[0], right: false });
    }
  } catch {
    /* a position chess.js cannot read still gets the right answer on its own */
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function boardHTML(fen, puzzle, showMove) {
  let grid = fenBoard(fen);
  if (showMove && L.answer && L.answer.from) {
    try {
      const g2 = new Chess(fen);
      g2.move({ from: L.answer.from, to: L.answer.to, promotion: 'q' });
      grid = fenBoard(g2.fen());
    } catch {
      /* a move chess.js refuses is simply not shown on the board */
    }
  }
  const game = new Chess(fen);
  const targets = L.sel ? game.moves({ square: L.sel, verbose: true }).map((m) => m.to) : [];
  let cells = '';
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const square = FILES[f] + (8 - r);
      const piece = grid[r][f];
      const cls = [
        'duo-sq',
        (r + f) % 2 ? 'dark' : 'light',
        L.sel === square ? 'sel' : '',
        targets.includes(square) ? 'target' : '',
        L.answer && (square === L.answer.from || square === L.answer.to) ? 'moved' : '',
        L.checked && puzzle && square === puzzle.to ? 'right' : '',
      ].filter(Boolean).join(' ');
      cells += `<button type="button" class="${cls}" data-square="${square}">${piece ? pieceImg(piece.type, piece.color) : ''}</button>`;
    }
  }
  const arrow = puzzle && (L.hint || L.checked) ? arrowSVG(puzzle.from, puzzle.to) : '';
  return `<div class="duo-board-wrap"><div class="duo-board" role="grid" aria-label="${escapeHtml(t('duo.board'))}">${cells}${arrow}</div>${coordsHTML()}</div>`;
}

/** Files along the bottom, ranks up the left, the way the room's board has them. */
function coordsHTML() {
  const files = 'abcdefgh';
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += `<span class="duo-cf" style="left:${(i + 0.5) * 12.5}%">${files[i]}</span>`;
    out += `<span class="duo-cr" style="top:${(i + 0.5) * 12.5}%">${8 - i}</span>`;
  }
  return `<div class="duo-coords" aria-hidden="true">${out}</div>`;
}

function arrowSVG(from, to) {
  const at = (sq) => [FILES.indexOf(sq[0]) + 0.5, 8 - Number(sq[1]) + 0.5];
  const [x1, y1] = at(from);
  const [x2, y2] = at(to);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const sx = x1 + ux * 0.24;
  const sy = y1 + uy * 0.24;
  const tipX = x2 - ux * 0.3;
  const tipY = y2 - uy * 0.3;
  const baseX = tipX - ux * 0.34;
  const baseY = tipY - uy * 0.34;
  const half = 0.17;
  const shaft = 0.045;
  const pts = [
    [sx + px * shaft, sy + py * shaft],
    [baseX + px * half, baseY + py * half],
    [tipX, tipY],
    [baseX - px * half, baseY - py * half],
    [sx - px * shaft, sy - py * shaft],
  ].map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');
  return `<svg class="duo-arrow" viewBox="0 0 8 8" aria-hidden="true">
    <polygon points="${pts}" fill="#ffd166" fill-opacity="0.92" stroke="#ffd166" stroke-width="0.06" stroke-linejoin="round" />
  </svg>`;
}

function choicesHTML(options) {
  return `<div class="duo-choices">${options
    .map((o, i) => `<button type="button" class="duo-choice${L.answer && L.answer.san === o.san ? ' sel' : ''}${L.removed === i ? ' gone' : ''}" data-choice="${i}" ${L.removed === i ? 'disabled' : ''} data-right="${o.right ? 1 : 0}">${escapeHtml(o.san)}</button>`)
    .join('')}</div>`;
}

function stepFen(s) {
  return s.puzzle ? s.puzzle.fen : s.fen || '';
}


const PIECE_KEY = { p: 'piece.p', n: 'piece.n', b: 'piece.b', r: 'piece.r', q: 'piece.q', k: 'piece.k' };

function pieceWord(type) {
  return t(PIECE_KEY[type] || 'piece.p');
}

function seedOf(text) {
  let h = 2166136261;
  for (const ch of String(text || '')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** One wording out of a family, chosen by the position so it is stable but not canned. */
function sayOnce(family, count, vars, seed) {
  const n = (seedOf(`${seed}:${family}`) % count) + 1;
  return t(`${family}.${n}`, vars);
}

function listPieces(items, limit = 3) {
  return items
    .slice(0, limit)
    .map((p) => `${pieceWord(p.type)} في ${p.square}`)
    .join(' و');
}

/** What is actually on the board in front of him, not a sentence from a drawer. */
function positionLine(s) {
  const fen = stepFen(s);
  const sum = boardSummary(Chess, fen);
  if (!sum) return t('duo.turnHint');
  const theirsText = listPieces(sum.theirs);
  const vars = {
    mine: listPieces(sum.mine) || '—',
    theirs: theirsText || '',
    king: sum.theirKing,
  };
  if (!theirsText && sum.theirKing) return t('duo.posSolo', { king: sum.theirKing });
  const loose = (sum.theirHanging || [])[0];
  const base = sayOnce('duo.pos', 3, vars, fen);
  if (loose) {
    return `${base} ${t('duo.posLoose', { piece: pieceWord(loose.type), square: loose.square })}`;
  }
  return base;
}

function hintLine(s) {
  const sum = boardSummary(Chess, stepFen(s));
  const loose = sum && (sum.theirHanging || [])[0];
  if (loose) return t('duo.hintLoose', { piece: pieceWord(loose.type), square: loose.square });
  return t('duo.reachHint');
}

function bubbleText(s) {
  if (s.kind === 'concept') return s.body || '';
  if (s.kind === 'reach') {
    return L.hint ? hintLine(s) : positionLine(s);
  }
  const p = s.puzzle;
  if (L.hint) return hintLine(s);
  return positionLine(s);
}

function bodyHTML(s) {
  if (s.kind === 'concept') {
    // the idea is in Eslam's bubble; the one line worth remembering sits under it
    return s.tip ? `<p class="duo-note">${highlight(s.tip)}</p>` : '';
  }
  if (s.kind === 'choice') return choicesHTML(L.options);
  return boardHTML(stepFen(s), s.puzzle, true);
}

function promptText(s) {
  if (s.kind === 'concept') return s.title || t('duo.promptConcept');
  if (s.kind === 'choice') return t('duo.promptChoose');
  if (s.kind === 'reach') return s.ask || t('duo.promptMove');
  return t('duo.promptPuzzle');
}

function tagText(s) {
  if (s.kind === 'concept') return t('duo.newConcept');
  return s.kind === 'reach' ? t('duo.drillTag') : t('duo.puzzleTag');
}

function canContinue() {
  const s = step();
  if (!s) return false;
  if (L.checked) return true;
  if (s.kind === 'concept') return true;
  return !!L.answer;
}

function lessonHTML() {
  if (L.finished) return doneHTML();
  const s = step();
  if (!s) return '';
  const right = L.checked === 'ok';
  const bad = L.checked === 'bad';
  const sheet = L.checked ? `
    <div class="duo-sheet" data-state="${right ? 'ok' : 'bad'}">
      <div class="duo-sheet-head">
        <span class="duo-sheet-ic">${right ? icon('check') : '✕'}</span>
        <div>
          <b class="duo-sheet-title">${escapeHtml(right ? t('duo.correct') : t('duo.wrongTitle'))}</b>
          <p class="duo-sheet-sub">${right || !s.puzzle ? '' : escapeHtml(t('duo.solution', { move: sanOf(s.puzzle) }))}</p>
        </div>
      </div>
      <p class="duo-sheet-why">${highlight(s.puzzle ? s.puzzle.text[getLang()] || s.puzzle.text.en : s.why || '')}</p>
      <button type="button" class="duo-main ${right ? 'ok' : 'bad'}" data-act="next">${escapeHtml(t('duo.continue'))}</button>
    </div>` : '';
  return `
    <div class="duo-lesson" dir="${getLang() === 'ar' ? 'rtl' : 'ltr'}">
      <header class="duo-top">
        <button type="button" class="duo-x" data-act="close" aria-label="${escapeHtml(t('duo.close'))}">✕</button>
        <div class="duo-bar"><span style="width:${pct()}%"></span></div>
        <span class="duo-energy">${icon('bolt')}${P.xp}</span>
        <span class="duo-hearts">${icon('heart')}∞</span>
      </header>
      <main class="duo-body">
        <span class="duo-tag"><i>◆</i>${escapeHtml(tagText(s))}</span>
        <h1 class="duo-prompt">${escapeHtml(promptText(s))}</h1>
        <div class="duo-say">
          <img class="duo-face" src="/teacher-avatar.png" alt="Eslam" />
          <p class="duo-bubble">${highlight(bubbleText(s))}</p>
        </div>
        ${bodyHTML(s)}
      </main>
      <footer class="duo-foot-bar">
        <button type="button" class="duo-bulb${L.hint ? ' used' : ''}" data-act="hint" aria-label="${escapeHtml(t('duo.hint'))}">${icon('bulb')}</button>
        <button type="button" class="duo-main" data-act="main" ${canContinue() ? '' : 'disabled'}>${escapeHtml(t('duo.continue'))}</button>
      </footer>
      ${sheet}
    </div>`;
}

function doneHTML() {
  const total = L.right + L.wrong;
  const accuracy = total ? Math.round((L.right / total) * 100) : 100;
  const stage = CURRICULUM[L.unit] || CURRICULUM[0];
  const lesson = stage.lessons[L.lesson % stage.lessons.length] || {};
  const lang = getLang();
  const tip = lesson.tip ? lesson.tip[lang] || lesson.tip.en : '';
  return `
    <div class="duo-lesson duo-complete" dir="${getLang() === 'ar' ? 'rtl' : 'ltr'}">
      <main class="duo-body">
        <div class="duo-done-badge">${icon('trophy')}</div>
        <h1 class="duo-done-title">${escapeHtml(t('duo.complete'))}</h1>
        <p class="duo-done-sub">${escapeHtml(t('duo.completeSub'))}</p>
        <div class="duo-stats">
          <div class="duo-stat xp"><span>${escapeHtml(t('duo.totalXp'))}</span><b dir="ltr">+${L.earned}</b></div>
          <div class="duo-stat acc"><span>${escapeHtml(t('duo.accuracy'))}</span><b>${accuracy}%</b></div>
        </div>
        ${tip ? `<p class="duo-done-tip">${escapeHtml(tip)}</p>` : ''}
        <p class="duo-streak-line">${icon('flame')} ${escapeHtml(t(P.streak === 1 ? 'duo.streakOne' : 'duo.streakLine', { n: P.streak }))}</p>
      </main>
      <footer class="duo-foot-bar">
        <button type="button" class="duo-main ok" data-act="finish">${escapeHtml(t('duo.continue'))}</button>
      </footer>
    </div>`;
}

function paint() {
  const host = root();
  if (!host) return;
  host.innerHTML = lessonHTML();
  host.hidden = false;
  document.body.classList.add('duo-locked');
  bindLesson();
}

function bindLesson() {
  const host = root();
  if (!host) return;
  host.querySelector('[data-act="close"]')?.addEventListener('click', closeLesson);
  host.querySelector('[data-act="hint"]')?.addEventListener('click', useHint);
  host.querySelector('[data-act="main"]')?.addEventListener('click', onMain);
  host.querySelector('[data-act="next"]')?.addEventListener('click', nextStep);
  host.querySelector('[data-act="finish"]')?.addEventListener('click', finishLesson);
  host.querySelectorAll('.duo-sq').forEach((cell) => {
    cell.addEventListener('click', () => tapSquare(cell.dataset.square));
  });
  host.querySelectorAll('.duo-choice').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (L.checked) return;
      const opt = L.options[Number(chip.dataset.choice)];
      if (!opt) return;
      L.answer = { san: opt.san, right: opt.right };
      paint();
    });
  });
}

/* ------------------------------------------------------------ interaction */

function tapSquare(square) {
  const s = step();
  if (!s || (s.kind !== 'board' && s.kind !== 'reach') || L.checked) return;
  let game;
  try {
    game = new Chess(stepFen(s));
  } catch {
    return;
  }
  if (!L.sel) {
    const piece = game.get(square);
    if (!piece || piece.color !== 'w') return;
    L.sel = square;
    L.answer = null;
    paint();
    return;
  }
  if (L.sel === square) {
    L.sel = null;
    L.answer = null;
    paint();
    return;
  }
  const move = game.moves({ square: L.sel, verbose: true }).find((m) => m.to === square);
  const legal = !!move;
  if (!legal) {
    const piece = game.get(square);
    L.sel = piece && piece.color === 'w' ? square : null;
    L.answer = null;
    paint();
    return;
  }
  L.answer = { from: L.sel, to: square };
  L.sel = null;
  // The drill sounds like the board it is: a click, a knock when something is
  // taken, the chime when the move is check.
  sfx.play(move.san && move.san.startsWith('O-O') ? 'castle' : move.captured ? 'capture' : move.san && move.san.includes('+') ? 'check' : 'move');
  paint();
}

function useHint() {
  const s = step();
  if (!s || L.checked) return;
  L.hint = true;
  if (s.kind === 'choice' && L.removed < 0) {
    const at = L.options.findIndex((o) => !o.right);
    if (at >= 0) L.removed = at;
  }
  paint();
}

function onMain() {
  const s = step();
  if (!s) return;
  if (L.checked) {
    nextStep();
    return;
  }
  if (s.kind === 'concept') {
    nextStep();
    return;
  }
  if (!L.answer) return;
  let ok;
  if (s.kind === 'choice') ok = !!L.answer.right;
  else if (s.kind === 'reach') {
    // any legal move of the piece is the right answer here: the drill is the
    // movement itself, not one winning move
    try {
      ok = new Chess(stepFen(s)).moves({ square: L.answer.from, verbose: true }).some((m) => m.to === L.answer.to);
    } catch {
      ok = false;
    }
  } else ok = L.answer.from === s.puzzle.from && L.answer.to === s.puzzle.to;
  L.checked = ok ? 'ok' : 'bad';
  if (ok) {
    L.right += 1;
    if (s.puzzle) savePuzzle(s.puzzle.id);
  } else {
    L.wrong += 1;
  }
  paint();
}

function enterStep() {
  L.sel = null;
  L.answer = null;
  L.checked = null;
  L.hint = false;
  L.removed = -1;
  const s = step();
  L.options = s && s.kind === 'choice' ? choiceOptions(s.puzzle) : [];
}

function nextStep() {
  if (L.i + 1 >= L.steps.length) {
    completeLesson();
    return;
  }
  L.i += 1;
  enterStep();
  paint();
}

async function completeLesson() {
  L.finished = true;
  const perfect = L.wrong === 0;
  L.earned = XP_PER_LESSON + (perfect ? XP_PERFECT : 0);
  paint();
  const earned = await saveLesson(nodeId(L.unit, L.lesson), perfect);
  L.earned = earned;
  if (L.finished) paint();
}

function finishLesson() {
  closeLesson();
}

export function openLesson(unit, lesson) {
  L.open = true;
  L.unit = unit;
  L.lesson = lesson;
  L.steps = lessonSteps(unit, lesson, P.solved);
  L.i = 0;
  L.right = 0;
  L.wrong = 0;
  L.earned = 0;
  L.finished = false;
  L.startedAt = Date.now();
  enterStep();
  paint();
}

export function closeLesson() {
  const host = root();
  if (host) {
    host.hidden = true;
    host.innerHTML = '';
  }
  document.body.classList.remove('duo-locked');
  L.open = false;
  refreshPath();
  scrollToCurrent();
}

export function isLessonOpen() {
  return L.open;
}

export function repaintLesson() {
  if (!L.open) return;
  if (L.steps.length) L.steps = lessonSteps(L.unit, L.lesson, P.solved);
  paint();
}

export function progressSnapshot() {
  return { xp: P.xp, streak: P.streak, done: { ...P.done }, solved: P.solved.size, signedIn: P.signedIn };
}

export function lessonState() {
  return {
    open: L.open,
    unit: L.unit,
    lesson: L.lesson,
    index: L.i,
    steps: L.steps.length,
    right: L.right,
    wrong: L.wrong,
    finished: L.finished,
    checked: L.checked,
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && L.open) closeLesson();
  });
}
