import { FEATURES, enabledFeatures, visibleItems } from '../lib/features';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

check('nothing is on by default', enabledFeatures(undefined).size === 0 && enabledFeatures('').size === 0);
check('a listed feature is on', enabledFeatures('syllabus').has('syllabus'));
check('several names with spaces are handled', (() => { const s = enabledFeatures(' previousYearPapers , syllabus '); return s.has('previousYearPapers') && s.has('syllabus'); })());
check('unknown names are ignored', enabledFeatures('nonsense,syllabus').size === 1);
check('items without a feature always show', visibleItems([{ a: 1 }, { a: 2, feature: 'syllabus' as const }], new Set()).length === 1);
check('an item shows once its feature is on', visibleItems([{ a: 2, feature: 'syllabus' as const }], enabledFeatures('syllabus')).length === 1);
check('each feature name is listed once', new Set(FEATURES).size === FEATURES.length);

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
