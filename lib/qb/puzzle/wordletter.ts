import fs from 'fs';
import { rng, shuffle } from '../random';
import { COMMON4, EXCLUDE } from './words4';
import type { OddQ } from './odd';

const DICT = '/usr/share/dict/words';
const SOURCES = ['HIERARCHY', 'TREASURE', 'PLATFORM', 'BIRTHDAY', 'CALENDAR', 'MOUNTAIN', 'PAINTING', 'STRENGTH', 'SHOULDER', 'KEYBOARD',
  'PRACTICE', 'ELEPHANT', 'CHAMPION', 'DISCOVER', 'LANGUAGE', 'HOSPITAL', 'COMPUTER', 'NOTEBOOK', 'SCHEDULE', 'PRESIDENT', 'DIRECTOR',
  'TRIANGLE', 'EXPLORER', 'CHILDREN', 'SENTENCE', 'PLEASURE', 'CAPTAIN', 'MERCHANT', 'FOOTBALL', 'SUNSHINE', 'GARDENER', 'HANDSOME'];

export const keyOf = (w: string) => w.split('').sort().join('');
let SYS: Set<string> | null = null;
export function systemFourLetter(): Set<string> {
  if (SYS) return SYS;
  if (!fs.existsSync(DICT)) throw new Error('The word-letter questions need the system word list at ' + DICT + ' to rule out other words.');
  const s = new Set<string>();
  for (const line of fs.readFileSync(DICT, 'utf8').split('\n')) { const w = line.trim(); if (/^[a-z]{4}$/.test(w)) s.add(w); }
  SYS = s;
  return s;
}

function index(words: Iterable<string>): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const w of words) { const k = keyOf(w); const a = m.get(k); if (a) a.push(w); else m.set(k, [w]); }
  return m;
}
let CI: Map<string, string[]> | null = null, SI: Map<string, string[]> | null = null;

let SYS3: Set<string> | null = null;
function systemThreeLetter(): Set<string> {
  if (SYS3) return SYS3;
  const s = new Set<string>();
  for (const line of fs.readFileSync(DICT, 'utf8').split('\n')) { const w = line.trim(); if (/^[a-z]{3}$/.test(w)) s.add(w); }
  SYS3 = s;
  return s;
}
function permsOf(s: string): string[] {
  if (s.length <= 1) return [s];
  const out = new Set<string>();
  for (let i = 0; i < s.length; i++) for (const p of permsOf(s.slice(0, i) + s.slice(i + 1))) out.add(s[i] + p);
  return Array.from(out);
}
const BLOCK = new Set(EXCLUDE.map(keyOf));
// A word made by adding s to a three-letter word, or d to a three-letter word ending in e, is real but the system list may lack it.
function inflected(letters: string): boolean {
  const s3 = systemThreeLetter();
  return permsOf(letters).some((p) => (p.endsWith('s') && s3.has(p.slice(0, 3))) || (p.endsWith('d') && p[2] === 'e' && s3.has(p.slice(0, 3))));
}
const VOWELS = /[aeiouy]/;

export type Kind = 'Z' | 'X' | 'one' | 'skip';
// Z: two or more common words. one: exactly one common word, no other word, no plural or past form. X: no vowel and no y, so no word is possible.
export function classify(letters: string): { kind: Kind; words: string[] } {
  const lw = letters.toLowerCase();
  CI = CI ?? index(COMMON4);
  SI = SI ?? index(systemFourLetter());
  const k = keyOf(lw);
  const C = CI.get(k) ?? [], S = SI.get(k) ?? [];
  if (C.length >= 2) return { kind: 'Z', words: C };
  if (BLOCK.has(k)) return { kind: 'skip', words: C };
  if (C.length === 1) return S.every((w) => w === C[0]) && !inflected(lw) ? { kind: 'one', words: C } : { kind: 'skip', words: C };
  return !VOWELS.test(lw) && S.length === 0 ? { kind: 'X', words: [] } : { kind: 'skip', words: [] };
}

function combos(n: number, k: number): number[][] {
  const out: number[][] = [];
  const go = (start: number, cur: number[]) => {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let i = start; i < n; i++) { cur.push(i); go(i + 1, cur); cur.pop(); }
  };
  go(0, []);
  return out;
}
export const ordinal = (n: number) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

export interface Cand { source: string; pos: number[]; letters: string; kind: Kind; words: string[] }
let CANDS: Cand[] | null = null;
export function candidates(): Cand[] {
  if (CANDS) return CANDS;
  const out: Cand[] = [];
  for (const source of SOURCES) {
    for (const pos of combos(source.length, 4)) {
      const letters = pos.map((i) => source[i]).join('');
      if (/[XZ]/.test(letters)) continue;
      const c = classify(letters);
      if (c.kind !== 'skip') out.push({ source, pos, letters, kind: c.kind, words: c.words });
    }
  }
  CANDS = out;
  return out;
}

export function wordLetterQ(seed: string): OddQ | null {
  const all = candidates();
  const r = rng(seed + '#w');
  const roll = r();
  const want: Kind = roll < 0.35 ? 'Z' : roll < 0.65 ? 'X' : 'one';
  let pool = all.filter((c) => c.kind === want);
  if (pool.length === 0) pool = all;
  if (pool.length === 0) return null;
  const c = pool[Math.floor(r() * pool.length)];
  const ans = c.kind === 'Z' ? 'Z' : c.kind === 'X' ? 'X' : c.words[0][1].toUpperCase();
  const letterPool = shuffle(Array.from(new Set(c.letters.split(''))).filter((x) => x !== 'X' && x !== 'Z' && x !== ans), r);
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWY'.split('').filter((x) => !letterPool.includes(x) && x !== ans);
  for (const x of shuffle(abc, r)) { if (letterPool.length >= 3) break; letterPool.push(x); }
  const isLetter = ans !== 'Z' && ans !== 'X';
  const options = shuffle(['Z', 'X', ...(isLetter ? [ans] : []), ...letterPool.slice(0, isLetter ? 2 : 3)], r);
  const ords = c.pos.map((p) => ordinal(p + 1));
  const given = c.letters.split('').join(', ');
  const why = c.kind === 'Z'
    ? 'Rearranged, the letters make more than one word (' + c.words.slice(0, 4).map((w) => w.toUpperCase()).join(', ') + '), so the answer is Z.'
    : c.kind === 'X' ? 'No arrangement of these letters makes a common English word, so the answer is X.'
    : 'The only word these letters make is ' + c.words[0].toUpperCase() + ', and its second letter is ' + ans + '.';
  return {
    text: 'If we form a four-letter meaningful word using the ' + ords.slice(0, -1).join(', ') + ' and ' + ords[ords.length - 1] + " letters from the left end of the word '" + c.source
      + "', then what would be the second letter from the left end of that meaningful word? If no meaningful word can be formed, mark the answer as X. If more than one meaningful word can be formed, mark the answer as Z.",
    options, correctIndex: options.indexOf(ans),
    explanation: 'The ' + ords.join(', ') + ' letters of ' + c.source + ' are ' + given + '. ' + why,
  };
}
