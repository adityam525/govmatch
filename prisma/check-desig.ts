import { DESIGS, desigQuestions, desigStem, makeDesig, solveDesig, type DClue } from '../lib/qb/puzzle/desig';
import { allPerms } from '../lib/qb/puzzle/linear';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

const perms: number[][] = (() => { const F = allPerms(7); const out: number[][] = []; for (let o = 0; o < F.length; o += 7) out.push(Array.from(F.slice(o, o + 7))); return out; })();
const PERSON = new Set(['pOff', 'pBet', 'pSen', 'pNot']);
const key = (s: { pa: number[]; pb: number[] }) => s.pa.join('') + '/' + s.pb.join('');

// A second, separate reading of each clue, straight from its meaning.
function meaning(c: DClue, a: number[], b: number[]): boolean {
  switch (c.t) {
    case 'pOff': return a[c.a] - a[c.b] === c.d;
    case 'pBet': return Math.abs(a[c.a] - a[c.b]) - 1 === c.n;
    case 'pSen': return a[c.a] < c.D;
    case 'pNot': return a[c.a] !== c.D;
    case 'iOff': return b[c.x] - b[c.y] === c.d;
    case 'iBet': return Math.abs(b[c.x] - b[c.y]) - 1 === c.n;
    case 'iNot': return b[c.x] !== c.D;
    case 'jOff': return a[c.a] - b[c.x] === c.d;
    case 'jBet': return Math.abs(a[c.a] - b[c.x]) - 1 === c.n;
    case 'jNot': return a[c.a] !== b[c.x];
    case 'jMir': return a[c.a] === 6 - b[c.x];
    case 'jLike': return a[c.a] === b[c.x];
  }
}
function brute(clues: DClue[]): { pa: number[]; pb: number[] }[] {
  const pc = clues.filter((c) => PERSON.has(c.t)), rest = clues.filter((c) => !PERSON.has(c.t));
  const out: { pa: number[]; pb: number[] }[] = [];
  for (const a of perms) {
    if (!pc.every((c) => meaning(c, a, a))) continue;
    for (const b of perms) {
      let good = true;
      for (let k = 0; k < rest.length; k++) if (!meaning(rest[k], a, b)) { good = false; break; }
      if (good) out.push({ pa: a, pb: b });
    }
  }
  return out;
}

// The designation and item puzzle of a real exam paper (K L M N O P Q = 0..6; pencil fruit rubber paper color cutlery brush = 0..6)
const [K, L, M, N, O, P, Q] = [0, 1, 2, 3, 4, 5, 6];
const [pencil, , rubber, paper, color, cutlery, brush] = [0, 1, 2, 3, 4, 5, 6];
const paperClues: DClue[] = [
  { t: 'jOff', a: P, x: paper, d: 4 },
  { t: 'pSen', a: K, D: 3 },
  { t: 'jNot', a: K, x: paper },
  { t: 'jNot', a: K, x: cutlery },
  { t: 'pBet', a: K, b: Q, n: 2 },
  { t: 'jMir', a: Q, x: pencil },
  { t: 'jOff', a: M, x: cutlery, d: 1 },
  { t: 'pNot', a: M, D: 6 },
  { t: 'jBet', a: N, x: brush, n: 2 },
  { t: 'jOff', a: O, x: color, d: -1 },
  { t: 'iNot', x: rubber, D: 0 },
];
const A = '0521463/3062514', B = '0421563/3052614';
const bruteKeys = brute(paperClues).map(key).sort();
check('the printed exam clues have exactly two solutions (a clue was probably lost from the memory-based paper)', JSON.stringify(bruteKeys) === JSON.stringify([A, B].sort()));
const libP = solveDesig(paperClues, 5);
check('the solver finds the same two solutions', libP.count === 2 && JSON.stringify(libP.sols.map(key).sort()) === JSON.stringify([A, B].sort()));
const sa = { pa: [0, 5, 2, 1, 4, 6, 3], pb: [3, 0, 6, 2, 5, 1, 4] };
const itemNames = ['pencil', 'fruit', 'rubber', 'paper', 'color', 'cutlery', 'brush'];
check('exam answers hold in solution one: L is Manager, the CEO likes fruit, M likes paper, four are senior to O', DESIGS[sa.pa[L]] === 'Manager' && itemNames[sa.pb.indexOf(0)] === 'fruit' && sa.pb[paper] === sa.pa[M] && sa.pa[O] === 4);
check('exam answer: the person three designations senior to the one who likes color is M', sa.pa.indexOf(sa.pb[color] - 3) === M);
check('in the second solution L is the AGM, so the printed clues alone cannot fix it', DESIGS[[0, 4, 2, 1, 5, 6, 3][L]] === 'AGM');

// Generated puzzles
let ok = true, msg = '', longest = 0;
const NUMS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
for (let i = 0; i < 3 && ok; i++) {
  const p = makeDesig('check-desig-' + i);
  if (!p) { ok = false; msg = 'a puzzle could not be made'; break; }
  if (p.clues.length < 8 || p.clues.length > 13) { ok = false; msg = 'clue count ' + p.clues.length; break; }
  const sols = brute(p.clues);
  if (sols.length !== 1) { ok = false; msg = sols.length + ' solutions by brute force'; break; }
  if (key(sols[0]) !== key({ pa: p.pa, pb: p.pb })) { ok = false; msg = 'the unique solution is not the hidden one'; break; }
  if (solveDesig(p.clues, 2).count !== 1) { ok = false; msg = 'the solver and brute force disagree'; break; }
  for (let k = 0; k < p.clues.length && ok; k++) if (solveDesig(p.clues.filter((_, j) => j !== k), 2).count === 1) { ok = false; msg = 'a clue is not needed'; }
  if (!ok) break;
  const { pa, pb } = sols[0];
  const stem = desigStem(p);
  if (!p.names.every((n) => stem.includes(n)) || !DESIGS.every((d) => stem.includes(d)) || !p.items.every((x) => stem.includes(x))) { ok = false; msg = 'the setup misses a name, designation or item'; break; }
  const qs = desigQuestions(p, 'q' + i);
  if (qs.length !== 5) { ok = false; msg = 'only ' + qs.length + ' questions'; break; }
  const truth = (opt: string): boolean => {
    const [l, r] = opt.split(' - ');
    const D = DESIGS.indexOf(l);
    if (D >= 0) { const ni = p.names.indexOf(r); return ni >= 0 ? pa[ni] === D : pb[p.items.indexOf(r)] === D; }
    return pa[p.names.indexOf(l)] === pb[p.items.indexOf(r)];
  };
  for (const q of qs) {
    longest = Math.max(longest, stem.length + 2 + q.text.length);
    if (q.options.length !== 5 || new Set(q.options).size !== 5) { ok = false; msg = q.kind + ': options are not five different ones'; break; }
    const marked = q.options[q.correctIndex];
    let want = '';
    if (q.kind === 'des') want = DESIGS[pa[q.args[0]]];
    else if (q.kind === 'liker') want = p.items[pb.indexOf(q.args[0])];
    else if (q.kind === 'senior') want = p.names[pa.indexOf(pb[q.args[0]] - q.args[1])];
    else if (q.kind === 'count') want = NUMS[pa[q.args[0]]];
    else if (q.kind === 'combo') { if (q.options.filter(truth).length !== 1 || !truth(marked)) { ok = false; msg = 'combo: not exactly one true option'; break; } want = marked; }
    if (marked !== want) { ok = false; msg = q.kind + ': marked "' + marked + '" but the arrangement gives "' + want + '"'; break; }
  }
}
check('3 generated puzzles are unique by brute force, minimal, and their questions are correct' + (msg ? ' (' + msg + ')' : ''), ok);
check('the same seed gives the same puzzle', JSON.stringify(makeDesig('check-det')) === JSON.stringify(makeDesig('check-det')));

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed. Longest question text: ' + longest + ' characters.');
if (failed > 0) process.exit(1);
