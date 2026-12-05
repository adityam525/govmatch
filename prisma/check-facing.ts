import { LETTERS, allPerms } from '../lib/qb/puzzle/linear';
import { NUMW } from '../lib/qb/puzzle/line';
import { FACING_STATS } from '../lib/qb/puzzle/facing';
import {
  betweenFromLeft, faceOut, facingQuestions, facingStem, makeFacing, neighbourOf, relLabelOf, solveFacing, stmtText,
  type FClue, type FacQ, type FacingPuzzle, type SStmt,
} from '../lib/qb/puzzle/facing';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

// A separate reading of every clue, straight from the seat order: seat[s] is the person in seat s.
function viaSeats(clues: FClue[], seat: number[], mask: number): boolean {
  const where = (x: number) => seat.indexOf(x);
  const at = (i: number) => seat[((i % 8) + 8) % 8];
  const inward = (x: number) => ((mask >> x) & 1) === 0;
  const leftStep = (x: number) => (inward(x) ? 1 : -1);
  for (const c of clues) {
    let ok = false;
    switch (c.t) {
      case 'off': ok = at(where(c.b) + (c.side === 'L' ? 1 : -1) * leftStep(c.b) * c.k) === c.a; break;
      case 'between': {
        const sa = where(c.a), sb = where(c.b);
        ok = ((sb - sa + 8) % 8) - 1 === c.n || ((sa - sb + 8) % 8) - 1 === c.n; break;
      }
      case 'adj': ok = at(where(c.a) + 1) === c.b || at(where(c.a) - 1) === c.b; break;
      case 'notAdj': ok = !(at(where(c.a) + 1) === c.b || at(where(c.a) - 1) === c.b); break;
      case 'same': ok = inward(c.a) === inward(c.b); break;
      case 'opp': ok = inward(c.a) !== inward(c.b); break;
      case 'nbrOpp': { const s = where(c.a); ok = inward(at(s + 1)) !== inward(c.a) && inward(at(s - 1)) !== inward(c.a); break; }
      case 'outLess': { let n = 0; for (let q = 0; q < 8; q++) if (!inward(q)) n++; ok = n < c.k; break; }
      case 'outExact': { let n = 0; for (let q = 0; q < 8; q++) if (!inward(q)) n++; ok = n === c.k; break; }
      case 'face': ok = inward(c.a) === !c.out; break;
    }
    if (!ok) return false;
  }
  return true;
}

function stmtViaSeats(s: SStmt, seat: number[], mask: number): boolean {
  const where = (x: number) => seat.indexOf(x);
  const at = (i: number) => seat[((i % 8) + 8) % 8];
  const inward = (x: number) => ((mask >> x) & 1) === 0;
  const leftStep = (x: number) => (inward(x) ? 1 : -1);
  switch (s.k) {
    case 'face': return inward(s.a) === !s.out;
    case 'same': return inward(s.a) === inward(s.b);
    case 'opp': return inward(s.a) !== inward(s.b);
    case 'across': return at(where(s.a) + 4) === s.b;
    case 'adj': return at(where(s.a) + 1) === s.b || at(where(s.a) - 1) === s.b;
    default: return at(where(s.b) + (s.side === 'L' ? 1 : -1) * leftStep(s.b) * s.d) === s.a;
  }
}

const allSeats: number[][] = (() => {
  const F7 = allPerms(7); const out: number[][] = [];
  for (let o = 0; o < F7.length; o += 7) { const s = [0]; for (let i = 0; i < 7; i++) s.push(F7[o + i] + 1); out.push(s); }
  return out;
})();
function brute(clues: FClue[]): { seat: number[]; mask: number }[] {
  const out: { seat: number[]; mask: number }[] = [];
  for (const seat of allSeats) for (let mask = 0; mask < 256; mask++) if (viaSeats(clues, seat, mask)) out.push({ seat, mask });
  return out;
}

// The facing puzzle of a real exam paper (A..H = 0..7), solved by hand: clockwise A B E C F H G D, with only A and C facing outside.
const [A, B, C, D, E, F, G, H] = [0, 1, 2, 3, 4, 5, 6, 7];
const paper: FClue[] = [
  { t: 'between', a: B, b: C, n: 1 },
  { t: 'off', a: H, b: C, k: 2, side: 'R' },
  { t: 'between', a: H, b: A, n: 2 },
  { t: 'off', a: D, b: A, k: 1, side: 'L' },
  { t: 'nbrOpp', a: A },
  { t: 'between', a: G, b: E, n: 3 },
  { t: 'same', a: G, b: B },
  { t: 'notAdj', a: G, b: B },
  { t: 'outLess', k: 3 },
];
const wantSeat = [0, 1, 4, 2, 5, 7, 6, 3];
const wantPos = [0, 1, 3, 7, 2, 4, 6, 5];
const wantMask = (1 << A) | (1 << C);
const bp = brute(paper);
check('the exam clues have exactly one solution by brute force', bp.length === 1);
check('and it is A B E C F H G D clockwise, with only A and C facing outside', bp.length === 1 && bp[0].seat.join() === wantSeat.join() && bp[0].mask === wantMask);
const sp = solveFacing(paper, 3);
check('the solver finds the same single solution', sp.count === 1 && sp.sols[0].pos.join() === wantPos.join() && sp.sols[0].mask === wantMask);
check('exam answer: B is third to the right of F', relLabelOf(wantPos, wantMask, B, F) === 'Third to the right');
check('exam answer: G sits immediate left of H', LETTERS[neighbourOf(wantPos, wantMask, H, 'L')] === 'G');
check('exam answer: two persons between E and D, counted from the left of D', betweenFromLeft(wantPos, wantMask, E, D) === 2);
check('exam answer: D faces inside', !faceOut(wantMask, D));
check('exam answer: C is the only one of C, H, G, D, B who faces outside', [C, H, G, D, B].filter((x) => faceOut(wantMask, x)).join() === String(C));

function verify(p: FacingPuzzle, q: FacQ): string {
  const seat = p.arrangement;
  const where = (x: number) => seat.indexOf(x);
  const at = (i: number) => seat[((i % 8) + 8) % 8];
  const inward = (x: number) => ((p.mask >> x) & 1) === 0;
  const leftStep = (x: number) => (inward(x) ? 1 : -1);
  const marked = q.options[q.correctIndex];
  if (q.kind === 'pos') {
    const [x, y] = q.args;
    const target = marked === 'Opposite' ? at(where(y) + 4)
      : at(where(y) + (marked.endsWith('left') ? 1 : -1) * leftStep(y) * (marked.startsWith('Immediate') ? 1 : marked.startsWith('Second') ? 2 : 3));
    return target === x ? '' : 'pos: "' + marked + '" does not reach ' + LETTERS[x];
  }
  if (q.kind === 'odd') {
    const odd = LETTERS.indexOf(marked);
    const rest = q.options.filter((o) => o !== marked).map((o) => LETTERS.indexOf(o));
    return rest.length === 4 && rest.every((x) => inward(x) === inward(rest[0])) && inward(odd) !== inward(rest[0]) ? '' : 'odd: the marked person is not the odd one';
  }
  if (q.kind === 'count') {
    const [x, y] = q.args; let s = where(y), g = 0;
    for (let i = 1; i < 8; i++) { s += leftStep(y); if (at(s) === x) break; g++; }
    return NUMW[g] === marked ? '' : 'count: marked ' + marked + ' but the walk gives ' + NUMW[g];
  }
  if (q.kind === 'near') {
    const [x, side] = q.args;
    return LETTERS[at(where(x) + (side === 0 ? 1 : -1) * leftStep(x))] === marked ? '' : 'near: wrong neighbour';
  }
  if (q.kind === 'stmt') {
    const st = q.stmts as SStmt[];
    const truth = st.map((s) => stmtViaSeats(s, seat, p.mask));
    if (!st.every((s, i) => stmtText(s, p.names) === q.options[i])) return 'stmt: option text does not match its statement';
    return truth.filter(Boolean).length === 1 && truth[q.correctIndex] ? '' : 'stmt: not exactly one true option';
  }
  return 'unknown question kind ' + q.kind;
}

let ok = true, msg = '', longest = 0;
const kinds = new Set<string>();
for (let i = 0; i < 2 && ok; i++) {
  const p = makeFacing('check-facing-' + i);
  if (!p) { ok = false; msg = 'a puzzle could not be made ' + JSON.stringify(FACING_STATS); break; }
  if (p.clues.length < 7 || p.clues.length > 12) { ok = false; msg = 'clue count ' + p.clues.length; break; }
  const sols = brute(p.clues);
  if (sols.length !== 1) { ok = false; msg = sols.length + ' solutions by brute force'; break; }
  if (sols[0].seat.join() !== p.arrangement.join() || sols[0].mask !== p.mask) { ok = false; msg = 'the unique solution is not the hidden one'; break; }
  if (solveFacing(p.clues, 2).count !== 1) { ok = false; msg = 'the solver and brute force disagree'; break; }
  for (let k = 0; k < p.clues.length && ok; k++) if (solveFacing(p.clues.filter((_, j) => j !== k), 2).count === 1) { ok = false; msg = 'a clue is not needed'; }
  if (!ok) break;
  const stem = facingStem(p);
  if (!p.names.every((n) => stem.includes(n))) { ok = false; msg = 'the setup misses a name'; break; }
  const qs = facingQuestions(p, 'q' + i);
  if (qs.length !== 5) { ok = false; msg = 'only ' + qs.length + ' questions'; break; }
  for (const q of qs) {
    kinds.add(q.kind);
    longest = Math.max(longest, stem.length + 2 + q.text.length);
    if (q.options.length !== 5 || new Set(q.options).size !== 5) { ok = false; msg = q.kind + ': options are not five different ones'; break; }
    if (q.explanation.length < 10 || q.explanation.length > 1200) { ok = false; msg = q.kind + ': explanation length ' + q.explanation.length; break; }
    const bad = verify(p, q);
    if (bad) { ok = false; msg = bad; break; }
  }
}
check('2 generated facing puzzles are unique by brute force, minimal, and every question is correct' + (msg ? ' (' + msg + ')' : ''), ok && kinds.size === 5);
check('the same seed gives the same puzzle', JSON.stringify(makeFacing('check-det')) === JSON.stringify(makeFacing('check-det')));

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed. Longest question text: ' + longest + ' characters.');
if (failed > 0) process.exit(1);
