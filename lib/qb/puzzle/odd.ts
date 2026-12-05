import { rng } from '../random';

export interface OddQ { text: string; options: string[]; correctIndex: number; explanation: string }

// Five groups of three letters. Four move by the same two gaps, one moves by a different second gap.
export function oddLetters(seed: string): OddQ | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const r = rng(seed + '#' + attempt);
    const a = 1 + Math.floor(r() * 4), b = 1 + Math.floor(r() * 4), b2 = 1 + Math.floor(r() * 4);
    if (b2 === b) continue;
    const odd = Math.floor(r() * 5);
    const groups: string[] = [];
    for (let i = 0; i < 5; i++) {
      const g = i === odd ? b2 : b;
      const maxStart = 25 - a - Math.max(b, b2);
      const p = Math.floor(r() * (maxStart + 1));
      groups.push(String.fromCharCode(65 + p, 65 + p + a, 65 + p + a + g));
    }
    if (new Set(groups).size !== 5) continue;
    return {
      text: 'Find the odd one out.', options: groups, correctIndex: odd,
      explanation: 'In every group except ' + groups[odd] + ' the letters move ' + a + ' place' + (a > 1 ? 's' : '') + ' and then ' + b + ' place' + (b > 1 ? 's' : '')
        + '. In ' + groups[odd] + ' they move ' + a + ' and then ' + b2 + ', so ' + groups[odd] + ' is the odd one out.',
    };
  }
  return null;
}
