// Every word the site says, in both languages.
//
// English is the source of truth: a key missing from a language falls back to
// English, so a translation can never blank out the page. Arabic is written the
// way the table talks: Egyptian colloquial, not formal Arabic, and not a word
// for word copy of the English.

export const LANGS = ['en', 'ar'];

const EN = {
  'brand.title': 'Chess Club',
  'brand.tag': 'a private table for the crew',
  'lang.switch': 'العربية',
  'lang.title': 'switch the language',

  'who.signedIn': 'signed in as',
  'who.signOut': 'sign out',

  'friends.title': 'Friends',
  'friends.add': '+ add someone',
  'friends.namePh': 'their name',
  'friends.find': 'find',
  'friends.empty': 'no friends yet. add someone by name and send them a game.',
  'friends.wants': '{name} wants to be friends',
  'friends.accept': 'accept',
  'friends.no': 'no',
  'friends.waitingOn': 'waiting for {name} to say yes',
  'friends.cancel': 'cancel',
  'friends.sent': 'challenge sent to {name} · {time}',
  'friends.friend': 'friend',
  'friends.asked': 'asked',
  'friends.addBtn': 'add',
  'friends.challenge': 'challenge',

  'auth.name': 'Your name',
  'auth.namePh': "who's playing?",
  'auth.pass': 'Password',
  'auth.passPh': 'first time? this sets it',
  'auth.key': 'Owner key',
  'auth.keyPh': 'paste it once',

  'seat.label': "I'll play",
  'seat.white': 'white',
  'seat.black': 'black',
  'seat.random': 'random',

  'time.label': 'Time per side',
  'time.min': '{n} min',
  'time.none': 'no clock',
  'time.each': '{n} minutes each',
  'time.eachOne': '1 minute each',
  'time.noneNote': 'no clock, play at ease',
  'time.incLabel': 'add per move',
  'time.incNone': 'none',
  'time.incShort': '+{n}s a move',

  'room.create': 'Create a room',
  'or.join': 'or join one',
  'join.code': 'CODE',
  'join.btn': 'Join',
  'or.play': 'or play anyone',
  'open.random': 'find me an opponent',
  'open.bot': 'bot',
  'open.botAria': 'Bot strength',
  'bot.easy': 'easy',
  'bot.medium': 'medium',
  'bot.strong': 'strong',
  'open.coach': 'study coach: a hint on your turn',
  'look.label': 'Look',
  'theme.walnut': 'walnut',
  'theme.walnutTitle': 'walnut and ivory',
  'theme.clubTitle': "gentlemen's club",
  'theme.marbleTitle': 'marble and gold',
  'doc.title': 'Chess Club',
  'theme.club': 'club',
  'theme.marble': 'marble',
  'foot': 'no ads. your name and password are all it takes.',

  'room.room': 'room',
  'room.copy': 'copy link',
  'room.copyTitle': 'copy the invite link',
  'room.leave': 'leave',
  'room.leaveTitle': 'back to the home screen',
  'moves.title': 'moves',
  'moves.empty': 'no moves yet',
  'chat.title': 'table talk',
  'chat.ph': 'say something…',
  'chat.send': 'send',
  'quick.gg': 'good game',
  'quick.nice': 'nice move',
  'quick.oops': 'oops',
  'quick.again': 'one more?',
  'btn.draw': 'offer a draw',
  'btn.drawAccept': 'accept the draw',
  'btn.drawWaiting': 'draw offered…',
  'btn.takeback': 'take back',
  'btn.takebackAccept': 'allow the takeback',
  'btn.takebackWaiting': 'takeback asked…',
  'gentle.drawMine': 'you offered a draw, waiting on them',
  'gentle.drawTheirs': 'they offered a draw',
  'gentle.takebackMine': 'you asked to take the move back',
  'gentle.takebackTheirs': 'they asked to take a move back',
  'draw.agreement': 'agreed',
  'draw.material': 'not enough pieces left',
  'draw.repetition': 'the same position three times',
  'draw.fifty': 'fifty moves without a capture',
  'draw.stalemate': 'stalemate',
  'draw.draw': 'a draw',
  'chat.declinedDraw': 'declined the draw',
  'chat.declinedTakeback': 'declined the takeback',
  'chat.random': 'Random match. Say hello.',
  'chat.challenged': '{a} challenged {b}.',
  'chat.botSits': '{name} sits down. Good luck.',
  'chat.rematch': 'Rematch. Colours swapped.',
  'err.too many tries, wait a bit': 'too many tries, wait a bit',
  'err.too many tries': 'too many tries',
  'err.a name needs at least 2 characters': 'a name needs at least 2 characters',
  'err.a password needs at least 4 characters': 'a password needs at least 4 characters',
  'err.that name is a bot': 'that name is a bot',
  'err.wrong password for that name': 'wrong password for that name',
  'err.that name belongs to the owner': 'that name belongs to the owner',
  'err.sign in first': 'sign in first',
  'err.sign in again': 'sign in again',
  'err.nobody here is called that': 'nobody here is called that',
  'err.that is you': 'that is you',
  'err.no request from them': 'no request from them',
  'err.add them as a friend first': 'add them as a friend first',
  'err.that challenge is gone': 'that challenge is gone',
  'err.that one is not for you': 'that one is not for you',
  'err.that challenge is already answered': 'that challenge is already answered',
  'err.that account is gone': 'that account is gone',
  'err.not yours': 'not yours',
  'err.no key': 'no key',
  'err.nope': 'nope',
  'err.no such account': 'no such account',
  'err.not found': 'not found',
  'err.no such room': 'no such room',
  'err.spectators cannot move': 'spectators cannot move',
  'err.time ran out': 'time ran out',
  'err.waiting for an opponent': 'waiting for an opponent',
  'err.game is over': 'game is over',
  'err.not your turn': 'not your turn',
  'err.illegal move': 'illegal move',
  'err.spectators cannot resign': 'spectators cannot resign',
  'err.spectators cannot rematch': 'spectators cannot rematch',
  'err.game still going': 'game still going',
  'err.empty': 'empty',
  'err.forbidden': 'forbidden',
  'err.request failed': 'request failed',

  'btn.resign': 'resign',
  'btn.resignArmed': 'tap again to resign',
  'btn.rematch': 'rematch',
  'btn.waiting': 'waiting for them…',

  'status.connecting': 'connecting…',
  'status.waitingOpponent': 'waiting for an opponent',
  'status.toMove': '{who} to move',
  'status.yourMove': 'your move',
  'status.timeout': '{who} ran out of time',
  'status.wins': '{who} wins',
  'status.draw': '{reason} — draw',
  'status.checkmate': 'checkmate — {who} wins',

  'color.white': 'white',
  'color.black': 'black',
  'tag.you': 'you',
  'tag.toMove': 'to move',

  'overlay.shareCode': 'share the code',
  'overlay.shareHow': 'they open this site, type the code, and the game starts',
  'overlay.checkmate': 'checkmate',
  'overlay.resignation': 'resignation',
  'overlay.time': 'time',
  'overlay.stalemate': 'stalemate',
  'overlay.draw': 'draw',
  'overlay.wins': '{who} wins',
  'overlay.ranOut': '{who} ran out of time · {winner} wins',
  'overlay.nobody': 'nobody can move — draw',

  'toast.signedOut': 'signed out',
  'toast.roomCreated': 'room {code} — share the code',
  'toast.looking': 'looking for someone… keep this page open.',
  'toast.bot': '{level} bot',
  'toast.coachOn': 'coach on',
  'toast.coachOff': 'coach off',
  'toast.studyOn': 'study coach on',
  'toast.rematchOffered': 'rematch offered',
  'toast.drawOffered': 'draw offered',
  'toast.takebackOffered': 'takeback asked',
  'toast.takebackDone': 'the move went back',
  'toast.linkCopied': 'link copied',
  'toast.boardReady': 'the board is ready',
  'toast.saidYes': '{name} said yes. good luck.',
  'toast.alreadyWaiting': 'already waiting on {name}',
  'toast.challengeSent': 'challenge sent to {name} · {time}',
  'toast.roomGone': 'this room is gone',
  'toast.signInAgain': 'sign in again',
  'toast.challenged': '{name} challenges you · {time}',
  'toast.takenFrom': 'taken from {who}',

  'home.needName': 'put your name in to join room {code}.',
  'home.codeLength': 'room codes are 5 characters.',
  'home.ownerName': 'this name belongs to the owner. paste the owner key once.',
  'home.notLive': 'that room code is not live any more.',
  'home.noRoom': 'no room with that code.',
  'home.signInAgain': 'sign in again.',
  'home.signInForCoach': 'sign in, and the coach switches on for this device.',

  'words.min': '{n} min',
  'words.none': 'no clock',

  'card.waiting': 'waiting…',
  'status.connecting': 'connecting…',
  'status.resigned': 'resigned',
  'status.youWinResign': 'they resigned — you win',
  'promo.title': 'promote to',
  'ch.play': 'play',
  'ch.notNow': 'not now',
  'friends.remove': 'remove friend',
  'learn.open': 'learn chess',
  'tab.play': 'play',
  'tab.eslam': 'Eslam',
  'tab.learn': 'learn',
  'tab.friends': 'friends',
  'tab.look': 'look',
  'open.title': 'play anyone',
  'open.sub': 'a stranger at the same level, or the computer.',
  'teacher.card': 'He sits with you at the table: after every move you make he says whether it was right, why, and what he would have played instead.',
  'look.sub': 'the table, and the language everything is written in.',
  'friends.hint': 'sign in on the play tab to keep a friends list.',
  'teacher.name': 'Eslam',
  'teacher.play': 'play with Eslam',
  'teacher.hello': "Welcome! I'm Eslam. We'll play, and after every move of yours I'll tell you what it was for, whether it was good, and what I would have played.",
  'teacher.good': 'Right. {san} is the move I would have played.',
  'teacher.fineNoBest': '{san} is okay. I would have looked for something sharper.',
  'teacher.inaccuracyNoBest': '{san} is not the best. Look for something more active.',
  'teacher.mistakeNoBest': 'Wrong. {san} costs you. Look for a move that keeps your pieces safe.',
  'teacher.fine': '{san} is okay. I would have played {best}.',
  'teacher.inaccuracy': '{san} is not the best. I would have played {best}.',
  'teacher.mistake': 'Wrong. {san} costs you. Play {best} instead.',
  'teacher.why.capture': 'It takes a piece, so you come out ahead.',
  'teacher.why.check': 'It gives check, so they have to answer you instead of playing their own plan.',
  'teacher.why.castle': 'It gets your king safe and brings the rook into the game.',
  'teacher.why.centre': 'It takes the centre, the most important ground on the board.',
  'teacher.why.develop': 'It brings a piece out to a square where it can actually do something.',
  'teacher.why.mate': 'It is mate. Nothing left to answer.',
  'teacher.why.general': 'It keeps your pieces working together and gives them nothing to hit.',
  'review.title': 'what Eslam saw',
  'review.line': 'move {n}: {san}, better was {best}',
  'review.clean': 'no move cost you anything. Clean game.',
  'review.count': '{bad} of your moves needed work, out of {total}',
  'review.more': 'and {n} more',
  'record.rating': '{n}',
  'record.line': '{w} won · {l} lost · {d} drawn',
  'resume.title': 'your game is still going',
  'resume.line': 'against {name}, {n} moves in',
  'resume.waiting': 'room {code} is still open, waiting for {name}',
  'resume.btn': 'back to the board',
  'pz.title': 'tactics puzzles',
  'pz.sub': 'white to move. one move wins something. think before you touch.',
  'pz.progress': '{n} of {total} solved',
  'pz.level1': 'easy',
  'pz.level2': 'medium',
  'pz.level3': 'hard',
  'pz.yourTurn': 'your move: tap a piece, then tap where it goes.',
  'pz.wrong': 'not that one. {hint}',
  'pz.hintQueen': 'the queen sees a lot. which of their pieces is doing two jobs?',
  'pz.hintRook': 'a rook likes an open file and a king with nowhere to run.',
  'pz.hintBishop': 'look along the diagonals, all the way to the end.',
  'pz.hintKnight': 'a knight lands where nobody is watching. two targets at once is best.',
  'pz.hintPawn': 'pawns take on the slant, not straight ahead.',
  'pz.hintAny': 'find one of their pieces that nobody is defending.',
  'pz.reveal': 'show me the answer',
  'pz.showAnswer': 'just show me',
  'pz.correct': 'that is it.',
  'pz.revealed': 'here is the move.',
  'pz.next': 'next puzzle',
  'pz.restart': 'start the set again',
  'pz.done': 'you finished the whole set. the board will still be here tomorrow.',
  'wake.text': 'waking the server up. the free host sleeps when nobody is playing, so this can take half a minute.',
  'wake.retry': 'try again',
  'learn.title': 'learn chess',
  'learn.close': 'close',
  'learn.intro': 'From your first move to finishing a game: short lessons, one idea each.',
  'coach.thinking': 'thinking…',
  'coach.tipTitle': 'the coach',
};

const AR = {
  'brand.title': 'نادي الشطرنج',
  'brand.tag': 'طاولة خاصة بينا',
  'lang.switch': 'English',
  'lang.title': 'غيّر اللغة',

  'who.signedIn': 'داخل باسم',
  'who.signOut': 'خروج',

  'friends.title': 'الأصحاب',
  'friends.add': '+ ضيف حد',
  'friends.namePh': 'اسمه',
  'friends.find': 'دوّر',
  'friends.empty': 'لسه مفيش أصحاب. ضيف حد بالاسم وابعتله لعبة.',
  'friends.wants': '{name} عايز يبقى صاحبك',
  'friends.accept': 'اقبل',
  'friends.no': 'لأ',
  'friends.waitingOn': 'مستنيين {name} يوافق',
  'friends.cancel': 'إلغاء',
  'friends.sent': 'الطلب راح لـ{name} · {time}',
  'friends.friend': 'صاحبك',
  'friends.asked': 'طلب',
  'friends.addBtn': 'ضيف',
  'friends.challenge': 'اتحداه',

  'auth.name': 'اسمك',
  'auth.namePh': 'مين بيلعب؟',
  'auth.pass': 'الباسورد',
  'auth.passPh': 'أول مرة؟ ده اللي هيتسجل',
  'auth.key': 'مفتاح المالك',
  'auth.keyPh': 'الزقه مرة واحدة',

  'seat.label': 'هلاعب',
  'seat.white': 'أبيض',
  'seat.black': 'أسود',
  'seat.random': 'عشوائي',

  'time.label': 'الوقت لكل واحد',
  'time.min': '{n} دقيقة',
  'time.none': 'من غير وقت',
  'time.each': '{n} دقايق لكل واحد',
  'time.eachOne': 'دقيقة لكل واحد',
  'time.noneNote': 'من غير وقت، العب على راحتك',
  'time.incLabel': 'زيادة بعد كل نقلة',
  'time.incNone': 'من غير',
  'time.incShort': '+{n} ثانية كل نقلة',

  'room.create': 'اعمل غرفة',
  'or.join': 'أو ادخل غرفة بكود',
  'join.code': 'الكود',
  'join.btn': 'ادخل',
  'or.play': 'أو العب مع أي حد',
  'open.random': 'هاتلي حد يلاعبني',
  'open.bot': 'بوت',
  'open.botAria': 'قوة البوت',
  'bot.easy': 'سهل',
  'bot.medium': 'متوسط',
  'bot.strong': 'قوي',
  'open.coach': 'مدرب: نصيحة في دورك',
  'look.label': 'الشكل',
  'theme.walnut': 'خشب',
  'theme.walnutTitle': 'خشب وعاج',
  'theme.clubTitle': 'ستايل النادي',
  'theme.marbleTitle': 'رخام ودهب',
  'doc.title': 'نادي الشطرنج',
  'theme.club': 'النادي',
  'theme.marble': 'رخام',
  'foot': 'من غير إعلانات. اسمك وباسوردك وخلاص.',

  'room.room': 'غرفة',
  'room.copy': 'انسخ اللينك',
  'room.copyTitle': 'انسخ لينك الدعوة',
  'room.leave': 'اطلع',
  'room.leaveTitle': 'ارجع للصفحة الأولى',
  'moves.title': 'الحركات',
  'moves.empty': 'لسه مفيش حركات',
  'chat.title': 'كلام الطاولة',
  'chat.ph': 'قول حاجة…',
  'chat.send': 'ابعت',
  'quick.gg': 'لعبة حلوة',
  'quick.nice': 'نقلة جامدة',
  'quick.oops': 'آه معلش',
  'quick.again': 'تاني؟',
  'btn.draw': 'اطلب تعادل',
  'btn.drawAccept': 'وافق على التعادل',
  'btn.drawWaiting': 'التعادل مطلوب…',
  'btn.takeback': 'رجّع النقلة',
  'btn.takebackAccept': 'وافق على التراجع',
  'btn.takebackWaiting': 'التراجع مطلوب…',
  'gentle.drawMine': 'طلبت تعادل، مستنيين ردهم',
  'gentle.drawTheirs': 'هم طلبوا تعادل',
  'gentle.takebackMine': 'طلبت ترجع النقلة، مستنيين ردهم',
  'gentle.takebackTheirs': 'هم طلبوا يرجعوا نقلة',
  'draw.agreement': 'بالاتفاق',
  'draw.material': 'مفيش قطع كفاية',
  'draw.repetition': 'نفس الوضع تلات مرات',
  'draw.fifty': 'خمسين نقلة من غير أكل',
  'draw.stalemate': 'الملك اتحبس ومفيش نقلة',
  'draw.draw': 'تعادل',
  'chat.declinedDraw': 'رفض التعادل',
  'chat.declinedTakeback': 'رفض التراجع',
  'chat.random': 'ماتش عشوائي. قول أهلاً.',
  'chat.challenged': '{a} بيتحدى {b}.',
  'chat.botSits': '{name} قعد على الطاولة. حظ سعيد.',
  'chat.rematch': 'ريماتش. الألوان اتغيرت.',
  'err.too many tries, wait a bit': 'حاولت كتير، استنى شوية',
  'err.too many tries': 'حاولت كتير',
  'err.a name needs at least 2 characters': 'الاسم لازم يكون حرفين على الأقل',
  'err.a password needs at least 4 characters': 'الباسورد لازم يكون 4 حروف على الأقل',
  'err.that name is a bot': 'الاسم ده محجوز للبوتات',
  'err.wrong password for that name': 'الباسورد غلط للاسم ده',
  'err.that name belongs to the owner': 'الاسم ده بتاع صاحب الموقع',
  'err.sign in first': 'سجّل دخول الأول',
  'err.sign in again': 'سجّل دخول تاني',
  'err.nobody here is called that': 'مفيش حد بالاسم ده',
  'err.that is you': 'ده انت نفسك',
  'err.no request from them': 'مفيش طلب منهم',
  'err.add them as a friend first': 'ضيفه صاحبك الأول',
  'err.that challenge is gone': 'التحدي ده خلص',
  'err.that one is not for you': 'التحدي ده مش ليك',
  'err.that challenge is already answered': 'التحدي ده اتجاوب خلاص',
  'err.that account is gone': 'الحساب ده مش موجود',
  'err.not yours': 'ده مش بتاعك',
  'err.no key': 'مفيش مفتاح',
  'err.nope': 'مش مسموح',
  'err.no such account': 'مفيش حساب بالشكل ده',
  'err.not found': 'مش موجود',
  'err.no such room': 'مفيش غرفة بالكود ده',
  'err.spectators cannot move': 'اللي بيتفرج مينفعش يلعب',
  'err.time ran out': 'الوقت خلص',
  'err.waiting for an opponent': 'مستنيين خصم',
  'err.game is over': 'الماتش خلص',
  'err.not your turn': 'مش دورك',
  'err.illegal move': 'النقلة دي مش مسموحة',
  'err.spectators cannot resign': 'اللي بيتفرج مينفعش يستسلم',
  'err.spectators cannot rematch': 'اللي بيتفرج مينفعش يطلب ماتش تاني',
  'err.game still going': 'الماتش لسه شغال',
  'err.empty': 'اكتب حاجة الأول',
  'err.forbidden': 'مش مسموح',
  'err.request failed': 'حصلت مشكلة، جرب تاني',

  'btn.resign': 'استسلم',
  'btn.resignArmed': 'دوس تاني عشان تستسلم',
  'btn.rematch': 'مباراة تانية',
  'btn.waiting': 'مستني الطرف التاني…',

  'status.connecting': 'بيوصل…',
  'status.waitingOpponent': 'مستنيين حد يلاعبك',
  'status.toMove': 'الدور على {who}',
  'status.yourMove': 'دورك',
  'status.timeout': 'وقت {who} خلص',
  'status.wins': '{who} كسب',
  'status.draw': '{reason} — تعادل',
  'status.checkmate': 'كش مات — {who} كسب',

  'color.white': 'الأبيض',
  'color.black': 'الأسود',
  'tag.you': 'انت',
  'tag.toMove': 'دوره',

  'overlay.shareCode': 'ابعت الكود',
  'overlay.shareHow': 'يفتحوا الموقع، يكتبوا الكود، واللعب يبدأ',
  'overlay.checkmate': 'كش مات',
  'overlay.resignation': 'استسلام',
  'overlay.time': 'الوقت',
  'overlay.stalemate': 'تعادل بالحصار',
  'overlay.draw': 'تعادل',
  'overlay.wins': '{who} كسب',
  'overlay.ranOut': 'وقت {who} خلص · {winner} كسب',
  'overlay.nobody': 'مفيش حد يقدر يتحرك — تعادل',

  'toast.signedOut': 'خرجت',
  'toast.roomCreated': 'غرفة {code} — ابعت الكود',
  'toast.looking': 'بندور على حد… سيب الصفحة مفتوحة.',
  'toast.bot': 'بوت {level}',
  'toast.coachOn': 'الكوتش شغال',
  'toast.coachOff': 'الكوتش اتقفل',
  'toast.studyOn': 'المدرب شغال',
  'toast.rematchOffered': 'طلبت مباراة تانية',
  'toast.drawOffered': 'طلبت تعادل',
  'toast.takebackOffered': 'طلبت ترجع النقلة',
  'toast.takebackDone': 'النقلة رجعت',
  'toast.linkCopied': 'اللينك اتنسخ',
  'toast.boardReady': 'البورد جاهز',
  'toast.saidYes': '{name} وافق. بالتوفيق.',
  'toast.alreadyWaiting': 'مستنيين {name} أصلاً',
  'toast.challengeSent': 'الطلب راح لـ{name} · {time}',
  'toast.roomGone': 'الغرفة دي خلصت',
  'toast.signInAgain': 'ادخل تاني',
  'toast.challenged': '{name} بيتحداك · {time}',
  'toast.takenFrom': 'مأخوذة من {who}',

  'home.needName': 'اكتب اسمك عشان تدخل غرفة {code}.',
  'home.codeLength': 'كود الغرفة ٥ حروف.',
  'home.ownerName': 'الاسم ده بتاع المالك. الزق مفتاح المالك مرة واحدة.',
  'home.notLive': 'الكود ده مش شغال دلوقتي.',
  'home.noRoom': 'مفيش غرفة بالكود ده.',
  'home.signInAgain': 'ادخل تاني.',
  'home.signInForCoach': 'ادخل، والكوتش هيشتغل على الجهاز ده.',

  'words.min': '{n} دقيقة',
  'words.none': 'من غير وقت',

  'card.waiting': 'مستنيين…',
  'status.connecting': 'بيوصل…',
  'status.resigned': 'استسلام',
  'status.youWinResign': 'استسلم — انت كسبت',
  'promo.title': 'رقّي لـ',
  'ch.play': 'العب',
  'ch.notNow': 'مش دلوقتي',
  'friends.remove': 'شيله من الأصحاب',
  'learn.open': 'اتعلم شطرنج',
  'tab.play': 'اللعب',
  'tab.eslam': 'إسلام',
  'tab.learn': 'اتعلم',
  'tab.friends': 'الصحاب',
  'tab.look': 'الشكل',
  'open.title': 'العب مع أي حد',
  'open.sub': 'حد في نفس مستواك، أو الكمبيوتر.',
  'teacher.card': 'بيقعد معاك على الطاولة: بعد كل نقلة يقولك صح ولا غلط، وليه، وكان هيلعب إيه بدالها.',
  'look.sub': 'شكل الطاولة، واللغة اللي كل حاجة مكتوبة بيها.',
  'friends.hint': 'سجّل دخول من تاب اللعب عشان يبقى عندك لستة صحاب.',
  'teacher.name': 'إسلام',
  'teacher.play': 'العب مع إسلام',
  'teacher.hello': 'أهلاً وسهلاً! معاك إسلام، وأنا هعلمك كل حاجة. العب عادي، وبعد كل نقلة هقولك هدفها إيه، صح ولا غلط، ولو غلط هقولك السبب وأحسن نقلة.',
  'teacher.good': 'صح. {san} هي النقلة اللي كنت هلاعبها.',
  'teacher.fineNoBest': '{san} مقبولة، بس أنا كنت هدور على حاجة أقوى.',
  'teacher.inaccuracyNoBest': '{san} مش أحسن حاجة. دوّر على نقلة أنشط.',
  'teacher.mistakeNoBest': 'غلط. {san} بتكلفك. دوّر على نقلة تحافظ على قطعك.',
  'teacher.fine': '{san} مقبولة، بس أنا كنت هلاعب {best}.',
  'teacher.inaccuracy': '{san} مش أحسن حاجة. الأفضل {best}.',
  'teacher.mistake': 'غلط. {san} بتكلفك. العب {best} بدالها.',
  'teacher.why.capture': 'بتاخد قطعة، يعني انت كسبان في المقابل.',
  'teacher.why.check': 'دي كش، فهي مضطرة ترد عليك بدل ما تلعب خطتها.',
  'teacher.why.castle': 'بتحمي الملك وبتطلّع الرخ يلعب.',
  'teacher.why.centre': 'بتاخد وسط البورد، أهم مكان في الشطرنج.',
  'teacher.why.develop': 'بتطلّع قطعة لمربع تقدر تلعب منه فعلاً.',
  'teacher.why.mate': 'دي كش مات. مفيش رد.',
  'teacher.why.general': 'بتخلي قطعك شغالة مع بعض ومبتديش للخصم حاجة يضربها.',
  'review.title': 'اللي إسلام شافه',
  'review.line': 'النقلة {n}: {san}، والأحسن {best}',
  'review.clean': 'مفيش ولا نقلة كلّفتك حاجة. ماتش نضيف.',
  'review.count': '{bad} نقلة من {total} كانت محتاجة شغل',
  'review.more': 'و{n} كمان',
  'record.rating': 'تقييمك {n}',
  'record.line': '{w} كسبت · {l} خسرت · {d} تعادل',
  'resume.title': 'ماتشك لسه شغال',
  'resume.line': 'مع {name}، فات {n} نقلة',
  'resume.waiting': 'غرفة {code} لسه مفتوحة، مستنية {name}',
  'resume.btn': 'ارجع للبورد',
  'pz.title': 'مسائل تكتيكية',
  'pz.sub': 'دور الأبيض. في نقلة واحدة بتكسب حاجة. فكّر قبل ما تلمس.',
  'pz.progress': 'اتحلّت {n} من {total}',
  'pz.level1': 'سهلة',
  'pz.level2': 'متوسطة',
  'pz.level3': 'صعبة',
  'pz.yourTurn': 'دورك: اضغط على القطعة، وبعدين على المربع اللي عايزه.',
  'pz.wrong': 'مش دي. {hint}',
  'pz.hintQueen': 'الوزير بيشوف حاجات كتير. مين من قطعه مشغول بحاجتين؟',
  'pz.hintRook': 'الرخ بيحب خط فاضي وملك مش لاقي مكان يهرب فيه.',
  'pz.hintBishop': 'بص على الأقطار لآخر البورد.',
  'pz.hintKnight': 'الحصان بينط مكان محدش شايفه. أحلى حاجة لما يهدد اتنين مع بعض.',
  'pz.hintPawn': 'البيدق بياخد مايل، مش على طول.',
  'pz.hintAny': 'دوّر على قطعة من قطعه محدش بيحميها.',
  'pz.reveal': 'وريني الحل',
  'pz.showAnswer': 'ورّيني بقى',
  'pz.correct': 'دي هي.',
  'pz.revealed': 'دي النقلة الصح.',
  'pz.next': 'المسألة اللي بعدها',
  'pz.restart': 'ابدأ المجموعة من الأول',
  'pz.done': 'خلصت المجموعة كلها. البورد مستنيك بكرة.',
  'wake.text': 'بندوّر على السيرفر ونصحّيه. الاستضافة المجانية بتنام لما مفيش حد بيلعب، فممكن تاخد نص دقيقة.',
  'wake.retry': 'جرب تاني',
  'learn.title': 'اتعلم شطرنج',
  'learn.close': 'اقفل',
  'learn.intro': 'من أول نقلة لحد ما تخلّص ماتش: دروس قصيرة، فكرة واحدة في كل درس.',
  'coach.thinking': 'بيفكر…',
  'coach.tipTitle': 'الكوتش',
};

export const STRINGS = { en: EN, ar: AR };

let lang = 'en';

export function getLang() {
  return lang;
}

export function dirOf(code) {
  return code === 'ar' ? 'rtl' : 'ltr';
}

export function t(key, vars) {
  const table = STRINGS[lang] || STRINGS.en;
  let out = table[key];
  if (out === undefined) out = STRINGS.en[key];
  if (out === undefined) return key;
  if (vars) {
    out = out.replace(/\{(\w+)\}/g, (m, name) => (vars[name] === undefined ? m : String(vars[name])));
  }
  return out;
}

/** Paint every marked element from the table. */
export function applyLang(root = document) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = dirOf(lang);
  html.dataset.lang = lang;
  document.title = t('doc.title');
  for (const el of root.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of root.querySelectorAll('[data-i18n-ph]')) {
    el.setAttribute('placeholder', t(el.dataset.i18nPh));
  }
  for (const el of root.querySelectorAll('[data-i18n-title]')) {
    el.setAttribute('title', t(el.dataset.i18nTitle));
  }
  for (const el of root.querySelectorAll('[data-i18n-aria]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  }
}

/** Switch language: remember it, repaint, and tell the app to redraw. */
export function setLang(next) {
  lang = LANGS.includes(next) ? next : 'en';
  try {
    localStorage.setItem('cb.lang', lang);
  } catch {
    /* private mode: the choice just does not survive a reload */
  }
  applyLang();
  return lang;
}

/** Minutes, counted the way the language counts them. */
export function minutes(n) {
  const count = Number(n) || 0;
  if (lang === 'ar') {
    if (count === 1) return 'دقيقة';
    if (count === 2) return 'دقيقتين';
    if (count >= 3 && count <= 10) return `${count} دقايق`;
    return `${count} دقيقة`;
  }
  return `${count} min`;
}

/** "10 minutes each", in both languages. */
export function minutesEach(n) {
  const count = Number(n) || 0;
  if (lang === 'ar') return `${minutes(count)} لكل واحد`;
  return count === 1 ? '1 minute each' : `${count} minutes each`;
}

export function readLang() {
  try {
    const stored = localStorage.getItem('cb.lang');
    if (LANGS.includes(stored)) return stored;
  } catch {
    /* private mode */
  }
  return 'en';
}

/** Server messages, in the language on screen. Unknown text comes back as it is. */
export function errText(message) {
  const key = `err.${message}`;
  const table = STRINGS[lang] || STRINGS.en;
  return table[key] !== undefined ? table[key] : message;
}
