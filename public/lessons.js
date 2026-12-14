// The curriculum: chess from nothing to playing well, in Egyptian Arabic and
// English. Short lessons, one idea each, written the way you would say it at
// the table.

export const AREAS = [
  { id: 'opening', title: { en: 'The opening', ar: 'الافتتاح' } },
  { id: 'tactics', title: { en: 'Tactics', ar: 'التكتيك' } },
  { id: 'endgame', title: { en: 'The endgame', ar: 'النهايات' } },
];

export const LESSONS = [
  {
    area: 'opening',
    title: { en: 'Start in the middle', ar: 'ابدأ من الوسط' },
    body: {
      en: 'Open with a centre pawn, e4 or d4. It frees your bishop and your queen and gives your pieces room to work.',
      ar: 'ابدأ ببيدق في الوسط، e4 أو d4. الحركة دي بتفتح الطريق للفيل والوزير وبتدّي قطعك مساحة تلعب فيها.',
    },
    tip: { en: 'Two centre pawns beat ten side moves.', ar: 'بيدقين في الوسط أحسن من عشر حركات على الجنب.' },
  },
  {
    area: 'opening',
    title: { en: 'Bring the pieces out', ar: 'طلّع قطعك' },
    body: {
      en: 'A knight on the back rank does nothing. Get the knights and bishops out before you look for an attack, and do not move the same piece twice without a reason.',
      ar: 'الحصان اللي قاعد في بيته مش بيعمل حاجة. طلّع الحصنة والفيلة قبل ما تفكر تهجم، ومتحركش نفس القطعة مرتين من غير سبب.',
    },
    tip: { en: 'A piece that never moved never helped.', ar: 'القطعة اللي متحركتش عمرها ما ساعدت.' },
  },
  {
    area: 'opening',
    title: { en: 'Castle early', ar: 'حصّن بدري' },
    body: {
      en: 'Castling puts the king behind pawns and brings a rook towards the middle. Do it in the first ten moves, before the board opens up.',
      ar: 'التحصين بيحط الملك ورا البيادق وبيقرّب الرخ من الوسط. اعمله في أول عشر حركات، قبل ما البورد يتفتح.',
    },
    tip: { en: 'An uncastled king is a target.', ar: 'الملك اللي لسه ما اتحصّنش هدف سهل.' },
  },
  {
    area: 'tactics',
    title: { en: 'The fork', ar: 'الشوكة' },
    body: {
      en: 'One piece attacks two things at once. The knight is the best at it: it can hit a king and a queen on the same move, and the king has to be dealt with first.',
      ar: 'قطعة واحدة بتهدد حاجتين في نفس الوقت. الحصان أشطر واحد في ده: بيضرب الملك والوزير في نقلة واحدة، والملك لازم يتصرف الأول.',
    },
    tip: { en: 'Before every move, look for a fork.', ar: 'قبل كل نقلة، دوّر على شوكة.' },
  },
  {
    area: 'tactics',
    title: { en: 'The pin', ar: 'التثبيت' },
    body: {
      en: 'A piece in front of something more valuable cannot really move: if it does, you take what was behind it. Rooks, bishops and queens pin along lines.',
      ar: 'القطعة اللي قدام حاجة أغلى منها مش قادرة تتحرك: لو اتحركت هتاخد اللي وراها. الرخ والفيل والوزير بيعملوا التثبيت على الخطوط.',
    },
    tip: { en: 'Pin it, then pile on it.', ar: 'ثبّتها، وبعدين كبّر الضغط عليها.' },
  },
  {
    area: 'tactics',
    title: { en: 'The discovered attack', ar: 'الهجوم المكشوف' },
    body: {
      en: 'Move a piece out of the way and the piece behind it suddenly attacks. If the piece that moves also does damage, you get two attacks for one move.',
      ar: 'حرّك قطعة من الطريق، والقطعة اللي وراها تهجم فجأة. ولو القطعة اللي اتحركت عملت ضرر كمان، يبقى عندك هجومين بنقلة واحدة.',
    },
    tip: { en: 'Ask what is behind the piece you are moving.', ar: 'اسأل نفسك: إيه اللي ورا القطعة اللي هتحركها؟' },
  },
  {
    area: 'endgame',
    title: { en: 'The king comes out', ar: 'الملك يطلع يلعب' },
    body: {
      en: 'With few pieces left, the king is a strong piece. Walk it towards the middle and use it to push pawns and chase the other king.',
      ar: 'لما القطع تقل، الملك بيبقى قطعة قوية. طلّعه ناحية الوسط، استخدمه يزق البيادق ويطارد ملك الخصم.',
    },
    tip: { en: 'In the endgame the king is a fighter.', ar: 'في النهاية الملك بيبقى مقاتل مش متفرج.' },
  },
  {
    area: 'endgame',
    title: { en: 'Pawns need a friend', ar: 'البيدق لوحده بيضيع' },
    body: {
      en: 'A pawn that runs ahead alone gets caught. Bring the king up behind it, and push the pawn only when the king can follow.',
      ar: 'البيدق اللي بيجري لوحده بيتصاد. طلّع الملك وراه، وزق البيدق لما الملك يقدر يلحق.',
    },
    tip: { en: 'King first, pawn second.', ar: 'الملك الأول، وبعدين البيدق.' },
  },
  {
    area: 'endgame',
    title: { en: 'Queen and rook finish it', ar: 'الوزير والرخ بيخلصوا' },
    body: {
      en: 'To mate with a queen and a rook, squeeze the king to the edge: cut the board with the rook, then bring the queen close. The last step is the queen one square from the king, protected.',
      ar: 'عشان تعمل مات بالوزير والرخ، زنق الملك على الحرف: اقفل البورد بالرخ، وقرّب الوزير. آخر خطوة الوزير يبقى على بعد مربع من الملك ومحمي.',
    },
    tip: { en: 'Cut, squeeze, then mate.', ar: 'اقفل، زنق، وبعدين مات.' },
  },
];

export function lessonsFor(area) {
  return LESSONS.filter((l) => l.area === area);
}

export function lessonText(lesson, lang) {
  const pick = (field) => (field[lang] || field.en || '');
  return { title: pick(lesson.title), body: pick(lesson.body), tip: pick(lesson.tip) };
}
