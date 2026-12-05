import fs from 'fs';
import { buildPaper, toImport } from '../lib/qb/paper';
import { normalizeImport } from '../lib/mock-test-json';
import { validateTest } from '../lib/mock-test';

// Usage: npx tsx prisma/build-paper.ts <seed> [--fast]   (--fast uses 8 people in the big puzzles)
const seed = process.argv[2];
if (!seed) { console.error('Usage: npx tsx prisma/build-paper.ts <seed> [--fast]'); process.exit(1); }
const started = Date.now();
const paper = buildPaper(seed, { size: process.argv.includes('--fast') ? 8 : 9 });
const file = toImport(paper, 'Practice paper ' + seed);
const n = normalizeImport(file);
if ('error' in n) { console.error('The importer refuses this file: ' + n.error + '\nCompare with SAMPLE_JSON and adjust toImport in lib/qb/paper.ts.'); process.exit(1); }
const v = validateTest(n.payload);
if ('error' in v) { console.error('The test checks refuse this file: ' + v.error); process.exit(1); }

fs.mkdirSync('docs/papers', { recursive: true });
fs.writeFileSync('docs/papers/' + seed + '.json', JSON.stringify(file, null, 1));
fs.writeFileSync('docs/papers/' + seed + '.manifest.json', JSON.stringify(paper.slots, null, 1));
const all = paper.sections.flatMap((s) => s.questions);
const dist = 'ABCDE'.split('').map((l, i) => l + ' ' + all.filter((q) => q.correctIndex === i).length).join(', ');
console.log('docs/papers/' + seed + '.json: ' + all.length + ' questions in ' + paper.sections.map((s) => s.name + ' ' + s.questions.length).join(', ') + ' (' + Math.round((Date.now() - started) / 1000) + ' s).');
console.log('Correct answers by letter: ' + dist + '.');
console.log('Stand-ins: ' + paper.slots.filter((s) => s.substitute).map((s) => s.id + ' (Q' + s.from + (s.to > s.from ? '-' + s.to : '') + ')').join(', '));
