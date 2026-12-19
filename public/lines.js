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

  // Gogo wins
  gogoWin: [
    'كده يا جوجو! 💛 ماتش نظيف ومحسوم. مبروك يا بطلة.',
    'شطور أوي يا جوجو 👏 اللعبة كانت في إيدك من أول حركة لآخرها.',
    'مبروك يا جوجو 🎉 الخصم كان بيلعب، وانت اللي كنت بتلعبي شطرنج.',
    'ده مستوى يا جوجو 💪 مش حظ، ده تفكير سليم وتركيز.',
    'كسبانة يا جوجو 🌟 والله تستاهلي، إيدي على قلبي.',
  ],

  // Gogo loses: kind, funny, and never a joke at her expense
  gogoLoss: [
    'خسارة النهاردة يا جوجو، بس الروح الرياضية هي الكسبانة الحقيقية 💛 بلاش عياط بقى، في ماتش تاني مستنيكي.',
    'متزعليش يا جوجو 🌷 كلنا بنخسر، واللي بيكمل هو اللي بيكسب في الآخر.',
    'الخصم كان موفق المرة دي يا جوجو، ومفيش داعي لصياح 😄 إحنا عارفين إنك أحسن من كده.',
    'بلاش حزن يا جوجو 💛 دي تمرينة غالية، والريماتش هو الحكم.',
    'هزيمة صغيرة على الطريق يا جوجو، والضحكة أهم من النتيجة 😄 يلا نعيد.',
  ],

  // Gogo draws
  gogoDraw: [
    'تعادل يا جوجو 🤝 مفيش حد غلب حد، والاتنين محترمين.',
    'نقطة لكل واحدة يا جوجو، والضحكة للاتنين 💛 ماتش محترم بجد.',
    'تعادل يا جوجو! مفيش عياط ولا صياح، كله راضي 😄 الريماتش بقى.',
    'محدش كسب النهاردة يا جوجو، بس انتوا الاتنين كسبتوا احترام الطاولة 🤝',
  ],

  // somebody watching
  spectator: [
    'الماتش خلص. اللي جاي أحلى.',
    'مباراة محترمة، والريماتش مستني.',
    'خلاص كده، استعدوا للجولة الجاية.',
  ],
};


// The same table, in English: short, warm, and never cruel.
export const LINES_EN = {
  ownerWin: [
    'Clean finish. That was your table from move one.',
    'Well played, that was not luck.',
    'You kept the pressure on and it paid off.',
    'Good game. Your opponent is still looking for an excuse.',
    'Nice one. Same again?',
  ],
  ownerWinFast: [
    'Over in minutes. That was a heist, not a game.',
    'They were still warming up and you were done.',
    'Fast and brutal. Well played.',
    'They were reading the rules while you were winning.',
  ],
  ownerWinLong: [
    'Long game, cool head, right result.',
    'You sat there for all of it and never let go.',
    'A proper grind, and you came out on top.',
    'Patience wins games like that.',
  ],
  ownerLoss: [
    'They got you this time. Next game is yours.',
    'Good game. Look at where the position turned.',
    'Lost one, learned one. Rematch?',
    'Close enough to be annoying. Run it back.',
  ],
  ownerDraw: [
    'A draw. Nobody cracked it, or nobody dared.',
    'Nobody won, so a rematch decides it.',
    'Level game. The story is not finished.',
  ],
  friendWin: [
    'Good game, that was well played.',
    'Clean win. The table saw it.',
    'Nicely done, that finish was sharp.',
    'Solid game from start to finish.',
  ],
  friendLoss: [
    'Lost this one, but nobody wins them all.',
    'They played well. You will spot it next time.',
    'Tough one. Rematch and settle it.',
    'So close. Run it back.',
  ],
  friendDraw: [
    'A draw. Nobody cracked it, or nobody dared.',
    'Nobody won, so a rematch decides it.',
    'Level game. The story is not finished.',
  ],
  gogoWin: [
    'That is how it is done, Gogo! 💛 Clean and decided. Well played.',
    'So good, Gogo 👏 That game was in your hands from the first move.',
    'Nice one, Gogo 🎉 They were playing, you were playing chess.',
    'That is level, Gogo 💪 Not luck, just clear thinking.',
    'You won that, Gogo 🌟 You earned every bit of it.',
  ],
  gogoLoss: [
    'You lost this one, Gogo, but the good spirit is the real win 💛 No crying now, there is another game waiting.',
    'Do not be sad, Gogo 🌷 Everybody loses one. The one who keeps going gets there.',
    'They had the better day, Gogo, and there is no need for tears 😄 We know you are better than that.',
    'No gloom, Gogo 💛 That was a lesson worth having. The rematch decides it.',
    'A small loss on the way, Gogo, and the laugh matters more than the score 😄 Run it back.',
  ],
  gogoDraw: [
    'A draw, Gogo 🤝 Nobody beat anybody, and both of you behaved.',
    'A point each and a laugh for both, Gogo 💛 That was a decent game.',
    'A draw, Gogo! No tears and no shouting, everybody is happy 😄 Rematch?',
    'Nobody won today, Gogo, but you both won the table\'s respect 🤝',
  ],
  spectator: [
    'That is the game. The next one should be good.',
    'Respectable match. Rematch is waiting.',
    'Done. Get ready for the next round.',
  ],
};

export const QUEEN_LINES_EN = [
  (taker, loser) => `${taker} took ${loser}'s queen. That is not chess, that is armed robbery.`,
  (taker, loser) => `The queen left ${loser} and moved in with ${taker}. Brutal.`,
  (taker, loser) => `${loser} was spoiling that queen, and now ${taker} is playing with it.`,
  (taker, loser) => `Queen gone! ${taker} says thanks and ${loser} says nothing at all.`,
  (taker, loser) => `${taker} has the queen and ${loser} is still looking for it.`,
  (taker, loser) => `No way. ${loser}'s queen is off the board and ${taker} is being very polite about it.`,
  (taker, loser) => `${loser} paid full price for that queen. ${taker} got it free.`,
  (taker, loser) => `The queen is in ${taker}'s pocket and ${loser} is recalculating.`,
  (taker, loser) => `${taker} to ${loser}: your queen looked tired, I gave it a holiday.`,
  (taker, loser) => `The whole table is laughing: ${loser} lost the queen, ${taker} takes the medals.`,
];

export function pickLine(kind, lang = 'ar', seed = null) {
  const book = String(lang).startsWith('en') ? LINES_EN : LINES;
  const pool = book[kind] || book.spectator;
  // A seed means both players read the same line: the server picks the seed,
  // not the browser.
  if (typeof seed === 'number' && Number.isFinite(seed)) return pool[Math.abs(Math.trunc(seed)) % pool.length];
  return pool[Math.floor(Math.random() * pool.length)];
}

// The welcome she gets when she walks in: warm, short, and hers.
export const GOGO_HELLO = [
  'أهلاً يا جوجو 💛 النادي كله كان مستني يجي دورك.',
  'جوجو! 💛 نوّرتي البورد، اقعدي وخلينا نشوف ألعابك.',
  'أهلاً وسهلاً يا جوجو 👑 المكان أحلى بيكي.',
  'جوجو بتيجي؟ يبقى الماتش النهاردة ليه طعم تاني 💛',
  'نوّرتي يا جوجو 🌸 يلا بينا نشوف أول حركة.',
];

export const GOGO_HELLO_EN = [
  'Welcome, Gogo 💛 The table was waiting for you.',
  'Gogo! 💛 The board is brighter now. Sit down and show us a game.',
  'Welcome in, Gogo 👑 This place is better with you here.',
  'Gogo is here? Then today is a good day for chess 💛',
  'Good to see you, Gogo 🌸 Let us start with a move.',
];

export function pickGogoHello(lang = 'ar', seed = 0) {
  const book = String(lang).startsWith('en') ? GOGO_HELLO_EN : GOGO_HELLO;
  return book[Math.abs(Math.trunc(seed)) % book.length];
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

export function pickQueenLine(taker, loser, seed = 0, lang = 'ar') {
  // Same seed, same line, so both players read the same joke.
  const book = String(lang).startsWith('en') ? QUEEN_LINES_EN : QUEEN_LINES;
  const line = book[Math.abs(Math.trunc(seed)) % book.length];
  return line(taker, loser);
}
