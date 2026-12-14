// The teaching layer: the explanation under a suggested move, in both
// languages, and the lessons behind it.
// teach.js imports the browser's chess build, so the explanation itself is
// covered in lang-test (a real page). This file covers the curriculum.
import { AREAS, LESSONS, lessonsFor, lessonText } from '../public/lessons.js';

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass++;
    console.log('  ok   ' + label);
  } else {
    fails.push(label);
    console.log(`  FAIL ${label}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 240) : ''}`);
  }
}

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const arabic = /[\u0600-\u06FF]/;

// ---- the lessons
ok(AREAS.length === 3 && AREAS.every((a) => a.title.en && arabic.test(a.title.ar)), 'three areas, named in both languages');
ok(LESSONS.length >= 9, 'at least nine lessons', LESSONS.length);
for (const area of AREAS) {
  const list = lessonsFor(area.id);
  ok(list.length >= 3, `${area.id} has three lessons or more`, list.length);
}
const allBilingual = LESSONS.every(
  (l) => l.title.en && l.title.ar && arabic.test(l.title.ar) && arabic.test(l.body.ar) && arabic.test(l.tip.ar)
);
ok(allBilingual, 'every lesson is written in both languages, Arabic in Arabic script');
const arabicLesson = lessonText(LESSONS[0], 'ar');
ok(arabic.test(arabicLesson.title) && arabic.test(arabicLesson.body), 'and reads out in Arabic when Arabic is chosen', arabicLesson.title);
const englishLesson = lessonText(LESSONS[0], 'en');
ok(!arabic.test(englishLesson.body), 'and in English when English is chosen', englishLesson.body.slice(0, 40));

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  process.exit(1);
}
