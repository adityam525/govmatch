import fs from 'fs';
import { familyQuestions, familyStem, makeFamily } from '../lib/qb/puzzle/family';
import { validateFixed } from '../lib/qb/fixed';

// Usage: npx tsx prisma/gen-family.ts <how many puzzles> [first index]. Each puzzle gives three questions.
const count = Number(process.argv[2]);
const start = Number(process.argv[3] ?? 0);
if (!(count >= 1)) { console.error('Usage: npx tsx prisma/gen-family.ts <how many puzzles> [first index]'); process.exit(1); }
const items: Record<string, unknown>[] = [];
let skipped = 0;
for (let i = start; i < start + count; i++) {
  const p = makeFamily('family-' + i);
  if (!p) { skipped++; continue; }
  const stem = familyStem(p);
  for (const q of familyQuestions(p, 'family-' + i)) {
    const text = stem + ' ' + q.text;
    if (validateFixed({ text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation }).length) { skipped++; continue; }
    items.push({ chapter: 'Relations and Direction', topic: 'Blood relations', difficulty: 'HARD', seconds: 90, text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation, source: 'generated family, answers settled over every family shape' });
  }
}
fs.mkdirSync('docs/question-batches', { recursive: true });
const file = 'docs/question-batches/gen-family-' + start + '-' + (start + count - 1) + '.json';
fs.writeFileSync(file, JSON.stringify(items, null, 1));
console.log(items.length + ' questions written to ' + file + ' (' + skipped + ' skipped).');
