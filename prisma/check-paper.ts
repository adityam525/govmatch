import { buildPaper, toImport } from '../lib/qb/paper';
import { oddLetters } from '../lib/qb/puzzle/odd';
import { normalizeImport } from '../lib/mock-test-json';
import { validateTest } from '../lib/mock-test';
import { splitStem } from '../lib/split-stem';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

// Odd-one-out groups: the odd group is the only one with a different second gap
check('letter odd-one-out items are unique and well formed', (() => {
  for (let i = 0; i < 40; i++) {
    const q = oddLetters('odd-' + i);
    if (!q || q.options.length !== 5 || new Set(q.options).size !== 5) return false;
    const gaps = q.options.map((g) => [g.charCodeAt(1) - g.charCodeAt(0), g.charCodeAt(2) - g.charCodeAt(1)].join(','));
    const odd = gaps.filter((g, _i, a) => a.filter((x) => x === g).length === 1);
    if (odd.length !== 1 || gaps.indexOf(odd[0]) !== q.correctIndex) return false;
  }
  return true;
})());

const paper = buildPaper('paper-check', { size: 7 });
const all = paper.sections.flatMap((s) => s.questions);
check('a paper has 80 questions in two sections of 40', all.length === 80 && paper.sections.length === 2 && paper.sections.every((s) => s.questions.length === 40));
check('every question has five different options and a valid answer', all.every((q) => q.options.length === 5 && new Set(q.options).size === 5 && q.correctIndex >= 0 && q.correctIndex <= 4 && q.text.length > 10 && q.explanation.length > 10));
check('the slots are numbered 1 to 80 with no gaps', paper.slots[0].from === 1 && paper.slots[paper.slots.length - 1].to === 80 && paper.slots.every((s, i) => i === 0 || s.from === paper.slots[i - 1].to + 1));
check('each puzzle set keeps its questions together and shares one setup', paper.slots.filter((s) => s.set).every((s) => {
  const qs = all.slice(s.from - 1, s.to);
  return qs.length === s.count && qs.every((q) => q.text.slice(0, 50) === qs[0].text.slice(0, 50));
}));
check('the same seed gives the same paper', JSON.stringify(buildPaper('paper-check', { size: 7 })) === JSON.stringify(paper));
check('a different seed gives a different paper', JSON.stringify(buildPaper('paper-check-2', { size: 7 }).sections) !== JSON.stringify(paper.sections));
check('the import file passes the importer checks', (() => { const n = normalizeImport(toImport(paper, 'check')); if ('error' in n) return false; return !('error' in validateTest(n.payload)); })());
check('the manifest marks exactly the two slots whose size differs from the real paper', paper.slots.filter((s) => s.substitute).length === 2);

check('a set question keeps its setup and its question apart, and the importer keeps the blank line', (() => {
  const n = normalizeImport(toImport(paper, 'check')); if ('error' in n) return false;
  const v: any = validateTest(n.payload); if (!v.data) return false;
  const t: string = v.data.sections[0].questions[0].text;
  const parts = splitStem(t);
  return parts.stem !== null && parts.stem.length > 40 && parts.body.length > 5;
})());
check('a short first paragraph is not treated as a setup', splitStem('Short line\n\nWhat is it?').stem === null);
check('text with no blank line is left alone', splitStem('Just one question here, with nothing more to say about it at all.').stem === null);
check('a blank question part is not split off', splitStem('A'.repeat(60) + '\n\n   ').stem === null);

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
