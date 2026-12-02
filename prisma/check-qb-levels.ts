import { BASE_STARTERS, STARTERS } from './data/qb-starters';
import { LEVELS } from './data/qb-levels';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };
const slugs = new Set(BASE_STARTERS.map((s) => s.slug));

check('every slug in the levels file is a real template', Object.keys(LEVELS).every((k) => slugs.has(k)));
check('every level is EASY, MEDIUM or HARD', Object.values(LEVELS).every((v) => v === 'EASY' || v === 'MEDIUM' || v === 'HARD'));
check('the starters carry the tagged level', STARTERS.every((s) => !LEVELS[s.slug] || s.difficulty === LEVELS[s.slug]));
check('there are as many starters as before', STARTERS.length === BASE_STARTERS.length && STARTERS.length >= 98);

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
