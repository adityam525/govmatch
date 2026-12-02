import { rng, shuffle } from '../random';
import { NUMW } from './line';
import { LETTERS, type GenQ } from './linear';

const FN = 8;
export const KIND = { PARENT: 0, CHILD: 1, SPOUSE: 2, SIBLING: 3, GRANDPARENT: 4, GRANDCHILD: 5, UNCLE: 6, NEPHEW: 7, COUSIN: 8, SIBLAW: 9, PARLAW: 10, CHILDLAW: 11 };
// Label by gender: index 0 is male, 1 is female.
const LABEL: string[][] = [
  ['father', 'mother'], ['son', 'daughter'], ['husband', 'wife'], ['brother', 'sister'],
  ['grandfather', 'grandmother'], ['grandson', 'granddaughter'], ['uncle', 'aunt'], ['nephew', 'niece'],
  ['cousin', 'cousin'], ['brother-in-law', 'sister-in-law'], ['father-in-law', 'mother-in-law'], ['son-in-law', 'daughter-in-law'],
];
const ALL_LABELS: string[] = Array.from(new Set(LABEL.reduce((a, b) => a.concat(b), [] as string[])));
// When two relations hold at once, the first of these names the pair.
const ORDER = [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const QW = [1, 1, 0.4, 1, 2, 2, 3, 3, 3, 3, 3, 3];
const CW = [3, 3, 2, 3, 2, 2, 1.2, 1.2, 1.2, 1.5, 1.2, 1.2];
const pop = (x: number) => { let n = 0; for (let v = x; v; v &= v - 1) n++; return n; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export type Clue =
  | { t: 'rel'; x: number; kind: number; y: number; g: number }
  | { t: 'noSib'; x: number; g: number }
  | { t: 'single'; x: number }
  | { t: 'kids'; x: number; n: number };
export interface FamQ { x: number; y: number; cond: boolean; truth: string }
export interface FamilyPuzzle { names: string[]; clues: Clue[]; qs: FamQ[]; shape: number; G: number; at: number[] }

export interface Shape {
  parents: ([number, number] | null)[];
  spouse: number[];
  sib: number[][];
  kids: number[];
  gen: number[];
  table: Uint16Array;
  genders: number[];
}

// Slots: founders 0 and 1 (a couple), then an optional founder's sibling, the children, their married-in spouses, the grandchildren.
function buildShape(f: number, c: number, split: number[]): Shape {
  const m = split.length;
  const childStart = f, spouseStart = f + c, kidStart = f + c + m;
  const parents: ([number, number] | null)[] = Array.from({ length: FN }, () => null);
  const spouse: number[] = Array.from({ length: FN }, () => -1);
  const gen: number[] = Array.from({ length: FN }, (_, i) => (i < f ? 0 : i < kidStart ? 1 : 2));
  spouse[0] = 1; spouse[1] = 0;
  for (let i = 0; i < c; i++) parents[childStart + i] = [0, 1];
  let k = kidStart;
  for (let j = 0; j < m; j++) {
    spouse[childStart + j] = spouseStart + j;
    spouse[spouseStart + j] = childStart + j;
    for (let t = 0; t < split[j]; t++) parents[k++] = [childStart + j, spouseStart + j];
  }
  const keyOf = (p: [number, number]) => Math.min(p[0], p[1]) * FN + Math.max(p[0], p[1]);
  const sib: number[][] = Array.from({ length: FN }, () => []);
  for (let a = 0; a < FN; a++) {
    for (let b = a + 1; b < FN; b++) {
      const pa = parents[a], pb = parents[b];
      if (pa && pb && keyOf(pa) === keyOf(pb)) { sib[a].push(b); sib[b].push(a); }
    }
  }
  if (f === 3) { sib[2].push(0); sib[0].push(2); }
  const pl: number[][] = parents.map((p) => (p ? [p[0], p[1]] : []));
  const kids = Array.from({ length: FN }, (_, x) => pl.filter((p) => p.includes(x)).length);

  const table = new Uint16Array(FN * FN);
  for (let x = 0; x < FN; x++) {
    for (let y = 0; y < FN; y++) {
      if (x === y) continue;
      const px = pl[x], py = pl[y];
      let m2 = 0;
      const on = (kind: number, cond: boolean) => { if (cond) m2 |= 1 << kind; };
      on(0, py.includes(x));
      on(1, px.includes(y));
      on(2, spouse[x] === y);
      on(3, sib[x].includes(y));
      on(4, py.some((p) => pl[p].includes(x)));
      on(5, px.some((p) => pl[p].includes(y)));
      on(6, py.some((p) => sib[p].some((s) => s === x || spouse[s] === x)));
      on(7, px.some((p) => sib[p].some((s) => s === y || spouse[s] === y)));
      on(8, px.some((p) => py.some((q) => sib[p].includes(q))));
      on(9, sib[y].some((s) => spouse[s] === x) || (spouse[y] >= 0 && sib[spouse[y]].includes(x)));
      on(10, spouse[y] >= 0 && pl[spouse[y]].includes(x));
      on(11, spouse[x] >= 0 && pl[spouse[x]].includes(y));
      table[x * FN + y] = m2;
    }
  }

  // Bit s set means slot s is female. A spouse always has the opposite gender to the lower-numbered partner.
  const free: number[] = [];
  const partnerOf: number[] = Array.from({ length: FN }, () => -1);
  for (let s = 0; s < FN; s++) {
    if (spouse[s] < 0 || spouse[s] > s) free.push(s);
    else partnerOf[s] = spouse[s];
  }
  const genders: number[] = [];
  for (let b = 0; b < (1 << free.length); b++) {
    let g = 0;
    free.forEach((s, i) => { if ((b >> i) & 1) g |= 1 << s; });
    for (let s = 0; s < FN; s++) {
      const p = partnerOf[s];
      if (p >= 0 && ((g >> p) & 1) === 0) g |= 1 << s;
    }
    genders.push(g);
  }
  return { parents, spouse, sib, kids, gen, table, genders };
}

const CONFIGS: { f: number; c: number; split: number[] }[] = [
  { f: 2, c: 2, split: [3] }, { f: 2, c: 2, split: [2, 0] }, { f: 2, c: 2, split: [1, 1] },
  { f: 2, c: 3, split: [2] }, { f: 2, c: 3, split: [1, 0] },
  { f: 3, c: 2, split: [2] }, { f: 3, c: 3, split: [1] }, { f: 3, c: 2, split: [1, 0] },
];
export const SHAPES: Shape[] = CONFIGS.map((x) => buildShape(x.f, x.c, x.split));

export function kindOf(sh: Shape, sx: number, sy: number): number {
  if (sx === sy) return -1;
  const m = sh.table[sx * FN + sy];
  for (const k of ORDER) if ((m >> k) & 1) return k;
  return -1;
}
export function labelOf(sh: Shape, G: number, sx: number, sy: number): string | null {
  const k = kindOf(sh, sx, sy);
  return k < 0 ? null : LABEL[k][(G >> sx) & 1];
}

export function clueHolds(c: Clue, sh: Shape, G: number, at: ArrayLike<number>): boolean {
  const sx = at[c.x];
  switch (c.t) {
    case 'rel': {
      if (!((sh.table[sx * FN + at[c.y]] >> c.kind) & 1)) return false;
      return c.g < 0 || ((G >> sx) & 1) === c.g;
    }
    case 'noSib': return !sh.sib[sx].some((s) => ((G >> s) & 1) === c.g);
    case 'single': return sh.spouse[sx] < 0;
    case 'kids': return sh.kids[sx] === c.n;
  }
  return false;
}

// True when some world fits every clue (and the condition) but gives a different answer to the question.
export function counterExample(clues: Clue[], q: FamQ): boolean {
  const cnt = Array.from({ length: FN }, () => 0);
  cnt[q.x] += 2; cnt[q.y] += 2;
  for (const c of clues) { cnt[c.x]++; if (c.t === 'rel') cnt[c.y]++; }
  const ord = Array.from({ length: FN }, (_, i) => i).sort((a, b) => cnt[b] - cnt[a] || a - b);
  const posOf: number[] = Array.from({ length: FN }, () => 0);
  ord.forEach((l, i) => { posOf[l] = i; });
  const ready: Clue[][] = Array.from({ length: FN }, () => []);
  for (const c of clues) ready[Math.max(posOf[c.x], c.t === 'rel' ? posOf[c.y] : -1)].push(c);
  const qDepth = Math.max(posOf[q.x], posOf[q.y]);
  const at = new Int8Array(FN);
  for (const sh of SHAPES) {
    for (const G of sh.genders) {
      if (q.cond && pop(G) !== 4) continue;
      let used = 0;
      const dfs = (d: number): boolean => {
        if (d === FN) return true;
        const l = ord[d];
        for (let s = 0; s < FN; s++) {
          if ((used >> s) & 1) continue;
          at[l] = s; used |= 1 << s;
          let ok = true;
          for (const c of ready[d]) if (!clueHolds(c, sh, G, at)) { ok = false; break; }
          if (ok && d === qDepth && labelOf(sh, G, at[q.x], at[q.y]) === q.truth) ok = false;
          if (ok && dfs(d + 1)) return true;
          used &= ~(1 << s);
        }
        return false;
      };
      if (dfs(0)) return true;
    }
  }
  return false;
}

export function determined(clues: Clue[], qs: FamQ[]): boolean {
  for (const q of qs) if (counterExample(clues, q)) return false;
  return true;
}

function wOrder<T extends { w: number }>(list: T[], r: () => number): T[] {
  return list.map((x) => ({ x, k: Math.pow(r(), 1 / x.w) })).sort((a, b) => b.k - a.k).map((e) => e.x);
}

export const FAMILY_STATS = { made: 0, notDetermined: 0, rejected: 0 };

export function makeFamily(seed: string): FamilyPuzzle | null {
  for (let attempt = 0; attempt < 25; attempt++) {
    const r = rng(seed + '#' + attempt);
    const vi = Math.floor(r() * SHAPES.length);
    const sh = SHAPES[vi];
    const G = sh.genders[Math.floor(r() * sh.genders.length)];
    const names = shuffle(Array.from(LETTERS), r).slice(0, FN);
    const at = shuffle(Array.from({ length: FN }, (_, i) => i), r);

    const cands: { x: number; y: number; label: string; w: number }[] = [];
    for (let x = 0; x < FN; x++) {
      for (let y = 0; y < FN; y++) {
        const k = kindOf(sh, at[x], at[y]);
        if (k >= 0) cands.push({ x, y, label: LABEL[k][(G >> at[x]) & 1], w: QW[k] });
      }
    }
    const qs: FamQ[] = [];
    const pairs = new Set<string>(), labels = new Set<string>();
    for (const c of wOrder(cands, r)) {
      const key = Math.min(c.x, c.y) + ',' + Math.max(c.x, c.y);
      if (pairs.has(key) || labels.has(c.label)) continue;
      pairs.add(key); labels.add(c.label);
      qs.push({ x: c.x, y: c.y, cond: false, truth: c.label });
      if (qs.length === 3) break;
    }
    if (qs.length < 3) continue;
    if (pop(G) === 4 && r() < 0.4) qs[Math.floor(r() * 3)].cond = true;

    // Every true statement, except one that would give an asked answer away directly.
    const avoid = new Set<string>();
    const inQ = new Set<number>();
    qs.forEach((q) => { avoid.add(q.x + ',' + q.y); avoid.add(q.y + ',' + q.x); inQ.add(q.x); inQ.add(q.y); });
    const pool: { c: Clue; w: number }[] = [];
    for (let x = 0; x < FN; x++) {
      const sx = at[x];
      const boost = inQ.has(x) ? 2.5 : 1;
      for (let y = 0; y < FN; y++) {
        if (x === y || avoid.has(x + ',' + y)) continue;
        const k = kindOf(sh, sx, at[y]);
        if (k < 0) continue;
        pool.push({ c: { t: 'rel', x, kind: k, y, g: k === KIND.COUSIN ? -1 : (G >> sx) & 1 }, w: CW[k] * (inQ.has(y) ? 2.5 : boost) });
      }
      for (const g of [0, 1]) {
        if (sh.sib[sx].length > 0 && !sh.sib[sx].some((s) => ((G >> s) & 1) === g)) pool.push({ c: { t: 'noSib', x, g }, w: 1.2 * boost });
      }
      if (sh.gen[sx] === 1 && sh.spouse[sx] < 0) pool.push({ c: { t: 'single', x }, w: 1 * boost });
      if (sh.kids[sx] >= 1 && sh.kids[sx] <= 3) pool.push({ c: { t: 'kids', x, n: sh.kids[sx] }, w: 1.5 * boost });
    }

    const chosen: Clue[] = [];
    let ok = false;
    for (const e of wOrder(pool, r)) {
      chosen.push(e.c);
      if (chosen.length >= 5 && determined(chosen, qs)) { ok = true; break; }
      if (chosen.length >= 16) break;
    }
    if (!ok) { FAMILY_STATS.notDetermined++; continue; }
    let kept = chosen.slice();
    for (const i of shuffle(chosen.map((_, k) => k), r)) {
      const trial = kept.filter((c) => c !== chosen[i]);
      if (determined(trial, qs)) kept = trial;
    }
    if (kept.length < 6 || kept.length > 12) { FAMILY_STATS.rejected++; continue; }
    FAMILY_STATS.made++;
    return { names, clues: shuffle(kept, r), qs, shape: vi, G, at };
  }
  return null;
}

export function clueText(c: Clue, nm: string[]): string {
  switch (c.t) {
    case 'rel':
      return c.kind === KIND.COUSIN ? nm[c.x] + ' is a cousin of ' + nm[c.y] + '.' : nm[c.x] + ' is the ' + LABEL[c.kind][c.g < 0 ? 0 : c.g] + ' of ' + nm[c.y] + '.';
    case 'noSib': return nm[c.x] + ' does not have a ' + (c.g === 0 ? 'brother' : 'sister') + '.';
    case 'single': return nm[c.x] + ' is not married.';
    case 'kids': return nm[c.x] + ' has ' + (c.n === 1 ? 'one child' : NUMW[c.n].toLowerCase() + ' children') + '.';
  }
  return '';
}

export function familyStem(p: FamilyPuzzle): string {
  return 'There are eight members in a three-generation family. No single parent is there in the family. ' + p.clues.map((c) => clueText(c, p.names)).join(' ');
}

function describeFamily(p: FamilyPuzzle): string {
  const sh = SHAPES[p.shape];
  const who: string[] = Array.from({ length: FN }, () => '');
  p.at.forEach((slot, letter) => { who[slot] = p.names[letter]; });
  const gd = (s: number) => (((p.G >> s) & 1) ? 'female' : 'male');
  const tag = (s: number) => who[s] + ' (' + gd(s) + ')';
  const parts: string[] = [];
  for (let s = 0; s < FN; s++) {
    const sp = sh.spouse[s];
    if (sp < s) continue;
    const ks: number[] = [];
    sh.parents.forEach((pr, y) => { if (pr && pr[0] === s) ks.push(y); });
    parts.push(tag(s) + ' and ' + tag(sp) + ' are married' + (ks.length ? ', and their ' + (ks.length === 1 ? 'child is ' : 'children are ') + ks.map(tag).join(', ') : ''));
  }
  if (sh.parents[2] === null && sh.sib[2].length > 0) parts.push(tag(2) + ' is the ' + (gd(2) === 'female' ? 'sister' : 'brother') + ' of ' + tag(0));
  return parts.join('. ') + '.';
}

export function familyQuestions(p: FamilyPuzzle, seed: string): GenQ[] {
  const sh = SHAPES[p.shape];
  const desc = describeFamily(p);
  return p.qs.map((q, i) => {
    const r = rng(seed + '#fo' + i);
    const nm = p.names;
    const kind = kindOf(sh, p.at[q.x], p.at[q.y]);
    const swap = LABEL[kind][1 - ((p.G >> p.at[q.x]) & 1)];
    const base = swap !== q.truth ? [swap] : [];
    const rest = shuffle(ALL_LABELS.filter((l) => l !== q.truth && !base.includes(l)), r);
    let wrong = [...base, ...rest].slice(0, 4).map(cap);
    if (r() < 0.4) wrong = [...wrong.slice(0, 3), 'Cannot be determined'];
    const options = shuffle([cap(q.truth), ...wrong], r);
    const rel = q.truth === 'cousin' ? nm[q.x] + ' is a cousin of ' + nm[q.y] : nm[q.x] + ' is the ' + q.truth + ' of ' + nm[q.y];
    return {
      text: (q.cond ? 'If the number of male and female members of the family are equal, then how is ' : 'How is ') + nm[q.x] + ' related to ' + nm[q.y] + '?',
      options, correctIndex: options.indexOf(cap(q.truth)),
      explanation: (q.cond ? 'With four males and four females the unknown genders are fixed. ' : '') + 'The family is: ' + desc + ' So ' + rel + '.',
    };
  });
}
