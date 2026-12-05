import { rng, shuffle } from '../random';
import { NUMW } from './line';
import { allPerms, LETTERS, type GenQ } from './linear';

export const DESIGS = ['CEO', 'COO', 'AM', 'GM', 'AGM', 'Manager', 'Clerk'];
const ITEMS = ['pencil', 'fruit', 'rubber', 'paper', 'color', 'cutlery', 'brush', 'book', 'toy', 'coin', 'kite', 'watch', 'stamp', 'ball'];

// pa[person] is the rank of a person (0 = CEO, 6 = Clerk). pb[item] is the rank of the one who likes it.
export type DClue =
  | { t: 'pOff'; a: number; b: number; d: number }
  | { t: 'pBet'; a: number; b: number; n: number }
  | { t: 'pSen'; a: number; D: number }
  | { t: 'pNot'; a: number; D: number }
  | { t: 'iOff'; x: number; y: number; d: number }
  | { t: 'iBet'; x: number; y: number; n: number }
  | { t: 'iNot'; x: number; D: number }
  | { t: 'jOff'; a: number; x: number; d: number }
  | { t: 'jBet'; a: number; x: number; n: number }
  | { t: 'jNot'; a: number; x: number }
  | { t: 'jMir'; a: number; x: number }
  | { t: 'jLike'; a: number; x: number };

type Arr = ArrayLike<number>;

function okP(c: DClue, f: Arr, o: number): boolean {
  switch (c.t) {
    case 'pOff': return f[o + c.a] === f[o + c.b] + c.d;
    case 'pBet': return Math.abs(f[o + c.a] - f[o + c.b]) === c.n + 1;
    case 'pSen': return f[o + c.a] < c.D;
    case 'pNot': return f[o + c.a] !== c.D;
    default: return true;
  }
}
function okI(c: DClue, f: Arr, o: number): boolean {
  switch (c.t) {
    case 'iOff': return f[o + c.x] === f[o + c.y] + c.d;
    case 'iBet': return Math.abs(f[o + c.x] - f[o + c.y]) === c.n + 1;
    case 'iNot': return f[o + c.x] !== c.D;
    default: return true;
  }
}
function okJ(c: DClue, fa: Arr, oa: number, fb: Arr, ob: number): boolean {
  switch (c.t) {
    case 'jOff': return fa[oa + c.a] === fb[ob + c.x] + c.d;
    case 'jBet': return Math.abs(fa[oa + c.a] - fb[ob + c.x]) === c.n + 1;
    case 'jNot': return fa[oa + c.a] !== fb[ob + c.x];
    case 'jMir': return fa[oa + c.a] + fb[ob + c.x] === 6;
    case 'jLike': return fa[oa + c.a] === fb[ob + c.x];
    default: return true;
  }
}
const isP = (c: DClue) => c.t === 'pOff' || c.t === 'pBet' || c.t === 'pSen' || c.t === 'pNot';
const isI = (c: DClue) => c.t === 'iOff' || c.t === 'iBet' || c.t === 'iNot';
const itemOf = (c: DClue): number => ('x' in c ? c.x : 0);
const personOf = (c: DClue): number => ('a' in c ? c.a : 0);

export interface Sol { pa: number[]; pb: number[] }

// Counts the arrangements that satisfy every clue (stops at cap).
export function solveDesig(clues: DClue[], cap = 2): { count: number; sols: Sol[] } {
  const F = allPerms(7);
  const pc = clues.filter(isP), ic = clues.filter(isI), jc = clues.filter((c) => !isP(c) && !isI(c));
  const A: number[] = [], B: number[] = [];
  for (let o = 0; o < F.length; o += 7) {
    if (pc.every((c) => okP(c, F, o))) A.push(o);
    if (ic.every((c) => okI(c, F, o))) B.push(o);
  }
  const sols: Sol[] = [];
  let count = 0;
  const grab = (oa: number, ob: number) => {
    count++;
    if (sols.length < cap) sols.push({ pa: Array.from(F.slice(oa, oa + 7)), pb: Array.from(F.slice(ob, ob + 7)) });
  };
  if (jc.length === 0) {
    for (const oa of A) for (const ob of B) { grab(oa, ob); if (count >= cap) return { count, sols }; }
    return { count, sols };
  }
  const weight = (c: DClue) => (c.t === 'jOff' || c.t === 'jMir' || c.t === 'jLike' ? 0 : c.t === 'jBet' ? 1 : 2);
  let idx = 0;
  for (let k = 1; k < jc.length; k++) if (weight(jc[k]) < weight(jc[idx])) idx = k;
  const lead = jc[idx];
  const buckets: number[][] = [[], [], [], [], [], [], []];
  for (const ob of B) buckets[F[ob + itemOf(lead)]].push(ob);
  const rest = jc.filter((_, k) => k !== idx);
  for (const oa of A) {
    const P = F[oa + personOf(lead)];
    let vals: number[];
    switch (lead.t) {
      case 'jOff': vals = [P - lead.d]; break;
      case 'jMir': vals = [6 - P]; break;
      case 'jLike': vals = [P]; break;
      case 'jBet': vals = [P - lead.n - 1, P + lead.n + 1]; break;
      default: vals = [0, 1, 2, 3, 4, 5, 6].filter((v) => v !== P);
    }
    for (const v of vals) {
      if (v < 0 || v > 6) continue;
      for (const ob of buckets[v]) {
        let good = true;
        for (let k = 0; k < rest.length; k++) if (!okJ(rest[k], F, oa, F, ob)) { good = false; break; }
        if (good) { grab(oa, ob); if (count >= cap) return { count, sols }; }
      }
    }
  }
  return { count, sols };
}

interface W { c: DClue; w: number }
function trueClues(pa: number[], pb: number[]): W[] {
  const out: W[] = [];
  for (let a = 0; a < 7; a++) {
    for (let b = a + 1; b < 7; b++) {
      const d = pa[a] - pa[b];
      if (Math.abs(d) <= 5) out.push({ c: { t: 'pOff', a, b, d }, w: 3 });
      const g = Math.abs(d) - 1;
      if (g >= 1 && g <= 4) out.push({ c: { t: 'pBet', a, b, n: g }, w: 3 });
      const e = pb[a] - pb[b];
      if (Math.abs(e) <= 5) out.push({ c: { t: 'iOff', x: a, y: b, d: e }, w: 2 });
      const h = Math.abs(e) - 1;
      if (h >= 1 && h <= 4) out.push({ c: { t: 'iBet', x: a, y: b, n: h }, w: 2 });
    }
    for (let D = pa[a] + 1; D < 7; D++) out.push({ c: { t: 'pSen', a, D }, w: D === pa[a] + 1 ? 1.5 : 1 });
    for (let D = 0; D < 7; D++) {
      if (D !== pa[a]) out.push({ c: { t: 'pNot', a, D }, w: 0.4 });
      if (D !== pb[a]) out.push({ c: { t: 'iNot', x: a, D }, w: 0.4 });
    }
    for (let x = 0; x < 7; x++) {
      const d = pa[a] - pb[x];
      if (d !== 0 && Math.abs(d) <= 5) out.push({ c: { t: 'jOff', a, x, d }, w: 5 });
      const g = Math.abs(d) - 1;
      if (g >= 1 && g <= 4) out.push({ c: { t: 'jBet', a, x, n: g }, w: 4 });
      if (d !== 0) out.push({ c: { t: 'jNot', a, x }, w: 0.5 });
      if (d !== 0 && pa[a] + pb[x] === 6) out.push({ c: { t: 'jMir', a, x }, w: 4 });
      if (d === 0) out.push({ c: { t: 'jLike', a, x }, w: 0.8 });
    }
  }
  return out;
}

function weightedOrder(list: W[], r: () => number): DClue[] {
  return list.map((x) => ({ c: x.c, k: Math.pow(r(), 1 / x.w) })).sort((p, q) => q.k - p.k).map((x) => x.c);
}

function acceptable(cl: DClue[]): boolean {
  const n = (t: string) => cl.filter((c) => c.t === t).length;
  const joint = cl.filter((c) => !isP(c) && !isI(c)).length;
  return cl.length >= 8 && cl.length <= 13 && joint >= 3 && n('jLike') <= 1 && n('jNot') <= 3 && n('pNot') <= 1 && n('iNot') <= 1;
}

export interface DesigPuzzle { names: string[]; items: string[]; clues: DClue[]; pa: number[]; pb: number[] }

export function makeDesig(seed: string): DesigPuzzle | null {
  for (let attempt = 0; attempt < 20; attempt++) {
    const r = rng(seed + '#' + attempt);
    const pa = shuffle([0, 1, 2, 3, 4, 5, 6], r);
    const pb = shuffle([0, 1, 2, 3, 4, 5, 6], r);
    const order = weightedOrder(trueClues(pa, pb), r);
    const chosen: DClue[] = [];
    let unique = false;
    for (const c of order) {
      chosen.push(c);
      if (chosen.length < 7) continue;
      if (solveDesig(chosen, 2).count === 1) { unique = true; break; }
      if (chosen.length >= 16) break;
    }
    if (!unique) continue;
    let kept = chosen.slice();
    for (const i of shuffle(chosen.map((_, k) => k), r)) {
      const trial = kept.filter((x) => x !== chosen[i]);
      if (solveDesig(trial, 2).count === 1) kept = trial;
    }
    if (!acceptable(kept)) continue;
    const start = Math.floor(r() * 18);
    const names = Array.from({ length: 7 }, (_, i) => LETTERS[start + i]);
    const items = shuffle(ITEMS.slice(), r).slice(0, 7);
    return { names, items, clues: shuffle(kept, r), pa, pb };
  }
  return null;
}

const word = (n: number) => NUMW[n].toLowerCase();
const gapText = (d: number) => (Math.abs(d) === 1 ? 'immediately' : word(Math.abs(d)) + ' designations');
const side = (d: number) => (d > 0 ? 'junior' : 'senior');
const betText = (n: number) => NUMW[n] + (n === 1 ? ' person is' : ' persons are') + ' designated between';
const list = (a: string[]) => (a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

function clueText(c: DClue, nm: string[], it: string[]): string {
  switch (c.t) {
    case 'pOff': return nm[c.a] + ' is ' + gapText(c.d) + ' ' + side(c.d) + ' to ' + nm[c.b] + '.';
    case 'pBet': return betText(c.n) + ' ' + nm[c.a] + ' and ' + nm[c.b] + '.';
    case 'pSen': return nm[c.a] + ' is senior to ' + DESIGS[c.D] + '.';
    case 'pNot': return 'The designation of ' + nm[c.a] + ' is not ' + DESIGS[c.D] + '.';
    case 'iOff': return 'The one who likes ' + it[c.x] + ' is ' + gapText(c.d) + ' ' + side(c.d) + ' to the one who likes ' + it[c.y] + '.';
    case 'iBet': return betText(c.n) + ' the one who likes ' + it[c.x] + ' and the one who likes ' + it[c.y] + '.';
    case 'iNot': return 'The one who is ' + DESIGS[c.D] + ' does not like ' + it[c.x] + '.';
    case 'jOff': return nm[c.a] + ' is ' + gapText(c.d) + ' ' + side(c.d) + ' to the one who likes ' + it[c.x] + '.';
    case 'jBet': return betText(c.n) + ' ' + nm[c.a] + ' and the one who likes ' + it[c.x] + '.';
    case 'jNot': return nm[c.a] + ' does not like ' + it[c.x] + '.';
    case 'jMir': return 'The number of persons senior to ' + nm[c.a] + ' is the same as the number of persons junior to the one who likes ' + it[c.x] + '.';
    case 'jLike': return nm[c.a] + ' likes ' + it[c.x] + '.';
  }
}

export function desigStem(p: DesigPuzzle): string {
  const head = 'Seven persons ' + list(p.names) + ' have different designations: ' + list(DESIGS)
    + ', from the most senior to the most junior. They also like different items: ' + list(p.items)
    + '. The statements are not in the order of the persons or items listed.';
  const done = new Set<number>();
  const parts: string[] = [];
  p.clues.forEach((c) => {
    if (c.t === 'jNot') {
      if (done.has(c.a)) return;
      done.add(c.a);
      const xs = p.clues.filter((d) => d.t === 'jNot' && d.a === c.a).map((d) => p.items[(d as { x: number }).x]);
      parts.push(p.names[c.a] + ' does not like ' + list(xs) + '.');
    } else parts.push(clueText(c, p.names, p.items));
  });
  return head + ' ' + parts.join(' ');
}

export interface DesigQ extends GenQ { kind: string; args: number[] }

export function desigQuestions(p: DesigPuzzle, seed: string): DesigQ[] {
  const { names: nm, items: it, pa, pb } = p;
  const byRank = Array.from({ length: 7 }, (_, r) => pa.indexOf(r));
  const itemAtRank = Array.from({ length: 7 }, (_, r) => pb.indexOf(r));
  const table = byRank.map((who, r) => DESIGS[r] + ' ' + nm[who] + ' (' + it[itemAtRank[r]] + ')').join(', ');
  const base = 'Using all the statements there is only one arrangement. From the most senior to the most junior it is: ' + table + '. ';
  const build = (r: () => number, kind: string, args: number[], text: string, answer: string, wrong: string[], why: string): DesigQ | null => {
    const pool = shuffle(Array.from(new Set(wrong.filter((w) => w !== answer))), r).slice(0, 4);
    if (pool.length < 4) return null;
    const options = shuffle([answer, ...pool], r);
    return { kind, args, text, options, correctIndex: options.indexOf(answer), explanation: base + why };
  };
  const makers: ((r: () => number) => DesigQ | null)[] = [
    (r) => {
      const a = Math.floor(r() * 7); const ans = DESIGS[pa[a]];
      return build(r, 'des', [a], 'What is the designation of ' + nm[a] + '?', ans, DESIGS.filter((d) => d !== ans), nm[a] + ' is the ' + ans + '.');
    },
    (r) => {
      const D = Math.floor(r() * 7); const x = itemAtRank[D];
      return build(r, 'liker', [D], 'The one who is ' + DESIGS[D] + ' likes which item?', it[x], it.filter((_, i) => i !== x), 'The ' + DESIGS[D] + ' is ' + nm[byRank[D]] + ', who likes ' + it[x] + '.');
    },
    (r) => {
      const make = (kind: number, wantOk: boolean): string | null => {
        for (let t = 0; t < 80; t++) {
          const D = Math.floor(r() * 7), a = Math.floor(r() * 7), x = Math.floor(r() * 7);
          const ok = kind === 0 ? pa[a] === D : kind === 1 ? pa[a] === pb[x] : pb[x] === D;
          if (ok !== wantOk) continue;
          return kind === 0 ? DESIGS[D] + ' - ' + nm[a] : kind === 1 ? nm[a] + ' - ' + it[x] : DESIGS[D] + ' - ' + it[x];
        }
        return null;
      };
      const good = make(Math.floor(r() * 3), true);
      if (!good) return null;
      const bad: string[] = [];
      for (let t = 0; t < 60 && bad.length < 8; t++) { const b = make(Math.floor(r() * 3), false); if (b && b !== good && !bad.includes(b)) bad.push(b); }
      return build(r, 'combo', [], 'Which of the following combinations is correct?', good, bad, 'Checking each option against the arrangement, only ' + good + ' is true.');
    },
    (r) => {
      const x = Math.floor(r() * 7), k = 1 + Math.floor(r() * 3); const rank = pb[x] - k;
      if (rank < 0) return null;
      const target = byRank[rank];
      return build(r, 'senior', [x, k], 'Who among the following is ' + (k === 1 ? 'immediately senior' : word(k) + ' designations senior') + ' to the one who likes ' + it[x] + '?',
        nm[target], nm.filter((_, i) => i !== target),
        'The one who likes ' + it[x] + ' is the ' + DESIGS[pb[x]] + '. ' + (k === 1 ? 'The person just above' : 'The person ' + k + ' places above') + ' is ' + nm[target] + ' (' + DESIGS[rank] + ').');
    },
    (r) => {
      const a = Math.floor(r() * 7);
      return build(r, 'count', [a], 'How many persons are designated senior to ' + nm[a] + '?', NUMW[pa[a]], [0, 1, 2, 3, 4, 5, 6].filter((v) => v !== pa[a]).map((v) => NUMW[v]),
        nm[a] + ' is the ' + DESIGS[pa[a]] + ', so ' + pa[a] + ' persons are senior.');
    },
  ];
  const out: DesigQ[] = [];
  makers.forEach((mk, idx) => {
    for (let t = 0; t < 20; t++) { const q = mk(rng(seed + '#q' + idx + '.' + t)); if (q) { out.push(q); break; } }
  });
  return out;
}
