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

// ---- the teacher's judgement, on its own
const { gradeMove, reasonFor } = await import('../lib/teacher.js');
ok(gradeMove({ playedSan: 'e4', bestSan: 'e4', bestScore: 20, afterScore: 20 }) === 'good', 'the move he would have played is called right');
ok(gradeMove({ playedSan: 'a3', bestSan: 'e4', bestScore: 25, afterScore: 10 }) === 'fine', 'a small difference stays fine, so he does not nag');
ok(gradeMove({ playedSan: 'a3', bestSan: 'e4', bestScore: 30, afterScore: -70 }) === 'inaccuracy', 'a real slip is an inaccuracy');
ok(gradeMove({ playedSan: 'a3', bestSan: 'e4', bestScore: 30, afterScore: -400 }) === 'mistake', 'losing a piece is a mistake, said plainly');
ok(gradeMove({ playedSan: 'a3', bestSan: 'e4', bestScore: 30, afterScore: 30, mateAgainst: true }) === 'mistake', 'walking into mate is a mistake even when the score is quiet');
ok(reasonFor('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { from: 'e2', to: 'e4' }) === 'centre', 'a pawn to the centre is explained as the centre');
ok(reasonFor('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { from: 'g1', to: 'f3' }) === 'develop', 'a piece leaving home is explained as developing');
ok(reasonFor('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', { from: 'e1', to: 'g1' }) === 'castle', 'castling is explained as getting the king safe');

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('failed:', fails.join(' | '));
  process.exit(1);
}
