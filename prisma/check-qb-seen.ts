import { composeTest, type PoolTemplate } from '../lib/qb/compose';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

const fixedDef = (n: number) => ({ fixed: { text: 'Fixed question number ' + n + ' about a topic.', options: ['a' + n, 'b' + n, 'c' + n, 'd' + n], correctIndex: 0, explanation: 'Because it is number ' + n + '.' } });
const formula = { text: 'Double {a}.', variables: [{ name: 'a', kind: 'int' as const, min: 1, max: 20 }], derived: [], constraints: [], answer: { expr: 'a*2', decimals: 0 }, distractors: ['a', 'a+1', 'a+3'], explanation: 'Twice {a}.' };
const T = (id: string, def: unknown): PoolTemplate => ({ id, title: id, difficulty: 'MEDIUM', expectedSeconds: 60, def: def as never });
const fixed = [1, 2, 3, 4, 5, 6].map((n) => T('f' + n, fixedDef(n)));
const cfg = (count: number, seen: string[]) => ({ count, mix: { MEDIUM: 1 }, marks: 1, negativeMarks: 0.25, seed: 'seen-test', seenIds: new Set(seen) });
const ids = (r: ReturnType<typeof composeTest>) => (r.ok ? r.questions.map((q) => q.templateId).sort() : []);

check('unseen fixed questions are chosen first', JSON.stringify(ids(composeTest(fixed, cfg(3, ['f1', 'f2', 'f3'])))) === JSON.stringify(['f4', 'f5', 'f6']));
check('seen ones fill the set when more are needed', ids(composeTest(fixed, cfg(6, ['f1', 'f2', 'f3']))).length === 6);
check('a seen formula template is not held back', (() => { const r = composeTest([fixed[0], T('q1', formula)], cfg(1, ['f1', 'q1'])); return r.ok && r.questions[0].templateId === 'q1'; })());
check('without a seen list the set is still built', ids(composeTest(fixed, { ...cfg(3, []), seenIds: undefined })).length === 3);

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
