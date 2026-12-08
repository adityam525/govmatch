import { rng, shuffle } from '../random';
import type { OddQ } from './odd';

const NAMES = ['One', 'Two', 'Three', 'Four'];
export const MORE = 'More than four';

// Pairs of positions whose distance in the number equals the distance of their digits in the series 1 2 3 4 5 6 7 8 9.
export function pairMatches(d: number[]): { i: number; j: number; a: number; b: number }[] {
  const out: { i: number; j: number; a: number; b: number }[] = [];
  for (let i = 0; i < d.length; i++) {
    for (let j = i + 1; j < d.length; j++) if (Math.abs(d[i] - d[j]) === j - i) out.push({ i, j, a: d[i], b: d[j] });
  }
  return out;
}
export const pairClass = (n: number) => Math.min(n, 5);
export const pairLabel = (n: number) => (n >= 5 ? MORE : NAMES[n - 1]);
const valueKey = (a: number, b: number) => Math.min(a, b) + '-' + Math.max(a, b);

export function digitPairQ(seed: string): OddQ | null {
  const want = 1 + Math.floor(rng(seed + '#class')() * 5);
  for (let attempt = 0; attempt < 3000; attempt++) {
    const r = rng(seed + '#' + attempt);
    const d = Array.from({ length: 7 }, () => 1 + Math.floor(r() * 9));
    const m = pairMatches(d);
    if (pairClass(m.length) !== want) continue;
    // Counting by position and counting by pair of digit values must agree, or the question is arguable.
    if (new Set(m.map((p) => valueKey(p.a, p.b))).size !== m.length) continue;
    const options = [...shuffle(NAMES.slice(), r), MORE];
    const label = pairLabel(m.length);
    return {
      text: "In the number '" + d.join('') + "', how many pairs of digits have the same number of digits between them in the number as they have between them in the series 1 2 3 4 5 6 7 8 9 (counted in either direction)?",
      options, correctIndex: options.indexOf(label),
      explanation: 'A pair counts when the distance between its two places in the number equals the difference between the two digits. The pairs are: '
        + m.map((p) => p.a + ' and ' + p.b + ' (places ' + (p.i + 1) + ' and ' + (p.j + 1) + ': ' + (p.j - p.i - 1) + ' digits between them in the number and ' + (Math.abs(p.a - p.b) - 1) + ' in the series)').join('; ')
        + '. That makes ' + m.length + (m.length >= 5 ? ' pairs, which is more than four.' : m.length === 1 ? ' pair.' : ' pairs.'),
    };
  }
  return null;
}

// Digits in odd places (counting from the left) go down by 1, digits in even places go up by 1.
export function transformNumber(s: string): string {
  return s.split('').map((c, i) => String(Number(c) + (i % 2 === 0 ? -1 : 1))).join('');
}
export function onceDigits(s: string): string[] {
  const n: Record<string, number> = {};
  for (const c of s) n[c] = (n[c] ?? 0) + 1;
  return Object.keys(n).filter((k) => n[k] === 1).sort();
}
export function listDigits(a: string[]): string {
  return a.length === 1 ? a[0] : a.length === 2 ? a[0] + ' and ' + a[1] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}

export function digitChangeQ(seed: string): OddQ | null {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const r = rng(seed + '#' + attempt);
    // Odd places hold 1 to 9 (so they can go down), even places hold 0 to 8 (so they can go up).
    const src = Array.from({ length: 9 }, (_, i) => (i % 2 === 0 ? 1 + Math.floor(r() * 9) : Math.floor(r() * 9))).join('');
    const out = transformNumber(src);
    const once = onceDigits(out);
    const distinct = Array.from(new Set(out.split(''))).sort();
    if (once.length < 1 || once.length > 3 || distinct.length < 4) continue;
    const subs: string[][] = [];
    const go = (start: number, cur: string[]) => {
      if (cur.length >= 1) subs.push(cur.slice());
      if (cur.length === 3) return;
      for (let i = start; i < distinct.length; i++) { cur.push(distinct[i]); go(i + 1, cur); cur.pop(); }
    };
    go(0, []);
    const answer = listDigits(once);
    const wrong = shuffle(subs.map(listDigits).filter((x) => x !== answer), r).slice(0, 4);
    if (wrong.length < 4) continue;
    const options = shuffle([answer, ...wrong], r);
    const counts = distinct.map((k) => k + ' appears ' + out.split('').filter((c) => c === k).length + (out.split('').filter((c) => c === k).length === 1 ? ' time' : ' times')).join(', ');
    return {
      text: "In the number '" + src + "', every digit in an odd place (counting from the left) is decreased by 1 and every digit in an even place is increased by 1. In the new number formed, which digits appear only once?",
      options, correctIndex: options.indexOf(answer),
      explanation: 'Odd places go down by 1 and even places go up by 1, so ' + src + ' becomes ' + out + '. Counting the digits: ' + counts + '. Only ' + answer + (once.length === 1 ? ' appears' : ' appear') + ' once.',
    };
  }
  return null;
}
