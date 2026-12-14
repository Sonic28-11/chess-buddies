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

  'room.create': 'Create a room',
  'or.join': 'or join one',
  'join.code': 'CODE',
  'join.btn': 'Join',
  'or.play': 'or play anyone',
  'open.random': 'find me an opponent',
  'open.bot': 'bot',
  'bot.easy': 'easy',
  'bot.medium': 'medium',
  'bot.strong': 'strong',
  'open.coach': 'study coach: a hint on your turn',
  'look.label': 'Look',
  'theme.walnut': 'walnut',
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
  'coach.thinking': 'thinking…',
  'coach.tipTitle': 'the coach',
};

const AR = {
  'brand.title': 'شطرنج الصحاب',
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

  'room.create': 'اعمل غرفة',
  'or.join': 'أو ادخل غرفة بكود',
  'join.code': 'الكود',
  'join.btn': 'ادخل',
  'or.play': 'أو العب مع أي حد',
  'open.random': 'هاتلي حد يلاعبني',
  'open.bot': 'بوت',
  'bot.easy': 'سهل',
  'bot.medium': 'متوسط',
  'bot.strong': 'قوي',
  'open.coach': 'مدرب: نصيحة في دورك',
  'look.label': 'الشكل',
  'theme.walnut': 'خشب',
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
