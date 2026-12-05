import { rng, shuffle } from './random';
import { makePuzzle, questionsFor, stem as rowStem } from './puzzle/linear';
import { makeLine, lineQuestions, lineStem } from './puzzle/line';
import { oddLetters } from './puzzle/odd';
import { digitPairQ, digitChangeQ } from './puzzle/digits';
import { wordLetterQ } from './puzzle/wordletter';
import { makeDesig, desigStem, desigQuestions } from './puzzle/desig';
import { makeFacing, facingStem, facingQuestions } from './puzzle/facing';
import { makeFamily, familyStem, familyQuestions } from './puzzle/family';
import { makeWalk, dirQuestions, walkText } from './direction/walk';
import { makeIneq, ineqStem, ineqExplain, VERDICT_LABELS } from './choice/inequality';
import { makeSyllogism, syllStem, syllExplain, SYLL_LABELS } from './choice/syllogism';
import { makeQuadratic } from './choice/quadratic';
import { makeTable, tableStem, dqOptions } from './data/table';
import { makePie, pieQuestions, pieStem } from './data/pie';
import { makeCaselet, caseletQuestions, caseletStem } from './data/caselet';
import { makeSeries, seriesStem, seriesExplain, seriesOptions } from './series/series';
import { makeApprox, approxText } from './series/approx';
import { makeWord, type Family } from './word/word';

export interface PQ { text: string; options: string[]; correctIndex: number; explanation: string }
export interface SlotInfo { id: string; section: number; from: number; to: number; count: number; set: boolean; substitute: string | null }
export interface Paper { seed: string; sections: { name: string; questions: PQ[] }[]; slots: SlotInfo[] }
interface Slot { id: string; section: number; count: number; set: boolean; substitute?: string; make: (seed: string, size: number) => PQ[] | null }

const withStem = (stem: string, qs: PQ[]): PQ[] => qs.map((q) => ({ text: stem + '\n\n' + q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation }));

function pickSome<T>(qs: T[], count: number, seed: string): T[] {
  if (qs.length <= count) return qs.slice();
  const idx = shuffle(qs.map((_, i) => i), rng(seed + '#pick')).slice(0, count).sort((a, b) => a - b);
  return idx.map((i) => qs[i]);
}
// A puzzle with a shared setup: needs at least `count` questions, keeps them in their original order.
const setOf = (stem: string, qs: PQ[], count: number, seed: string): PQ[] | null =>
  qs.length >= count ? withStem(stem, pickSome(qs, count, seed)) : null;

const many = (count: number, f: (seed: string, i: number) => PQ | null) => (seed: string): PQ[] | null => {
  const out: PQ[] = [];
  for (let i = 0; i < count; i++) { const q = f(seed + '.' + i, i); if (!q) return null; out.push(q); }
  return out;
};

const ineqSlot = (id: string, section: number, count: number, substitute?: string): Slot => ({
  id, section, count, set: false, substitute,
  make: (seed) => {
    const base = Math.floor(rng(seed)() * 5);
    return many(count, (s, i) => {
      const p = makeIneq(s, (base + 2 * i) % 5);
      return p ? { text: ineqStem(p), options: VERDICT_LABELS.slice(), correctIndex: p.verdict, explanation: ineqExplain(p) } : null;
    })(seed);
  },
});

const wordSlot = (id: string, families: Family[]): Slot => ({
  id, section: 1, count: families.length, set: false,
  make: (seed) => many(families.length, (s, i) => { const q = makeWord(s, families[i]); return q ? { text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation } : null; })(seed),
});


// In the order of the real paper. Reasoning first, then Quantitative.
const SLOTS: Slot[] = [
  { id: 'row', section: 0, count: 5, set: true, make: (s, n) => { const p = makePuzzle(n, s); return p ? setOf(rowStem(p), questionsFor(p, s), 5, s) : null; } },
  { id: 'height', section: 0, count: 3, set: true, make: (s) => { const p = makeLine('height', 6, s); return p ? setOf(lineStem(p), lineQuestions(p, s), 3, s) : null; } },
  { id: 'digit-pairs', section: 0, count: 1, set: false, make: (s) => { const q = digitPairQ(s); return q ? [q] : null; } },
  ineqSlot('ineq-a', 0, 3),
  { id: 'stack', section: 0, count: 5, set: true, make: (s, n) => { const p = makeLine('stack', n, s); return p ? setOf(lineStem(p), lineQuestions(p, s), 5, s) : null; } },
  { id: 'desig', section: 0, count: 5, set: true, make: (s) => { const p = makeDesig(s); return p ? setOf(desigStem(p), desigQuestions(p, s), 5, s) : null; } },
  { id: 'walk', section: 0, count: 3, set: true, make: (s) => { const w = makeWalk(s); return w ? setOf(walkText(w), dirQuestions(w, s), 3, s) : null; } },
  { id: 'syllogism', section: 0, count: 4, set: false, make: (s) => {
    const t = shuffle([0, 1, 2, 3, 4], rng(s)).slice(0, 4);
    return many(4, (x, i) => { const p = makeSyllogism(x, t[i]); return p ? { text: syllStem(p), options: SYLL_LABELS.slice(), correctIndex: p.verdict, explanation: syllExplain(p) } : null; })(s);
  } },
  { id: 'family', section: 0, count: 3, set: true, make: (s) => { const p = makeFamily(s); return p ? setOf(familyStem(p), familyQuestions(p, s), 3, s) : null; } },
  { id: 'odd-b', section: 0, count: 1, set: false, make: (s) => { const q = oddLetters(s); return q ? [q] : null; } },
  { id: 'digit-change', section: 0, count: 1, set: false, make: (s) => { const q = digitChangeQ(s); return q ? [q] : null; } },
  { id: 'facing', section: 0, count: 5, set: true, make: (s) => { const p = makeFacing(s); return p ? setOf(facingStem(p), facingQuestions(p, s), 5, s) : null; } },
  { id: 'word-letter', section: 0, count: 1, set: false, make: (s) => { const q = wordLetterQ(s); return q ? [q] : null; } },

  { id: 'table', section: 1, count: 5, set: true, substitute: 'the real paper has six questions on its table', make: (s) => {
    const ds = makeTable(s); if (!ds) return null;
    const qs: PQ[] = [];
    ds.questions.forEach((q, i) => { const o = dqOptions(q, rng(s + '#o' + i)); if (o) qs.push({ text: q.text, options: o.options, correctIndex: o.correctIndex, explanation: q.explanation }); });
    return setOf(tableStem(ds), qs, 5, s);
  } },
  { id: 'series', section: 1, count: 5, set: false, make: many(5, (s) => {
    const q = makeSeries(s); const o = q ? seriesOptions(q, rng(s + '#opt')) : null;
    return q && o ? { text: seriesStem(q), options: o.options, correctIndex: o.correctIndex, explanation: seriesExplain(q) } : null;
  }) },
  { id: 'approx', section: 1, count: 6, set: false, make: many(6, (s, i) => { const q = makeApprox(s, i % 6); return q ? { text: approxText(q), options: q.options, correctIndex: q.correctIndex, explanation: q.explanation } : null; }) },
  wordSlot('word-a', ['boat', 'work', 'profit', 'ages', 'trains']),
  { id: 'quadratic', section: 1, count: 5, set: false, make: (s) => {
    const t = shuffle([0, 1, 2, 3, 4], rng(s));
    return many(5, (x, i) => { const p = makeQuadratic(x, t[i]); return p ? { text: p.text, options: p.options, correctIndex: p.correctIndex, explanation: p.explanation } : null; })(s);
  } },
  { id: 'caselet', section: 1, count: 4, set: true, substitute: 'the real paper has three questions on its caselet', make: (s) => { const c = makeCaselet(s); return c ? setOf(caseletStem(c), caseletQuestions(c, s), 4, s) : null; } },
  wordSlot('word-b', ['mixture', 'sici', 'partner', 'boat', 'work']),
  { id: 'pie', section: 1, count: 5, set: true, make: (s) => { const p = makePie(s); return p ? setOf(pieStem(p), pieQuestions(p, s), 5, s) : null; } },
];

export function buildPaper(seed: string, opts: { size?: number } = {}): Paper {
  const size = opts.size ?? 9;
  const sections = ['Reasoning Ability', 'Quantitative Aptitude'].map((name) => ({ name, questions: [] as PQ[] }));
  const slots: SlotInfo[] = [];
  let n = 0;
  for (const slot of SLOTS) {
    let got: PQ[] | null = null;
    for (let k = 0; k < 20 && !got; k++) got = slot.make(seed + ':' + slot.id + ':' + k, size);
    if (!got) throw new Error('Could not build "' + slot.id + '" after 20 tries.');
    const take = got.slice(0, slot.count);
    slots.push({ id: slot.id, section: slot.section, from: n + 1, to: n + take.length, count: take.length, set: slot.set, substitute: slot.substitute ?? null });
    sections[slot.section].questions.push(...take);
    n += take.length;
  }
  return { seed, sections, slots };
}

// The only place that knows the shape of the admin import file.
export function toImport(paper: Paper, title: string) {
  return {
    title, durationMinutes: 45, marks: 1, negativeMarks: 0.25,
    sections: paper.sections.map((s) => ({
      name: s.name,
      questions: s.questions.map((q) => ({ text: q.text, options: q.options, answer: 'ABCDE'[q.correctIndex], explanation: q.explanation })),
    })),
  };
}
