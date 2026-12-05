import { rng, shuffle } from '../random';
import { NUMW } from './line';
import { allPerms, LETTERS, type GenQ } from './linear';

const N = 8;
const TOTAL = 5040 * 256;
const md = (x: number) => ((x % N) + N) % N;
const ORD = ['', 'first', 'second', 'third'];
const ORDC = ['', 'First', 'Second', 'Third'];
const pc = (m: number) => { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; };

// Eight persons round a table, each facing inside (the centre) or outside. Seats are numbered clockwise.
// A person who faces inside has the left hand on the clockwise side; one who faces outside has it on the other side.
// pos[person] is the seat; bit p of mask is 1 when person p faces outside.
export type FClue =
  | { t: 'off'; a: number; b: number; k: number; side: 'L' | 'R' }
  | { t: 'between'; a: number; b: number; n: number }
  | { t: 'adj'; a: number; b: number }
  | { t: 'notAdj'; a: number; b: number }
  | { t: 'same'; a: number; b: number }
  | { t: 'opp'; a: number; b: number }
  | { t: 'nbrOpp'; a: number }
  | { t: 'outLess'; k: number }
  | { t: 'outExact'; k: number }
  | { t: 'face'; a: number; out: boolean };

export type SStmt =
  | { k: 'face'; a: number; out: boolean }
  | { k: 'same'; a: number; b: number }
  | { k: 'opp'; a: number; b: number }
  | { k: 'across'; a: number; b: number }
  | { k: 'adj'; a: number; b: number }
  | { k: 'nbr'; a: number; b: number; d: number; side: 'L' | 'R' };

export interface FSol { pos: number[]; mask: number }
export interface FacingPuzzle { n: number; names: string[]; clues: FClue[]; pos: number[]; mask: number; arrangement: number[] }
export interface FacQ extends GenQ { kind: string; args: number[]; stmts?: SStmt[] }

export const faceOut = (mask: number, p: number) => ((mask >> p) & 1) === 1;
const leftSign = (mask: number, p: number) => (faceOut(mask, p) ? -1 : 1);

let POS: Uint8Array | null = null;
function posTable(): Uint8Array {
  if (POS) return POS;
  const perms = allPerms(7);
  const t = new Uint8Array(5040 * N);
  for (let p = 0; p < 5040; p++) {
    t[p * N] = 0;
    for (let i = 0; i < 7; i++) t[p * N + 1 + i] = perms[p * 7 + i] + 1;
  }
  POS = t;
  return t;
}

function holds(c: FClue, pos: Uint8Array, o: number, mask: number): boolean {
  const out = (p: number) => (mask >> p) & 1;
  switch (c.t) {
    case 'off': {
      const s = (c.side === 'L' ? 1 : -1) * (out(c.b) === 0 ? 1 : -1);
      return pos[o + c.a] === md(pos[o + c.b] + s * c.k);
    }
    case 'between': { const d = md(pos[o + c.a] - pos[o + c.b]); return d - 1 === c.n || N - d - 1 === c.n; }
    case 'adj': { const d = md(pos[o + c.a] - pos[o + c.b]); return d === 1 || d === N - 1; }
    case 'notAdj': { const d = md(pos[o + c.a] - pos[o + c.b]); return !(d === 1 || d === N - 1); }
    case 'same': return out(c.a) === out(c.b);
    case 'opp': return out(c.a) !== out(c.b);
    case 'nbrOpp': {
      const sa = pos[o + c.a];
      let ok = 0;
      for (let p = 0; p < N; p++) {
        if (p === c.a) continue;
        const d = md(pos[o + p] - sa);
        if ((d === 1 || d === N - 1) && out(p) !== out(c.a)) ok++;
      }
      return ok === 2;
    }
    case 'outLess': return pc(mask) < c.k;
    case 'outExact': return pc(mask) === c.k;
    case 'face': return out(c.a) === (c.out ? 1 : 0);
  }
  return false;
}

let SCRATCH: [Uint32Array, Uint32Array] | null = null;
// Counts the seatings and facings that satisfy every clue (person 0 is fixed at seat 0, so a turn of the table is not counted twice).
export function solveFacing(clues: FClue[], cap = 2): { count: number; sols: FSol[] } {
  if (clues.length === 0) return { count: TOTAL, sols: [] };
  const pos = posTable();
  if (!SCRATCH) SCRATCH = [new Uint32Array(TOTAL), new Uint32Array(TOTAL)];
  let cur = SCRATCH[0], nxt = SCRATCH[1];
  let len = 0;
  for (let i = 0; i < clues.length; i++) {
    const c = clues[i];
    let m = 0;
    if (i === 0) {
      for (let id = 0; id < TOTAL; id++) if (holds(c, pos, (id >> 8) * N, id & 255)) nxt[m++] = id;
    } else {
      for (let k = 0; k < len; k++) { const id = cur[k]; if (holds(c, pos, (id >> 8) * N, id & 255)) nxt[m++] = id; }
    }
    const t = cur; cur = nxt; nxt = t; len = m;
    if (len === 0) break;
  }
  const sols: FSol[] = [];
  for (let k = 0; k < Math.min(len, cap); k++) {
    const id = cur[k], o = (id >> 8) * N;
    sols.push({ pos: Array.from(pos.slice(o, o + N)), mask: id & 255 });
  }
  return { count: len, sols };
}

interface W { c: FClue; w: number }
function trueFClues(pos: number[], mask: number): W[] {
  const P = Uint8Array.from(pos);
  const out: W[] = [];
  const add = (c: FClue, w: number) => { if (holds(c, P, 0, mask)) out.push({ c, w }); };
  for (let a = 0; a < N; a++) {
    add({ t: 'nbrOpp', a }, 2);
    add({ t: 'face', a, out: true }, 0.4);
    add({ t: 'face', a, out: false }, 0.4);
    for (let b = 0; b < N; b++) {
      if (a === b) continue;
      for (let k = 1; k <= 3; k++) for (const side of ['L', 'R'] as const) add({ t: 'off', a, b, k, side }, 3);
      if (a < b) {
        for (let n = 1; n <= 3; n++) add({ t: 'between', a, b, n }, 3);
        add({ t: 'adj', a, b }, 0.8);
        add({ t: 'notAdj', a, b }, 0.5);
        add({ t: 'same', a, b }, 1.5);
        add({ t: 'opp', a, b }, 1.5);
      }
    }
  }
  const o = pc(mask);
  for (let k = 1; k <= o + 2; k++) add({ t: 'outLess', k }, 1);
  add({ t: 'outExact', k: o }, 0.8);
  return out;
}

function pickWeighted(list: W[], r: () => number): number {
  let total = 0;
  for (const x of list) total += x.w;
  let t = r() * total;
  for (let i = 0; i < list.length; i++) {
    t -= list[i].w;
    if (t <= 0) return i;
  }
  return list.length - 1;
}

function acceptableF(cl: FClue[]): boolean {
  const n = (t: string) => cl.filter((c) => c.t === t).length;
  return cl.length >= 6 && cl.length <= 12 && n('off') >= 1 && n('nbrOpp') <= 2 && n('face') <= 2
    && n('notAdj') <= 1 && n('adj') <= 1 && n('outLess') + n('outExact') <= 1;
}

export const FACING_STATS = { made: 0, greedyFail: 0, rejected: 0 };

let GREEDY: [Uint32Array, Uint32Array] | null = null;

// Starts from one clue that breaks the mirror symmetry, then keeps adding the most useful of a few random true clues.
function greedyFacing(first: FClue, pool: W[], r: () => number): FClue[] | null {
  const P = posTable();
  if (!GREEDY) GREEDY = [new Uint32Array(TOTAL), new Uint32Array(TOTAL)];
  let cur = GREEDY[0], nxt = GREEDY[1];
  let len = 0;
  for (let id = 0; id < TOTAL; id++) if (holds(first, P, (id >> 8) * N, id & 255)) cur[len++] = id;
  const chosen: FClue[] = [first];
  const left = pool.slice();
  let stuck = 0;
  while (len > 1) {
    if (chosen.length >= 12 || left.length === 0 || stuck > 30) return null;
    let best = -1, bestCount = len;
    for (let s = 0; s < 14; s++) {
      const i = pickWeighted(left, r);
      const c = left[i].c;
      let cnt = 0;
      for (let k = 0; k < len; k++) {
        const id = cur[k];
        if (holds(c, P, (id >> 8) * N, id & 255)) cnt++;
      }
      if (cnt < bestCount) { bestCount = cnt; best = i; }
    }
    if (best < 0) { stuck++; continue; }
    const c = left[best].c;
    let m = 0;
    for (let k = 0; k < len; k++) {
      const id = cur[k];
      if (holds(c, P, (id >> 8) * N, id & 255)) nxt[m++] = id;
    }
    const t = cur; cur = nxt; nxt = t; len = m;
    chosen.push(c);
    left.splice(best, 1);
  }
  return len === 1 ? chosen : null;
}

export function makeFacing(seed: string): FacingPuzzle | null {
  for (let attempt = 0; attempt < 12; attempt++) {
    const r = rng(seed + '#' + attempt);
    const raw = shuffle(Array.from({ length: N }, (_, i) => i), r);
    const pos = raw.map((x) => md(x - raw[0]));
    const outN = 1 + Math.floor(r() * 3);
    let mask = 0;
    for (const p of shuffle(Array.from({ length: N }, (_, i) => i), r).slice(0, outN)) mask |= 1 << p;
    const all = trueFClues(pos, mask);
    const isCount = (x: W) => x.c.t === 'outLess' || x.c.t === 'outExact';
    const breakers = all.filter(isCount);
    const pool = all.filter((x) => !isCount(x));
    if (breakers.length === 0) continue;
    const first = breakers[pickWeighted(breakers, r)].c;
    const chosen = greedyFacing(first, pool, r);
    if (!chosen) { FACING_STATS.greedyFail++; continue; }
    let kept = chosen.slice();
    for (const i of shuffle(chosen.map((_, k) => k), r)) {
      if (chosen[i] === first) continue;
      const trial = kept.filter((x) => x !== chosen[i]);
      if (solveFacing(trial, 2).count === 1) kept = trial;
    }
    if (!acceptableF(kept)) { FACING_STATS.rejected++; continue; }
    FACING_STATS.made++;
    const arrangement = new Array<number>(N).fill(0);
    pos.forEach((s, person) => { arrangement[s] = person; });
    return { n: N, names: Array.from({ length: N }, (_, i) => LETTERS[i]), clues: shuffle(kept, r), pos, mask, arrangement };
  }
  return null;
}

function fText(c: FClue, nm: string[]): string {
  switch (c.t) {
    case 'off': {
      const side = c.side === 'L' ? 'left' : 'right';
      return c.k === 1 ? nm[c.a] + ' sits immediately to the ' + side + ' of ' + nm[c.b] + '.' : nm[c.a] + ' sits ' + ORD[c.k] + ' to the ' + side + ' of ' + nm[c.b] + '.';
    }
    case 'between': return NUMW[c.n] + (c.n === 1 ? ' person sits' : ' persons sit') + ' between ' + nm[c.a] + ' and ' + nm[c.b] + '.';
    case 'adj': return nm[c.a] + ' and ' + nm[c.b] + ' sit adjacent to each other.';
    case 'notAdj': return nm[c.a] + ' and ' + nm[c.b] + ' do not sit adjacent to each other.';
    case 'same': return nm[c.a] + ' and ' + nm[c.b] + ' face the same direction.';
    case 'opp': return nm[c.a] + ' and ' + nm[c.b] + ' face opposite directions.';
    case 'nbrOpp': return 'Both the immediate neighbours of ' + nm[c.a] + ' face the direction opposite to that of ' + nm[c.a] + '.';
    case 'outLess': return 'Less than ' + NUMW[c.k].toLowerCase() + ' persons face outside.';
    case 'outExact': return 'Exactly ' + NUMW[c.k].toLowerCase() + (c.k === 1 ? ' person faces outside.' : ' persons face outside.');
    case 'face': return nm[c.a] + ' faces ' + (c.out ? 'outside' : 'inside') + '.';
  }
  return '';
}

export function facingStem(p: FacingPuzzle): string {
  const list = p.names.slice(0, -1).join(', ') + ' and ' + p.names[N - 1];
  return 'Eight persons ' + list + ' sit around a circular table, but not in the same order as given. Some of them face inside (towards the centre) and some face outside. '
    + p.clues.map((c) => fText(c, p.names)).join(' ');
}

export function stmtText(s: SStmt, nm: string[]): string {
  switch (s.k) {
    case 'face': return nm[s.a] + ' faces ' + (s.out ? 'outside' : 'inside');
    case 'same': return nm[s.a] + ' and ' + nm[s.b] + ' face the same direction';
    case 'opp': return nm[s.a] + ' and ' + nm[s.b] + ' face opposite directions';
    case 'across': return nm[s.a] + ' sits opposite to ' + nm[s.b];
    case 'adj': return nm[s.a] + ' and ' + nm[s.b] + ' sit adjacent to each other';
    default: return nm[s.a] + ' sits ' + (s.d === 1 ? 'immediately' : ORD[s.d]) + ' to the ' + (s.side === 'L' ? 'left' : 'right') + ' of ' + nm[s.b];
  }
}

export function stmtHolds(pos: number[], mask: number, s: SStmt): boolean {
  switch (s.k) {
    case 'face': return faceOut(mask, s.a) === s.out;
    case 'same': return faceOut(mask, s.a) === faceOut(mask, s.b);
    case 'opp': return faceOut(mask, s.a) !== faceOut(mask, s.b);
    case 'across': return md(pos[s.a] - pos[s.b]) === N / 2;
    case 'adj': { const d = md(pos[s.a] - pos[s.b]); return d === 1 || d === N - 1; }
    default: return pos[s.a] === md(pos[s.b] + (s.side === 'L' ? 1 : -1) * leftSign(mask, s.b) * s.d);
  }
}

const LABELS = ['Immediate left', 'Second to the left', 'Third to the left', 'Opposite', 'Third to the right', 'Second to the right', 'Immediate right'];

export function relLabelOf(pos: number[], mask: number, x: number, y: number): string {
  const d = md(pos[x] - pos[y]);
  if (d === N / 2) return 'Opposite';
  const cw = d < N / 2;
  const k = cw ? d : N - d;
  const left = (leftSign(mask, y) === 1) === cw;
  const side = left ? 'left' : 'right';
  return k === 1 ? 'Immediate ' + side : ORDC[k] + ' to the ' + side;
}

// Persons met going from y towards y's left, before reaching x.
export function betweenFromLeft(pos: number[], mask: number, x: number, y: number): number {
  const d = leftSign(mask, y) === 1 ? md(pos[x] - pos[y]) : md(pos[y] - pos[x]);
  return d - 1;
}

export function neighbourOf(pos: number[], mask: number, x: number, side: 'L' | 'R'): number {
  const step = (side === 'L' ? 1 : -1) * leftSign(mask, x);
  return pos.indexOf(md(pos[x] + step));
}

export function facingQuestions(p: FacingPuzzle, seed: string): FacQ[] {
  const { names: nm, pos, mask, arrangement: arr } = p;
  const outStr = (x: number) => (faceOut(mask, x) ? 'outside' : 'inside');
  const order = 'Going clockwise from ' + nm[arr[0]] + ', the seats hold ' + arr.map((x) => nm[x] + ' (faces ' + outStr(x) + ')').join(', ')
    + '. A person who faces inside has the left hand on the clockwise side, and one who faces outside has it on the anticlockwise side. ';
  const build = (r: () => number, kind: string, args: number[], text: string, answer: string, wrong: string[], why: string): FacQ | null => {
    const pool = shuffle(Array.from(new Set(wrong.filter((w) => w !== answer))), r).slice(0, 4);
    if (pool.length < 4) return null;
    const options = shuffle([answer, ...pool], r);
    return { kind, args, text, options, correctIndex: options.indexOf(answer), explanation: order + why };
  };
  const two = (r: () => number): [number, number] | null => {
    const a = Math.floor(r() * N), b = Math.floor(r() * N);
    return a === b ? null : [a, b];
  };
  const makers: ((r: () => number) => FacQ | null)[] = [
    (r) => {
      const t = two(r); if (!t) return null;
      const [x, y] = t; const ans = relLabelOf(pos, mask, x, y);
      return build(r, 'pos', [x, y], 'What is the position of ' + nm[x] + ' with respect to ' + nm[y] + '?', ans, LABELS,
        nm[y] + ' faces ' + outStr(y) + ', and ' + nm[x] + ' sits ' + ans.toLowerCase() + ' of ' + nm[y] + '.');
    },
    (r) => {
      const inP: number[] = [], outP: number[] = [];
      for (let q = 0; q < N; q++) (faceOut(mask, q) ? outP : inP).push(q);
      if (outP.length < 1 || inP.length < 4) return null;
      const odd = shuffle(outP.slice(), r)[0];
      const group = shuffle(inP.slice(), r).slice(0, 4);
      return build(r, 'odd', [odd, ...group], 'Four of the following five persons are alike in a certain manner and form a group. Who among the following does not belong to the group?',
        nm[odd], group.map((g) => nm[g]), nm[odd] + ' faces outside, while ' + group.map((g) => nm[g]).join(', ') + ' all face inside.');
    },
    (r) => {
      const t = two(r); if (!t) return null;
      const [x, y] = t; const g = betweenFromLeft(pos, mask, x, y);
      return build(r, 'count', [x, y], 'How many persons sit between ' + nm[x] + ' and ' + nm[y] + ' when counted from the left of ' + nm[y] + '?',
        NUMW[g], [0, 1, 2, 3, 4, 5, 6].map((v) => NUMW[v]),
        nm[y] + ' faces ' + outStr(y) + ', so the left of ' + nm[y] + ' is the ' + (faceOut(mask, y) ? 'anticlockwise' : 'clockwise') + ' side. Counting from there, ' + g + ' persons come before ' + nm[x] + '.');
    },
    (r) => {
      const x = Math.floor(r() * N), left = r() < 0.5;
      const t = neighbourOf(pos, mask, x, left ? 'L' : 'R');
      return build(r, 'near', [x, left ? 0 : 1], 'Who sits immediate ' + (left ? 'left' : 'right') + ' of ' + nm[x] + '?', nm[t],
        nm.filter((_, i) => i !== t && i !== x), nm[x] + ' faces ' + outStr(x) + ', so ' + (left ? 'left' : 'right') + ' of ' + nm[x] + ' is ' + nm[t] + '.');
    },
    (r) => {
      const mk = (): SStmt => {
        const k = Math.floor(r() * 6), a = Math.floor(r() * N);
        let b = Math.floor(r() * N);
        while (b === a) b = Math.floor(r() * N);
        switch (k) {
          case 0: return { k: 'face', a, out: r() < 0.5 };
          case 1: return { k: 'same', a, b };
          case 2: return { k: 'opp', a, b };
          case 3: return { k: 'across', a, b };
          case 4: return { k: 'nbr', a, b, d: 1 + Math.floor(r() * 3), side: r() < 0.5 ? 'L' : 'R' };
          default: return { k: 'adj', a, b };
        }
      };
      const T: SStmt[] = [], F: SStmt[] = [];
      const seen = new Set<string>();
      for (let t = 0; t < 400 && (T.length < 1 || F.length < 4); t++) {
        const s = mk(), key = stmtText(s, nm);
        if (seen.has(key)) continue;
        seen.add(key);
        (stmtHolds(pos, mask, s) ? T : F).push(s);
      }
      if (T.length < 1 || F.length < 4) return null;
      const chosen = shuffle([T[0], ...F.slice(0, 4)], r);
      const idx = chosen.indexOf(T[0]);
      return {
        kind: 'stmt', args: [], stmts: chosen, text: 'Which of the following statements is correct?',
        options: chosen.map((s) => stmtText(s, nm)), correctIndex: idx,
        explanation: order + 'Only "' + stmtText(T[0], nm) + '" matches the seating. Each of the other statements contradicts it.',
      };
    },
  ];
  const out: FacQ[] = [];
  makers.forEach((mk, idx) => {
    for (let t = 0; t < 20; t++) { const q = mk(rng(seed + '#q' + idx + '.' + t)); if (q) { out.push(q); break; } }
  });
  return out;
}
