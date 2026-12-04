import fs from 'fs';
import { validateFixed } from '../lib/qb/fixed';

type Level = 'EASY' | 'MEDIUM' | 'HARD';
interface Q { text: string; options: string[]; correctIndex: number; explanation: string }
interface Base { chapter: string; topic: string; difficulty: Level; seconds?: number }
type SrcSet =
  | (Base & { kind: 'passage'; passage: string; questions: Q[] })
  | (Base & { kind: 'single'; question: Q })
  | (Base & { kind: 'jumble'; sentences: string[]; order: string; wrong: string[]; explanation: string })
  | (Base & { kind: 'error'; parts: string[]; answer: number; explanation: string });

// Usage: npx tsx prisma/build-english.ts <name>. Reads docs/question-batches/english-src/<name>.json and writes english-<name>.json for import-fixed.
const name = process.argv[2];
if (!name) { console.error('Usage: npx tsx prisma/build-english.ts <name>'); process.exit(1); }
const src = JSON.parse(fs.readFileSync('docs/question-batches/english-src/' + name + '.json', 'utf8')) as { sets: SrcSet[] };
const L = 'ABCDE';
const items: Record<string, unknown>[] = [];
const problems: string[] = [];

const push = (s: Base, text: string, options: string[], correctIndex: number, explanation: string, ordered: boolean) => {
  const bad = validateFixed({ text, options, correctIndex, explanation, ordered });
  if (bad.length) { problems.push(s.topic + ': ' + text.slice(0, 50) + ' -> ' + bad[0]); return; }
  items.push({
    chapter: s.chapter, topic: s.topic, difficulty: s.difficulty, seconds: s.seconds ?? 60, text, options, correctIndex, explanation,
    source: 'original, bank-exam style, not yet calibrated against a real paper', ...(ordered ? { ordered: true } : {}),
  });
};

for (const s of src.sets) {
  if (s.kind === 'passage') {
    if (s.passage.includes('\n\n')) problems.push('a passage contains a blank line, which would cut it short');
    s.questions.forEach((q) => push(s, s.passage + '\n\n' + q.text, q.options, q.correctIndex, q.explanation, false));
  } else if (s.kind === 'single') {
    push(s, s.question.text, s.question.options, s.question.correctIndex, s.question.explanation, false);
  } else if (s.kind === 'jumble') {
    const all = [s.order, ...s.wrong];
    const perm = (o: string) => o.length === 5 && o.split('').sort().join('') === L;
    if (s.sentences.length !== 5 || !all.every(perm) || new Set(all).size !== 5) { problems.push('jumble: bad order list near "' + s.sentences[0].slice(0, 30) + '"'); continue; }
    const stem = s.sentences.map((x, i) => L[i] + '. ' + x).join(' ');
    push(s, stem + '\n\nRearrange the five sentences into a meaningful paragraph. Which of the following is the correct order?', all, 0, s.explanation, false);
  } else if (s.kind === 'error') {
    if (s.parts.length !== 4 || !(s.answer >= 0 && s.answer <= 4)) { problems.push('error: bad parts or answer'); continue; }
    const text = 'Find the part of the sentence that has a grammatical error. If there is no error, choose No error. ' + s.parts.map((p, i) => '(' + 'abcd'[i] + ') ' + p).join(' ');
    push(s, text, [...s.parts, 'No error'], s.answer, s.explanation, true);
  }
}
problems.forEach((p) => console.log('PROBLEM ' + p));
if (problems.length) process.exit(1);
fs.writeFileSync('docs/question-batches/english-' + name + '.json', JSON.stringify(items, null, 1));
console.log(items.length + ' questions written to docs/question-batches/english-' + name + '.json');
