import fs from 'fs';
import { digitChangeQ, digitPairQ } from '../lib/qb/puzzle/digits';
import { oddLetters, type OddQ } from '../lib/qb/puzzle/odd';
import { wordLetterQ } from '../lib/qb/puzzle/wordletter';
import { validateFixed } from '../lib/qb/fixed';

// Usage: npx tsx prisma/gen-digits.ts <pair|change|word|odd> <how many> [first index]
// Repeats are skipped: the same number, the same four letters, or the same source word more than twice.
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

function identity(q: OddQ): { key: string; group: string | null } {
  if (kind === 'word') {
    const m = q.text.match(/using the (.+?) letters from the left end of the word '([A-Z]+)'/);
    if (m) {
      const nums = (m[1].match(/\d+/g) ?? []).map(Number);
      return { key: 'w:' + nums.map((p) => m[2][p - 1]).sort().join(''), group: m[2] };
    }
  }
  if (kind === 'pair' || kind === 'change') {
    const num = q.text.match(/'(\d+)'/);
    if (num) return { key: 'n:' + num[1], group: null };
  }
  return { key: 't:' + q.text + '|' + [...q.options].sort().join(','), group: null };
}

const items: Record<string, unknown>[] = [];
const seen = new Set<string>();
const perSource = new Map<string, number>();
let skipped = 0, tries = 0;
for (let i = start; items.length < count && tries < count * 40; i++, tries++) {
  const q = k.make(kind + '-' + i);
  if (!q || validateFixed({ text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation }).length) { skipped++; continue; }
  const id = identity(q);
  if (seen.has(id.key) || (id.group !== null && (perSource.get(id.group) ?? 0) >= 2)) { skipped++; continue; }
  seen.add(id.key);
  if (id.group !== null) perSource.set(id.group, (perSource.get(id.group) ?? 0) + 1);
  items.push({ chapter: 'Verbal Reasoning', topic: k.topic, difficulty: k.level, seconds: 60, text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation, source: 'generated, answer recomputed separately', ...(k.ordered ? { ordered: true } : {}) });
}
fs.mkdirSync('docs/question-batches', { recursive: true });
const file = 'docs/question-batches/gen-digits-' + kind + '-' + start + '-' + (start + count - 1) + '.json';
fs.writeFileSync(file, JSON.stringify(items, null, 1));
console.log(items.length + ' questions written to ' + file + ' (' + skipped + ' skipped as repeats or invalid).');
