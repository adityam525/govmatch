import fs from 'fs';
import { MORE, digitChangeQ, digitPairQ, onceDigits, pairMatches, transformNumber } from '../lib/qb/puzzle/digits';
import { COMMON4, EXCLUDE } from '../lib/qb/puzzle/words4';
import { candidates, classify, systemFourLetter, wordLetterQ } from '../lib/qb/puzzle/wordletter';
import { validateFixed } from '../lib/qb/fixed';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

// Three items of a real exam paper, worked out by hand: 9391648, 478732359 and the word HIERARCHY.
const m = pairMatches('9391648'.split('').map(Number));
check('exam: 9391648 has five matching pairs, which is more than four', m.length === 5);
check('exam: the five pairs are 9 and 4, 3 and 1, 3 and 6, 3 and 8, 6 and 8', JSON.stringify(m.map((p) => Math.min(p.a, p.b) + '-' + Math.max(p.a, p.b)).sort()) === JSON.stringify(['1-3', '3-6', '3-8', '4-9', '6-8']));
check('exam: 478732359 becomes 387823268', transformNumber('478732359') === '387823268');
check('exam: only 6 and 7 appear once in the new number', onceDigits('387823268').join('') === '67');
const z = classify('ERAH');
check('exam: the letters E R A H make more than one word (HARE, HEAR), so the key is Z', z.kind === 'Z' && z.words.includes('hare') && z.words.includes('hear'));

const sys = systemFourLetter();
const sys3 = new Set(fs.readFileSync('/usr/share/dict/words', 'utf8').split('\n').map((w) => w.trim()).filter((w) => /^[a-z]{3}$/.test(w)));
check('every common word is a lowercase four-letter word and is listed once', COMMON4.every((w) => /^[a-z]{4}$/.test(w)) && new Set(COMMON4).size === COMMON4.length);
const missing = COMMON4.filter((w) => !sys.has(w));
check('every common word is in the system dictionary' + (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''), missing.length === 0);

const perms = (s: string): string[] => {
  if (s.length <= 1) return [s];
  const out = new Set<string>();
  for (let i = 0; i < s.length; i++) for (const p of perms(s.slice(0, i) + s.slice(i + 1))) out.add(s[i] + p);
  return Array.from(out);
};
const common = new Set(COMMON4);
const shape = (o: string[]) => o.length === 5 && new Set(o).size === 5;

let ok = true, msg = '';
const seenPair = new Set<string>();
for (let i = 0; i < 40 && ok; i++) {
  const q = digitPairQ('check-pair-' + i);
  if (!q) { ok = false; msg = 'a pair question could not be made'; break; }
  const d = ((q.text.match(/'(\d{7})'/) as RegExpMatchArray)[1]).split('').map(Number);
  let n = 0;
  for (let g = 1; g < 7; g++) for (let a = 0; a + g < 7; a++) if (Math.abs(d[a] - d[a + g]) === g) n++;
  const want = n >= 5 ? MORE : ['One', 'Two', 'Three', 'Four'][n - 1];
  const marked = q.options[q.correctIndex];
  seenPair.add(marked);
  if (marked !== want) { ok = false; msg = 'pairs: marked ' + marked + ' but the recount gives ' + want; break; }
  if (!shape(q.options) || q.options[4] !== MORE) { ok = false; msg = 'pairs: options are not five different ones ending with ' + MORE; break; }
  const bad = validateFixed({ text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation });
  if (bad.length) { ok = false; msg = 'pairs: ' + bad[0]; }
}
check('40 generated digit-pair questions are correct and well formed' + (msg ? ' (' + msg + ')' : '') + ' (' + seenPair.size + ' different answers)', ok && seenPair.size >= 4);

ok = true; msg = '';
for (let i = 0; i < 40 && ok; i++) {
  const q = digitChangeQ('check-change-' + i);
  if (!q) { ok = false; msg = 'a change question could not be made'; break; }
  const digits = ((q.text.match(/'(\d{9})'/) as RegExpMatchArray)[1]).split('').map(Number);
  const out = digits.map((v, k) => (k % 2 === 0 ? v - 1 : v + 1));
  const once = Array.from(new Set(out)).filter((v) => out.filter((x) => x === v).length === 1).sort((a, b) => a - b);
  const want = once.length === 1 ? String(once[0]) : once.length === 2 ? once[0] + ' and ' + once[1] : once.slice(0, -1).join(', ') + ' and ' + once[once.length - 1];
  if (out.some((v) => v < 0 || v > 9)) { ok = false; msg = 'a digit left the range 0 to 9'; break; }
  if (q.options[q.correctIndex] !== want) { ok = false; msg = 'change: marked ' + q.options[q.correctIndex] + ' but the recount gives ' + want; break; }
  if (!shape(q.options)) { ok = false; msg = 'change: options are not five different ones'; break; }
  const bad = validateFixed({ text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation });
  if (bad.length) { ok = false; msg = 'change: ' + bad[0]; }
}
check('40 generated digit-change questions are correct and well formed' + (msg ? ' (' + msg + ')' : ''), ok);

ok = true; msg = '';
const kinds = { Z: 0, X: 0, letter: 0 };
for (let i = 0; i < 60 && ok; i++) {
  const q = wordLetterQ('check-word-' + i);
  if (!q) { ok = false; msg = 'a word question could not be made'; break; }
  const t = q.text.match(/using the (.+?) letters from the left end of the word '([A-Z]+)'/);
  if (!t) { ok = false; msg = 'the question text has an unexpected shape'; break; }
  const nums = (t[1].match(/\d+/g) as string[]).map(Number);
  const letters = nums.map((p) => t[2][p - 1]).join('').toLowerCase();
  const words = perms(letters);
  const C = words.filter((w) => common.has(w)), S = words.filter((w) => sys.has(w));
  const blocked = words.some((w) => EXCLUDE.includes(w)) || words.some((w) => (w.endsWith('s') && sys3.has(w.slice(0, 3))) || (w.endsWith('d') && w[2] === 'e' && sys3.has(w.slice(0, 3))));
  let want = '?';
  if (C.length >= 2) want = 'Z';
  else if (C.length === 1 && S.every((w) => w === C[0]) && !blocked) want = C[0][1].toUpperCase();
  else if (C.length === 0 && S.length === 0 && !/[aeiouy]/.test(letters)) want = 'X';
  const marked = q.options[q.correctIndex];
  if (marked !== want) { ok = false; msg = t[2] + ' ' + letters + ': marked ' + marked + ' but the check gets ' + want; break; }
  if (marked === 'Z') kinds.Z++; else if (marked === 'X') kinds.X++; else kinds.letter++;
  if (!shape(q.options) || !q.options.includes('Z') || !q.options.includes('X')) { ok = false; msg = 'word: options must be five different ones including X and Z'; break; }
  const bad = validateFixed({ text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation });
  if (bad.length) { ok = false; msg = 'word: ' + bad[0]; }
}
check('60 generated word questions agree with a separate permutation check' + (msg ? ' (' + msg + ')' : ''), ok);
check('all three kinds of word answer appear: Z ' + kinds.Z + ', X ' + kinds.X + ', a letter ' + kinds.letter + ' (' + candidates().length + ' usable cases)', kinds.Z > 0 && kinds.X > 0 && kinds.letter > 0);
check('the same seed gives the same questions', JSON.stringify([digitPairQ('s1'), digitChangeQ('s1'), wordLetterQ('s1')]) === JSON.stringify([digitPairQ('s1'), digitChangeQ('s1'), wordLetterQ('s1')]));

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
