import fs from 'fs';
import { digitChangeQ, digitPairQ } from '../lib/qb/puzzle/digits';
import { oddLetters, type OddQ } from '../lib/qb/puzzle/odd';
import { wordLetterQ } from '../lib/qb/puzzle/wordletter';
import { validateFixed } from '../lib/qb/fixed';

// Usage: npx tsx prisma/gen-digits.ts <pair|change|word|odd> <how many> [first index]
const kind = process.argv[2];
const count = Number(process.argv[3]);
const start = Number(process.argv[4] ?? 0);
const KINDS: Record<string, { make: (s: string) => OddQ | null; topic: string; level: string; ordered: boolean }> = {
  pair: { make: digitPairQ, topic: 'Letter and number arrangement', level: 'HARD', ordered: true },
  change: { make: digitChangeQ, topic: 'Letter and number arrangement', level: 'MEDIUM', ordered: false },
  word: { make: wordLetterQ, topic: 'Letter and number arrangement', level: 'MEDIUM', ordered: false },
  odd: { make: oddLetters, topic: 'Classification', level: 'MEDIUM', ordered: false },
};
if (!KINDS[kind] || !(count >= 1)) { console.error('Usage: npx tsx prisma/gen-digits.ts <pair|change|word|odd> <how many> [first index]'); process.exit(1); }
const k = KINDS[kind];
const items: Record<string, unknown>[] = [];
let skipped = 0;
for (let i = start; i < start + count; i++) {
  const q = k.make(kind + '-' + i);
  if (!q || validateFixed({ text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation }).length) { skipped++; continue; }
  items.push({ chapter: 'Verbal Reasoning', topic: k.topic, difficulty: k.level, seconds: 60, text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation, source: 'generated, answer recomputed separately', ...(k.ordered ? { ordered: true } : {}) });
}
fs.mkdirSync('docs/question-batches', { recursive: true });
const file = 'docs/question-batches/gen-digits-' + kind + '-' + start + '-' + (start + count - 1) + '.json';
fs.writeFileSync(file, JSON.stringify(items, null, 1));
console.log(items.length + ' questions written to ' + file + ' (' + skipped + ' skipped).');
