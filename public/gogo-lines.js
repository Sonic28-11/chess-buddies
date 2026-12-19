// What Eslam says to Gogo.
//
// Not a list of finished sentences: a bank of hand-written parts that are put
// together per game. Four slots - a way in, what happened on the board, a push,
// and a way out - plus one emoji. Every part is a whole sentence on its own, so
// any four of them read as four sentences in a row, and the count of possible
// lines runs into the hundreds of thousands per case.
//
// The seed comes from the server with the message, so both players read the
// same line, and the next game reads a different one.
//
// Everything here speaks to her as a friend he has known for years: feminine,
// warm, a little teasing, never laughing at her.

export const GOGO_TONES = ['win', 'winResign', 'loss', 'resign', 'draw', 'good'];

const AR = {
  // ways in: every one of them names her, so a line is never anonymous
  open: [
    'يا جوجو، أنا قعدت أتفرج على الماتش من أول نقلة.',
    'جوجو يا جوجو، خدي عندك كلمتين مني.',
    'يا جوجو، أنا عارف إنك بتحسبي كل نقلة، فاسمعيني.',
    'بصي يا جوجو، أنا مش هكدب عليكي.',
    'يا جوجو، الماتش خلص وأنا لسه قاعد أفكر فيه.',
    'اسمعيني يا جوجو، أنا شيخ الكلام في البورد ده.',
    'يا جوجو، إحنا صحاب من زمان وأنا مش هجاملك.',
    'جوجو، تعالي هنا كلمتين بس.',
    'يا جوجو، أنا شفت كل نقلة وأنا حاطط صباعي على الطاولة.',
    'يا جوجو، أنا عارف إني بزعق كتير، بس اسمعيني للآخر.',
    'يا جوجو، الكلام مش طويل، بس اقريه كله.',
    'يا جوجو، أنا مبحبش أتدخل، بس المرة دي هتدخل.',
    'يا جوجو، البورد شاف حاجات كتير النهاردة.',
    'يا جوجو، خدي نفس عميق الأول وبعدين اقريني.',
    'يا جوجو، أنا مش هقولك كلام كبير، أنا هقولك الحقيقة.',
    'يا جوجو، أنا واقف مكاني ومستني أسمع منك.',
  ],

  note: {
    win: [
      'الماتش ده إنت مسكتيه من أول نقلة لآخرها، ومحدش قدر يلمسك.',
      'كنتي لاعبة بثقة، وكل نقلة كانت محسوبة.',
      'الخصم حاول يلعب، وانتي كنتي بتلعبي شطرنج بجد.',
      'الفوز ده مش حظ، ده تفكير ونَفَس طويل.',
      'أنا شفت الماتش كله، ومفيش نقلة ضايعة فيه.',
      'دخلتي الماتش بنية صافية، وطلعتي كسبانة.',
      'ده ماتش يتحط في الدفتر يا جوجو.',
      'الخصم كان بيلعب، بس إنت اللي كنتي فاهمة البورد.',
      'مبروك يا بطلة، الفوز ده تستاهليه بجدارة.',
      'أنا كنت متأكد إنك هتكسبي، ومش هكدب عليكي.',
      'لعبة نظيفة من أولها لآخرها، ومفيش كلام بعد كده.',
      'كل نقلة كانت في مكانها، وده اللي بيفرق.',
      'الخصم وقع في الفخ من غير ما يحس، وإنت اللي نصبته.',
      'شطورة أوي، أنا فخور بيكي بجد.',
      'الماتش كان محسوم من بدري، وإنت اللي حسمتيه.',
      'الفوز ده مش صدفة، ده شغل على البورد.',
      'كنتي هادية ومركزة، وده أخطر حاجة في الشطرنج.',
      'أنا قاعد أتفرج وقلبي ثابت، لأني عارف مستواكي.',
    ],
    winResign: [
      'الخصم ساب الماتش ومشى، وده معناه إنه حس إن البورد في إيدك.',
      'محدش بيستسلم غير لما يحس إنه مش قادر يعمل حاجة.',
      'الخصم شاف اللي إنت شايفاه، فقرر يقفل البورد.',
      'إنت كسبتي قبل ما توصلي لنقلة المات، وده فوز برضه.',
      'انسحاب الخصم شهادة إنه كان تعبان في الماتش.',
      'مش كل فوز بيجي بمات، ساعات بيجي بالضغط.',
      'الخصم حس إنه بيلعب ضد حاجة أكبر منه.',
      'إنت رعبتيه من غير ما تقولي كلمة، وده فن.',
      'البورد كان في صفك، وهو فهم كده قبل ما الوقت يخلص.',
      'مش هقول إن الفوز ده أقل من غيره، لأنه فوز كامل.',
      'إنت خليتي الخصم يفكر في الانسحاب من نص الماتش، وده إنجاز.',
      'فوز نظيف، ومحدش يقدر يقول حاجة عنه.',
      'الخصم قرر يريح نفسه، وإنت اللي خليتيه يقرر.',
      'ده فوز بالضغط، مش بالمات، والاتنين بيتحسبوا فوز.',
    ],
    loss: [
      'النهاردة الخصم كان موفق، والماتش مشي معاه.',
      'الخسارة دي مش مقياس لمستواكي.',
      'الخصم لعب شطرنج حلو، وده بيحصل.',
      'كان فيه نقطة في الماتش لو خدتيها، كان الكلام اتغير.',
      'إنت لعبتي حلو في نص الماتش، وبعدها الدنيا لفت.',
      'الخسارة بتيجي في يوم، وده اليوم.',
      'الخصم استغل غلطة صغيرة، وده اللي بيعمله الشطرنج.',
      'الماتش كان صعب، ومحدش يقدر ينكر إنك حاربتي.',
      'إنت مش أول واحدة تخسر، ولا آخر واحدة.',
      'النتيجة مش هي الحكاية كلها، الحكاية إنك قعدتي على البورد وحاولتي.',
      'الخصم كان أهدى شوية، وده اللي فرق.',
      'أنا شفت الماتش، وإنت ماستسلمتيش بسهولة.',
      'خسارة واحدة مش هتغير اللي أنا عارفه عنك.',
      'الغلطة بتحصل، واللي بيصححها هو اللي بيكمل.',
      'ده ماتش صعب، وأنا مش هقولك غير الحقيقة: كان صعب.',
      'النهاردة مكنش يومك، وده مش نهاية الحكاية.',
      'إنت بتلعبي أحسن من النتيجة دي، وأنا عارف كده.',
      'الخصم كسب الماتش، بس مش هيكسب حاجة تانية.',
    ],
    resign: [
      'إنت سبتي الماتش بإيدك، وده حقك طبعاً.',
      'الانسحاب مش عيب، العيب إنك تسيبي البورد ومتكمليش.',
      'أنا شفت البورد، كان فيه ضغط، وإنت حسيتي إنه كفاية.',
      'الخصم كان ضاغط، وإنت قررتي تقفلي، وده قرار محترم.',
      'محدش بيحب يقعد في ماتش خسران، وأنا فاهم.',
      'إنت وقفتي في نص الطريق، وده اللي بيمنعك تشوفي النهاية.',
      'الاستسلام بدري بيخليكي متتعلميش آخر درس.',
      'أنا مش زعلان منك، بس عايز أفهم إيه اللي خلاك تسيبي.',
      'البورد كان لسه فيه أمل، وإنت مش شيفاه.',
      'إنت خدتي القرار بسرعة، والسرعة دي ساعات بتكلف.',
      'الماتش مش بيخلص لما تسيبي، بيخلص لما تقرري.',
      'أنا عارف إنك مش ناقصة قدرة، إنت ناقصة صبر بس.',
      'أنا شفت النقلة اللي قبله، وكان لسه فيه لعب كتير.',
      'إنت قفلتي الباب بنفسك، وأنا كنت مستني أشوفك هتعملي إيه.',
    ],
    draw: [
      'تعادل يا جوجو، ومحدش غلب حد.',
      'الماتش كان متكافئ، والاتنين لعبوا كويس.',
      'مفيش فايز ولا خسران، والاتنين خرجوا بكرامة.',
      'البورد فضل متوازن، ومحدش قدر يكسر التاني.',
      'الاتنين كانوا حريصين، وده اللي خلاه تعادل.',
      'نقطة لكل واحدة، وده مش وحش.',
      'التعادل ده مش فشل، ده ماتش محترم.',
      'كنتي قريبة من الفوز في أكتر من نقلة.',
      'الخصم كان حريص، وإنت كنتي حريصة أكتر.',
      'الماتش مشي بالعدل، والنتيجة عادلة.',
      'أنا شفت الماتش، وإنت مكنتيش أقل من الخصم.',
      'محدش كسب، بس الاتنين كسبوا احترام الطاولة.',
      'الاتنين سابوا البورد زي ما هو، وده شرف.',
      'الماتش كان مفتوح لحد آخر نقلة، ومحدش غلب.',
    ],
    good: [
      'إنت لعبتي ماتش حلو بجد، والنتيجة مش عادلة معاكي.',
      'أنا شفت ناس بتلعب من عشرين سنة ومش بتلعب بالشكل ده.',
      'كنتي ماسكة البورد في إيدك في أكتر من نقطة.',
      'اللي عملتيه النهاردة ده مستوى أعلى من اللي كنت متوقعه.',
      'شطورة، والكلمة دي مش مجاملة.',
      'إنت خدتي قطع من الخصم وضايقتي عليه، وده مش سهل.',
      'الماتش ده يتحط في ملفك، إنت لعبتي زي محترفة.',
      'أنا مش شايف خسارة في ماتش زي ده، أنا شايف تقدم.',
      'كنتي هادية، كنتي بتفكري، وده أهم من النتيجة.',
      'الخصم كسب النقلة الأخيرة، بس إنت كسبتي الماتش في نظري.',
      'أنا عارف إنك زعلانة، بس أنا شايف حاجة تانية خالص.',
      'إنت قربتي أوي من الفوز، وأنا شفت ده بعيني.',
      'لعبتي بدم بارد والماتش كان في إيدك لحد الآخر.',
      'ده مش ماتش واحد خسرتيه، ده ماتش إنت كنتي فيه الأحسن.',
      'أنا قعدت أتفرج عليكي بنفسي، وإنت كنتي بتلعبي كويس.',
    ],
  },

  push: {
    win: [
      'خليكي فاكرة إحساس الماتش ده، لأنه هو اللي هيرجعلك الثقة.',
      'كملي بنفس التركيز، مفيش داعي تتسرعي في اللي جاي.',
      'اللي كسبتي بيه النهاردة هو الصبر، فحافظي عليه.',
      'أنا عايز منك ماتش تاني بنفس الهدوء ده.',
      'متتكبريش على الخصم، بس متتواضعيش على نفسك كمان.',
      'روحك الرياضية هي اللي بتخلي الفوز حلو.',
      'لو غلطتي في اللي جاي، متزعليش، إنت أساساً بتلعبي صح.',
      'أنا مش بجاملك، أنا بتكلم على اللي شفته.',
      'احتفلي النهاردة، وبكرة نرجع للبورد بجدية.',
      'اللي بيكسب مرة، بيعرف يكسب تاني لو حافظ على نفس النظام.',
      'خدي الفوز ده وارتاحي، إنت تعبتي فيه.',
      'أنا فخور بيكي، وده مش مجاملة.',
    ],
    winResign: [
      'المرة الجاية حاولي توصلي للمات، عشان تحسي بالطعم كامل.',
      'خليكي ضاغطة كده على البورد، ده أسلوبك.',
      'متستعجليش، الضغط هو اللي بيكسب الماتشات دي.',
      'أنا بحب اللاعيبة اللي بتخلي الخصم يفكر كتير.',
      'كملي بنفس الهدوء، النتيجة بتيجي لوحدها.',
      'إنت كسبتي بذكاء، مش بحظ.',
      'لو الخصم رجع تاني، متغيريش أسلوبك.',
      'الفوز بالانسحاب فوز كامل، مفيش عليه كلام.',
      'خدي الفوز وافرحي بيه، إنت تعبتي فيه.',
      'أنا فخور إنك بتلعبي بالطريقة دي.',
    ],
    loss: [
      'بلاش عياط بقى، في ماتش تاني مستنيكي.',
      'خدي نفس، وارجعي للبورد، إنت أقوى من كده.',
      'كل خسارة درس، والدرس ده هيخليكي أحسن.',
      'مفيش داعي تزعلي، أنا عارف إنك بتحبي اللعبة.',
      'الروح الرياضية هي الكسبانة الحقيقية، وإنت عندك روح حلوة.',
      'يلا بينا نحلل الغلطة ونكمل، مش نقعد نندم.',
      'أنا مش هسيبك تزعلي لوحدك، أنا معاكي.',
      'خسارة النهاردة بتحمي فوز بكرة، صدقيني.',
      'لو عايزة نعيد الماتش حالاً، أنا جاهز.',
      'متخليش الخسارة تكسرك، إنت لسه في أول الطريق.',
      'الضحكة أهم من النتيجة، فاضحكي وقومي.',
      'أنا شفت محاولتك، وده اللي مهم بالنسبالي.',
    ],
    resign: [
      'المرة الجاية خليكي لحد آخر نقلة، حتى لو خسرانة.',
      'قبل ما تسيبي، اسألي نفسك: هو البورد خلص فعلاً؟',
      'اللي بيكمل وهو خسران هو اللي بيتعلم أسرع.',
      'أنا عايز أشوفك بتحاربي لحد الآخر، ده كل اللي بطلبه.',
      'متقلقيش، إحنا صحاب، وأنا مش هحاسبك على انسحاب.',
      'يلا نعيد، وأنا واثق إنك هتكمل المرة دي.',
      'خدي استراحة، وبعدها ارجعي بدم بارد.',
      'الانسحاب مش نهاية، بس متبقاش عادة.',
      'أنا معاكي، حتى لو سيبتي البورد.',
      'كملي المرة الجاية، ولو خسرتي، هتبقى خسارة محترمة.',
    ],
    draw: [
      'المرة الجاية هتكون أقرب للفوز، كملي.',
      'التعادل ده بيقول إنك في نفس المستوى، وده مش وحش.',
      'خليكي أجرأ شوية في الماتش الجاي.',
      'مفيش داعي تزعلي من تعادل، ده ماتش كامل.',
      'أنا مبسوط إنك لعبتي لحد الآخر.',
      'الريماتش هو الحكم، يلا.',
      'خدي النقطة، وأنا مستني اللي بعده.',
      'إنت لسه بتتعلمي، والتعادل ده خطوة.',
      'لو حبيتي نحلل الماتش، أنا موجود.',
      'أنا فخور إنك متوترتيش في ماتش زي ده.',
    ],
    good: [
      'كملي كده، والنتايج هتيجي لوحدها.',
      'شطورة، وأنا مش بقولها لكل حد.',
      'إنت على الطريق الصح، متغيريش حاجة.',
      'اللي بيلعب كده بيكسب بعد شوية، صدقيني.',
      'أنا فخور بيكي، حتى لو النتيجة مش معاكي.',
      'خدي الدرس، وسيبي النتيجة.',
      'الماتش الجاي هيكون ليكي، أنا واثق.',
      'روحك الرياضية دي هي اللي هتوصلك.',
      'بلاش عياط، إنت عملتي اللي عليكي وزيادة.',
      'أنا عايز منك نفس المستوى ده كل مرة.',
      'الخسارة دي مش هتتحسب عليكي في دفتري.',
      'كملي، أنا معاكي خطوة بخطوة.',
    ],
  },

  end: [
    'يلا، أنا مستني الريماتش.',
    'قوليلي إمتى تحبي نعيد، وأنا جاهز.',
    'أنا هنا لو عايزة نتكلم في أي نقلة.',
    'يلا نلعب تاني، أنا بحب أشوفك على البورد.',
    'خدي راحتك، وأنا موجود.',
    'يلا بينا، أنا مش هسيبك في حالك.',
    'أنا مش هزهق منك، جربيني.',
    'كلميني بعد الماتش اللي بعده.',
    'أنا فاتح البورد ومستنيكي.',
    'ولو حبيتي نتكلم في اللعبة، أنا موجود.',
    'أنا واخد مكاني، يلا.',
    'عايز أشوفك على البورد تاني قريب.',
    'أنا مش هقفل البورد غير لما تلعبي تاني.',
    'يلا، أنا مش بعرف أقعد من غير ماتش.',
    'الطاولة مستنياكي، وأنا كمان.',
    'أنا هفضل هنا لحد ما ترجعي.',
  ],

  // the emoji follows the case: a loss never ends on a party popper
  emoji: {
    win: ['👑', '🎉', '👏', '💪', '💛', '🌟', '✨', '🥳'],
    winResign: ['👑', '👏', '💪', '😎', '💛', '✨', '🌟'],
    loss: ['🌷', '💛', '🫶', '😄', '🌸', '🤝'],
    resign: ['😄', '💛', '🌷', '🫶', '🤝'],
    draw: ['🤝', '💛', '😄', '✨', '🌸'],
    good: ['👏', '💪', '💛', '🌟', '🫶', '🌸', '✨'],
  },
};

const EN = {
  open: [
    'Gogo, I watched that whole game from the first move.',
    'Gogo, listen, two words from me.',
    'Look, Gogo, I am not going to lie to you.',
    'Gogo, the game is over and I am still sitting here thinking about it.',
    'Gogo, we have known each other for years, so I will not sugar-coat it.',
    'Gogo, come here a second.',
    'Gogo, I counted every move with my finger on the table.',
    'Gogo, take a breath first, then read this.',
    'Gogo, I am not going to say anything grand, just the truth.',
    'Gogo, the board saw a lot today.',
  ],
  note: {
    win: [
      'You held that game from the first move to the last and nobody could touch you.',
      'You played with confidence and every move was counted.',
      'They tried to play, and you were the one playing chess.',
      'That win was not luck, it was clear thinking and a long breath.',
      'I saw the whole game and there was not one wasted move.',
      'Congratulations, champion. You earned every bit of that.',
      'I was sure you would win, and I am not being kind.',
      'Clean from start to finish, nothing to add.',
      'They walked into the trap and you were the one who set it.',
      'So good. I am proud of you, honestly.',
      'You were calm and focused, and that is the most dangerous thing at a board.',
      'The game was decided early and you were the one who decided it.',
    ],
    winResign: [
      'They left the game, which means they felt the board was yours.',
      'Nobody resigns unless they feel there is nothing left to do.',
      'They saw what you saw and closed the board.',
      'You won before the mate, and that still counts as a win.',
      'Their resignation is proof they were struggling.',
      'Not every win comes with a mate. Some come with pressure.',
      'They felt they were playing something bigger than them.',
      'You scared them without saying a word, and that is a skill.',
      'The board was on your side and they knew it before the clock ran out.',
      'A clean win, and nobody can argue with it.',
    ],
    loss: [
      'They had the better day, and the game went with them.',
      'That loss is not a measure of your level.',
      'They played good chess, and that happens.',
      'There was one moment in that game that would have changed everything.',
      'You played well in the middle and then the game turned.',
      'A loss comes on some day, and this was that day.',
      'They caught one small mistake, which is what chess does.',
      'That was a hard game, and nobody can say you did not fight.',
      'You are not the first to lose, and you will not be the last.',
      'The result is not the whole story. You sat down and you tried.',
      'They were a little calmer, and that made the difference.',
      'I saw the game. You did not give up easily.',
      'One loss does not change what I know about you.',
      'Mistakes happen. The one who fixes them is the one who keeps going.',
      'That was a hard game, and I will not pretend it was not.',
      'Today was not your day, and that is not the end of the story.',
      'You play better than that result, and I know it.',
      'They won the game. They did not win anything else.',
    ],
    resign: [
      'You ended it yourself, and that is your right.',
      'Resigning is not a shame. Leaving the board and never coming back is.',
      'I saw the position. There was pressure and you had had enough.',
      'They were pressing and you decided to stop, which is a fair call.',
      'Nobody likes sitting in a losing game, and I understand.',
      'You stopped halfway, and that is what keeps you from seeing the end.',
      'Giving up early costs you the last lesson.',
      'I am not upset with you, I just want to know what made you stop.',
      'There was still hope on that board and you could not see it.',
      'You decided quickly, and quick decisions cost sometimes.',
      'A game does not end when you leave. It ends when you decide.',
      'You are not short of ability. You were short of patience.',
    ],
    draw: [
      'A draw, Gogo. Nobody beat anybody.',
      'The game was even and you both played well.',
      'No winner, no loser, and both of you walked away with your heads up.',
      'The board stayed balanced and neither of you could break the other.',
      'You were both careful, and that is what made it a draw.',
      'A point each, and that is not bad.',
      'A draw is not a failure. That was a decent game.',
      'You were close to winning more than once.',
      'They were careful and you were even more careful.',
      'The game was fair and so was the result.',
      'I watched it. You were not the lesser player.',
      'Nobody won, but you both won the table\'s respect.',
    ],
    good: [
      'You played a genuinely good game, and the result is not fair to you.',
      'I have seen people play for twenty years who do not play like that.',
      'You had the board in your hands more than once.',
      'What you did today is a level above what I expected.',
      'So good, and that is not flattery.',
      'You took pieces off them and made them uncomfortable, which is not easy.',
      'That game belongs in your file. You played like a professional.',
      'I do not see a loss in a game like that. I see progress.',
      'You were calm, you were thinking, and that matters more than the score.',
      'They won the last move, but you won the game in my book.',
      'I know you are upset, but I am looking at something else entirely.',
      'You came so close to winning, and I saw it with my own eyes.',
      'You played with a cold head and that game was yours until the end.',
      'That was not a game you lost. That was a game you were the best in.',
    ],
  },
  push: {
    win: [
      'Remember how this felt, because that is what brings your confidence back.',
      'Keep the same focus, and do not rush what comes next.',
      'Patience is what won this for you, so keep it.',
      'I want another game from you with this same calm.',
      'Do not get big on your opponent, and do not get small on yourself either.',
      'Your good spirit is what makes a win taste good.',
      'If you slip next time, do not sulk. You are playing well.',
      'I am not flattering you. I am telling you what I saw.',
      'Celebrate today, and tomorrow we go back to the board seriously.',
      'The one who wins once knows how to win again if they keep the routine.',
      'Take the win and rest. You worked for it.',
      'I am proud of you, and that is not a courtesy.',
    ],
    winResign: [
      'Next time, try to finish with a mate so you taste the whole thing.',
      'Keep pressing the board like that. That is your style.',
      'Do not hurry. Pressure is what wins these games.',
      'I like players who make their opponent think a lot.',
      'Keep the same calm. The result follows on its own.',
      'You won that with your head, not with luck.',
      'If they come back for a rematch, do not change a thing.',
      'A win by resignation is a full win. Nobody can argue.',
      'Take the win and enjoy it. You worked for it.',
      'I am proud that you play this way.',
    ],
    loss: [
      'No crying now. There is another game waiting for you.',
      'Take a breath and come back to the board. You are stronger than that.',
      'Every loss is a lesson, and this one will make you better.',
      'Do not be upset. I know you love this game.',
      'Good sportsmanship is the real win, and you have it.',
      'Let us look at the mistake and move on instead of sitting in it.',
      'I am not leaving you to be upset on your own.',
      'Today\'s loss protects tomorrow\'s win, trust me.',
      'If you want a rematch right now, I am ready.',
      'Do not let one loss break you. You are at the start of the road.',
      'The laugh matters more than the score, so laugh and get up.',
      'I saw you trying, and that is what matters to me.',
    ],
    resign: [
      'Next time stay in it until the last move, even when you are losing.',
      'Before you resign, ask yourself: is the board really finished?',
      'The one who keeps playing while losing learns the fastest.',
      'I want to see you fight to the end. That is all I ask.',
      'Do not worry. We are friends, and I will not hold a resignation against you.',
      'Let us play again, and I am sure you will stay in it this time.',
      'Take a break and come back with a cold head.',
      'Resigning is not the end, just do not make it a habit.',
      'I am with you, even when you leave the board.',
      'Finish it next time, and if you lose, it will be a respectable loss.',
    ],
    draw: [
      'Next time will be closer to a win. Keep going.',
      'That draw says you are at the same level, and that is not bad.',
      'Be a little braver in the next game.',
      'No reason to be upset about a draw. That was a full game.',
      'I am glad you played it to the end.',
      'The rematch decides it. Come on.',
      'Take the point, and I will wait for the next one.',
      'You are still learning, and a draw is a step.',
      'If you want to go through the game, I am here.',
      'I am proud that you did not panic in a game like that.',
    ],
    good: [
      'Keep this up and the results will come on their own.',
      'So good, and I do not say that to everybody.',
      'You are on the right road. Do not change a thing.',
      'Anyone who plays like that starts winning soon, trust me.',
      'I am proud of you, even with the result against you.',
      'Take the lesson and leave the result.',
      'The next game is yours. I am sure of it.',
      'That spirit of yours is what will get you there.',
      'No crying. You did everything you could and more.',
      'I want that same level from you every time.',
      'This one does not go against you in my book.',
      'Keep going. I am with you step by step.',
    ],
  },
  end: [
    'Come on, I am waiting for the rematch.',
    'Tell me when you want to play again and I am ready.',
    'I am here if you want to go through any move.',
    'Let us play again. I like watching you at the board.',
    'Take your time. I am around.',
    'Come on, I am not leaving you alone.',
    'I do not get tired of you. Try me.',
    'Talk to me after the next game.',
    'The board is open and I am waiting.',
    'And if you want to talk about the game, I am here.',
    'I have taken my seat. Come on.',
    'I want to see you at the board again soon.',
    'I am not closing the board until you play again.',
    'I do not know how to sit still without a game.',
    'The table is waiting for you, and so am I.',
    'I will stay right here until you come back.',
  ],
  emoji: {
    win: ['👑', '🎉', '👏', '💪', '💛', '🌟', '✨', '🥳'],
    winResign: ['👑', '👏', '💪', '😎', '💛', '✨', '🌟'],
    loss: ['🌷', '💛', '🫶', '😄', '🌸', '🤝'],
    resign: ['😄', '💛', '🌷', '🫶', '🤝'],
    draw: ['🤝', '💛', '😄', '✨', '🌸'],
    good: ['👏', '💪', '💛', '🌟', '🫶', '🌸', '✨'],
  },
};

export const GOGO = { ar: AR, en: EN };

/** A small deterministic generator, so the same seed is the same line. */
function makeRng(seed) {
  let a = Math.abs(Math.trunc(Number(seed) || 0)) % 4294967296;
  if (!a) a = 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bookFor(lang) {
  return String(lang).startsWith('en') ? EN : AR;
}

/** How many different lines a case can produce, for the tests and for us. */
export function gogoCombos(tone, lang = 'ar') {
  const book = bookFor(lang);
  const key = book.note[tone] ? tone : 'good';
  const emoji = book.emoji[key] || book.emoji.good;
  return book.open.length * book.note[key].length * book.push[key].length * book.end.length * emoji.length;
}

/**
 * One line for her, in her language.
 * `short` is what goes over the board, `full` is the whole thing in the chat.
 */
export function gogoLine(tone, lang = 'ar', seed = 0) {
  const book = bookFor(lang);
  const key = book.note[tone] ? tone : 'good';
  const rnd = makeRng(seed);
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  const open = pick(book.open);
  const note = pick(book.note[key]);
  const push = pick(book.push[key]);
  const end = pick(book.end);
  const emoji = pick(book.emoji[key] || book.emoji.good);
  return {
    tone: key,
    // over the board: what happened, short enough to read on a phone
    short: `${note} ${emoji}`,
    // on the result card: the push, so the card and the board do not repeat
    // the same sentence at her
    card: push,
    full: `${open} ${note} ${push} ${end} ${emoji}`,
  };
}
