// End-of-game lines. Egyptian Arabic, because that is how the table talks.
// The small labels stay English; these are the personality.
// Nothing in here may mention help of any kind.

export const LINES = {
  // the owner wins, ordinary length game
  ownerWin: [
    'شطور يا وحش! كده بالظبط 👑',
    'جامد يا معلم، الخصم لسه بيستوعب اللي حصل.',
    'ده مش حظ، ده مستوى. برافو عليك.',
    'كسبت ومشيت، والخصم بيدور على أعذار.',
    'شطور والله، اللعبة كلها كانت في إيدك.',
    'مبروك يا بطل، الطاولة بقت بتاعتك.',
  ],

  // the owner wins quickly
  ownerWinFast: [
    'خلصتها في دقايق! ده مش شطرنج، ده سطو 😂',
    'الراجل لسه بيسخّن وانت خلصت الماتش.',
    'سرعة الضوء! شطور يا وحش.',
    'خصمك لسه بيقرأ القوانين وانت كسبت.',
    'الكم حركة دول كانوا زي الشيف، شطور.',
  ],

  // the owner wins a long one
  ownerWinLong: [
    'ماتش طويل وطلعت منه كسبان، ده صبر وأعصاب حديد.',
    'قعدنا كتير وانت لسه ماسك، شطور والله.',
    'لعبة طويلة ومحترمة، والآخر انت اللي ضحكت.',
    'صبر أيوب! تستاهل الكسب ده.',
  ],

  // the owner loses
  ownerLoss: [
    'خسرت؟ عادي، دي كانت تمرينة. الريماتش هو الحكم.',
    'الخصم كان محظوظ، وانت اللي علّمته يلعب 😅',
    'خسارة مش مشكلة، المشكلة لو مفيش كباية شاي بعدها.',
    'متزعلش، التاريخ بيسجّل الريماتش مش الخسارة.',
    'دي كانت قريبة، بس الحظ كان في الجانب التاني.',
    'خد نفسك، اضحك، واطلب ريفانش. الدنيا لسه فيها شطرنج.',
  ],

  // the owner draws
  ownerDraw: [
    'تعادل! يعني انتوا الاتنين شطورين، أو انتوا الاتنين خايفين 😂',
    'محدش كسب، والاتنين طالعين يقولوا «كنت هكسب».',
    'تعادل محترم، بس الريماتش هو اللي هيقول الكلام الأخير.',
    'نقطة لكل واحد، والفخر للي يطلب ريماتش.',
  ],

  // a friend wins
  friendWin: [
    'كسبت! شطور والله، اللعبة كانت في إيدك.',
    'جامد يا بطل، شكلك هتكسّر الدنيا هنا.',
    'مبروك! الخصم محتاج ياخد درس تاني 😄',
    'لعب نضيف وكسب مستحق، تحياتي.',
    'كده تمام، خلي الريماتش يبان بقى.',
  ],

  // a friend loses
  friendLoss: [
    'خسرت المرة دي، بس مفيش حد بيكسب كل مرة.',
    'الخصم لعب حلو، وانت هتاخد بالك المرة الجاية.',
    'خسارة وخلاص، الكباية على حساب الخصم 😅',
    'قريبة أوي! ريماتش وخلصنا الحكاية.',
    'معلش يا صاحبي، الشطرنج كده: يوم ليك ويوم عليك.',
  ],

  // a friend draws
  friendDraw: [
    'تعادل! يعني الاتنين شطورين، أو الاتنين بيخافوا 😂',
    'محدش خد حاجة، ريماتش ونشوف مين الأقوى.',
    'تعادل نضيف، بس القصة لسه مخلصتش.',
    'نقطة لكل واحد، والريماتش هو الحكم.',
  ],

  // somebody watching
  spectator: [
    'الماتش خلص. اللي جاي أحلى.',
    'مباراة محترمة، والريماتش مستني.',
    'خلاص كده، استعدوا للجولة الجاية.',
  ],
};

export function pickLine(kind) {
  const pool = LINES[kind] || LINES.spectator;
  return pool[Math.floor(Math.random() * pool.length)];
}

// A queen comes off the board. Cheer whoever took it, rib whoever lost it,
// and never be cruel about it: the loser is a friend at the same table.
export const QUEEN_LINES = [
  (taker, loser) => `${taker} خد الوزير بتاع ${loser}! ده مش شطرنج، ده سطو مسلح 😂`,
  (taker, loser) => `الوزير ساب ${loser} ومشي مع ${taker}. خيانة من الطراز الأول 🕺`,
  (taker, loser) => `${loser} كان بيدلّع وزيره… و${taker} دلوقتي بيلعب بيه 😭`,
  (taker, loser) => `وزير ${loser} راح! ${taker} بيقول «تسلم إيدك» والباقي بيضحك 😅`,
  (taker, loser) => `${taker} خد الوزير، و${loser} لسه بيدوّر عليه في البورد 🤡`,
  (taker, loser) => `يا خبر أبيض! وزير ${loser} خلص، و${taker} بيعمل فيها محترم 😎`,
  (taker, loser) => `${loser} دفع تمن الوزير؟ لأ، ${taker} خده ببلاش. يلا نكمل 🥲`,
  (taker, loser) => `الوزير في جيب ${taker}! ${loser} كان بيحسبها صح وطلعت غلط 🙃`,
  (taker, loser) => `${taker} بيقول لـ${loser}: «الوزير بتاعك كان تعبان، خد أجازة» 🏖️`,
  (taker, loser) => `الطاولة كلها بتضحك: ${loser} ضيّع الوزير، و${taker} بياخد الأوسمة 🎖️`,
];

export function pickQueenLine(taker, loser, seed = 0) {
  // Same seed, same line, so both players read the same joke.
  const line = QUEEN_LINES[Math.abs(Math.trunc(seed)) % QUEEN_LINES.length];
  return line(taker, loser);
}
