import { FAMILY_STATS, SHAPES, clueHolds, clueText, counterExample, determined, familyQuestions, familyStem, labelOf, makeFamily, type Clue, type FamQ } from '../lib/qb/puzzle/family';
import { validateFixed } from '../lib/qb/fixed';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

check('there are eight family shapes, each with several gender assignments', SHAPES.length === 8 && SHAPES.every((s) => s.genders.length >= 16));

// The family of a real exam paper. Letters in order: P W S K R J U Q. Slots of shape 5: W 0, P 1, S 2 (W's sister), R 3, K 4, J 5 (R's wife), U 6, Q 7.
const N = ['P', 'W', 'S', 'K', 'R', 'J', 'U', 'Q'];
const L = (c: string) => N.indexOf(c);
const at = [1, 0, 2, 4, 3, 5, 6, 7];
const sh5 = SHAPES[5];
const G = 53; // females: W, S, K, J. Males: P, R, U, Q.
const lab = (a: string, b: string) => labelOf(sh5, G, at[L(a)], at[L(b)]);
check('the exam family is one of the possible genders of its shape', sh5.genders.includes(G));
check('relations in the exam family: J is P\'s daughter-in-law, Q is K\'s nephew, K is Q\'s aunt', lab('J', 'P') === 'daughter-in-law' && lab('Q', 'K') === 'nephew' && lab('K', 'Q') === 'aunt');
check('S is K\'s aunt, P\'s sister-in-law, and nothing named to U or J', lab('S', 'K') === 'aunt' && lab('S', 'P') === 'sister-in-law' && lab('S', 'U') === null && lab('S', 'J') === null);
check('J is K\'s sister-in-law and R\'s wife, R is K\'s brother, P is J\'s father-in-law', lab('J', 'K') === 'sister-in-law' && lab('R', 'J') === 'husband' && lab('R', 'K') === 'brother' && lab('P', 'J') === 'father-in-law');
check('P is U\'s grandfather, U is W\'s grandson, U and Q are brothers, W is R\'s mother, K is P\'s daughter', lab('P', 'U') === 'grandfather' && lab('U', 'W') === 'grandson' && lab('U', 'Q') === 'brother' && lab('W', 'R') === 'mother' && lab('K', 'P') === 'daughter');

const sh2 = SHAPES[2];
const g2 = sh2.genders.find((g) => ((g >> 5) & 1) === 1) as number;
check('cousins in a family with two married children, and an aunt by marriage', labelOf(sh2, g2, 6, 7) === 'cousin' && labelOf(sh2, g2, 5, 6) === 'aunt');

const clues: Clue[] = [
  { t: 'rel', x: L('S'), kind: 3, y: L('W'), g: 1 },
  { t: 'rel', x: L('K'), kind: 1, y: L('P'), g: 1 },
  { t: 'rel', x: L('U'), kind: 5, y: L('W'), g: 0 },
  { t: 'rel', x: L('J'), kind: 9, y: L('K'), g: 1 },
  { t: 'single', x: L('K') },
  { t: 'rel', x: L('U'), kind: 1, y: L('R'), g: 0 },
  { t: 'noSib', x: L('S'), g: 0 },
  { t: 'kids', x: L('J'), n: 2 },
  { t: 'rel', x: L('R'), kind: 0, y: L('Q'), g: 0 },
];
check('the exam statements read like the exam', clues.map((c) => clueText(c, N)).join(' ') === 'S is the sister of W. K is the daughter of P. U is the grandson of W. J is the sister-in-law of K. K is not married. U is the son of R. S does not have a brother. J has two children. R is the father of Q.');
check('every exam statement holds in the exam family', clues.every((c) => clueHolds(c, sh5, G, at)));
const q30: FamQ = { x: L('J'), y: L('P'), cond: false, truth: 'daughter-in-law' };
const q32: FamQ = { x: L('Q'), y: L('K'), cond: true, truth: 'nephew' };
check('exam question: how J is related to P is settled by the statements (daughter-in-law)', !counterExample(clues, q30));
check('exam question: how Q is related to K is settled once the males and females are equal (nephew)', !counterExample(clues, q32));
check('and without that condition it is not settled, since the statements never give Q\'s gender', counterExample(clues, { ...q32, cond: false }));
check('a wrong answer to the exam question is not accepted', counterExample(clues, { ...q30, truth: 'sister-in-law' }));

let ok = true, msg = '';
const t0 = Date.now();
for (let i = 0; i < 2 && ok; i++) {
  const p = makeFamily('check-family-' + i);
  if (!p) { ok = false; msg = 'a puzzle could not be made ' + JSON.stringify(FAMILY_STATS); break; }
  const sh = SHAPES[p.shape];
  if (!sh.genders.includes(p.G)) { ok = false; msg = 'hidden genders are not possible for the shape'; break; }
  if (!p.clues.every((c) => clueHolds(c, sh, p.G, p.at))) { ok = false; msg = 'a statement is false in the hidden family'; break; }
  if (!p.qs.every((q) => labelOf(sh, p.G, p.at[q.x], p.at[q.y]) === q.truth)) { ok = false; msg = 'a question answer is not true in the hidden family'; break; }
  if (p.qs.some((q) => q.cond) && SHAPES[p.shape].genders.length > 0) {
    let f = 0; for (let s = 0; s < 8; s++) f += (p.G >> s) & 1;
    if (f !== 4) { ok = false; msg = 'the condition is false in the hidden family'; break; }
  }
  if (p.clues.length < 6 || p.clues.length > 12) { ok = false; msg = 'clue count ' + p.clues.length; break; }
  if (!determined(p.clues, p.qs)) { ok = false; msg = 'a question is not settled by the statements'; break; }
  for (let k = 0; k < p.clues.length && ok; k++) if (determined(p.clues.filter((_, j) => j !== k), p.qs)) { ok = false; msg = 'a statement is not needed'; }
  if (!ok) break;
  const stem = familyStem(p);
  const qs = familyQuestions(p, 'q' + i);
  if (qs.length !== 3) { ok = false; msg = 'only ' + qs.length + ' questions'; break; }
  qs.forEach((q, k) => {
    const truth = p.qs[k].truth.charAt(0).toUpperCase() + p.qs[k].truth.slice(1);
    if (q.options.length !== 5 || new Set(q.options).size !== 5 || q.options[q.correctIndex] !== truth) { ok = false; msg = 'options are not five different ones with the answer marked'; }
    const bad = validateFixed({ text: stem + ' ' + q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation });
    if (bad.length) { ok = false; msg = bad[0]; }
  });
}
check('2 generated families are consistent, settled, minimal, and well formed' + (msg ? ' (' + msg + ')' : ''), ok);
check('the same seed gives the same puzzle', JSON.stringify(makeFamily('check-det')) === JSON.stringify(makeFamily('check-det')));

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
if (failed > 0) process.exit(1);
