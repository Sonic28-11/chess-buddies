// Checks the end-of-game lines: every pool is full, nothing hints at help.
//
//   node test/lines-test.mjs
//
import { LINES, LINES_EN, pickLine, pickQueenLine } from '../public/lines.js';

let pass = 0;
const fails = [];
const ok = (cond, label, extra) => {
  if (cond) {
    pass++;
    console.log('  ok   ' + label);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 300) : ''}`);
  }
};

const pools = ['ownerWin', 'ownerWinFast', 'ownerWinLong', 'ownerLoss', 'ownerDraw', 'friendWin', 'friendLoss', 'friendDraw', 'spectator'];

for (const name of pools) {
  ok(Array.isArray(LINES[name]) && LINES[name].length >= 3, `${name} has at least three lines`, LINES[name] && LINES[name].length);
}

const all = pools.flatMap((p) => LINES[p]);
ok(all.length >= 30, 'there are enough lines in total', all.length);
ok(new Set(all).size === all.length, 'no line is repeated between pools', all.length - new Set(all).size);

// nothing may hint that anybody gets help
const banned = ['مساعد', 'ساعد', 'يساعد', 'مساعدة', 'assist', 'helper', 'hint', 'coach', 'cheat', 'غش', 'ذكاء', ' AI', 'bot', 'بوت'];
const dirty = all.filter((line) => banned.some((word) => line.toLowerCase().includes(word.toLowerCase())));
ok(dirty.length === 0, 'no line mentions help of any kind', dirty);

// they must actually be Arabic
const notArabic = all.filter((line) => !/[\u0600-\u06FF]/.test(line));
ok(notArabic.length === 0, 'every line is in Arabic script', notArabic);

// and the picker only ever returns something from the pool it was asked for
let pickerOk = true;
for (let i = 0; i < 200; i++) {
  const line = pickLine('ownerWin');
  if (!LINES.ownerWin.includes(line)) pickerOk = false;
}
ok(pickerOk, 'pickLine stays inside the pool it was given');
ok(LINES.spectator.includes(pickLine('nonsense')), 'an unknown kind falls back to the spectator pool');

// ---- and the same table in English, for the English interface
import('../public/lines.js').then(() => {});
const enPools = ['ownerWin', 'ownerWinFast', 'ownerWinLong', 'ownerLoss', 'ownerDraw', 'friendWin', 'friendLoss', 'friendDraw', 'spectator'];
const enMissing = enPools.filter((k) => !Array.isArray(LINES_EN[k]) || LINES_EN[k].length === 0);
ok(enMissing.length === 0, 'every mood has an English pool too', enMissing);
const enAll = enPools.flatMap((k) => LINES_EN[k]);
const enArabic = enAll.filter((line) => /[\u0600-\u06FF]/.test(line));
ok(enArabic.length === 0, 'the English lines are in English', enArabic);
const enDirty = enAll.filter((line) => banned.some((word) => line.toLowerCase().includes(word.toLowerCase())));
ok(enDirty.length === 0, 'and none of them mentions help either', enDirty);
const enPick = pickLine('ownerWin', 'en');
ok(LINES_EN.ownerWin.includes(enPick), 'the picker follows the language it is given', enPick);
ok(LINES.ownerWin.includes(pickLine('ownerWin', 'ar')), 'and Arabic stays Arabic', '');
const enQueen = pickQueenLine('Rana', 'Omar', 3, 'en');
ok(/Rana/.test(enQueen) && !/[\u0600-\u06FF]/.test(enQueen), 'the queen joke comes in English too', enQueen);

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) process.exit(1);
