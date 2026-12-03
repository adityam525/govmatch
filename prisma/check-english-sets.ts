import fs from 'fs';
import { validateFixed } from '../lib/qb/fixed';
import { splitStem } from '../lib/split-stem';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

const base = { options: ['one', 'two', 'three', 'four', 'five'], correctIndex: 1, explanation: 'This is the explanation used by the check.' };
check('a question under a passage may be long', validateFixed({ ...base, text: 'P'.repeat(1500) + '\n\nWhat is the main idea of the passage?' }).length === 0);
check('a passage over 3600 characters is refused', validateFixed({ ...base, text: 'P'.repeat(3700) + '\n\nWhat is the main idea of the passage?' }).length > 0);
check('a long text with no blank line is still refused', validateFixed({ ...base, text: 'P'.repeat(900) }).length > 0);
check('a long question under the passage is refused', validateFixed({ ...base, text: 'P'.repeat(1500) + '\n\n' + 'Q'.repeat(800) }).length > 0);
check('the setup panel splits a passage question', (() => { const s = splitStem('P'.repeat(500) + '\n\nWhich is right?'); return s.stem !== null && s.body === 'Which is right?'; })());

const dir = 'docs/question-batches';
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^english-.*\.json$/.test(f)) : [];
const items: any[] = [];
for (const f of files) items.push(...JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8')));
const everyText = (it: any) => [it.text, it.explanation, ...it.options].join(' ');
check('every English question passes the question checks', items.every((it) => validateFixed(it).length === 0));
check('every English question is plain ASCII, so a paste cannot damage it', items.every((it) => /^[\x20-\x7e\n]*$/.test(everyText(it))));
check('no two English questions are the same', new Set(items.map((it) => it.text + '|' + [...it.options].sort().join('|'))).size === items.length);
check('every error-spotting question ends with No error and keeps its order', items.filter((it) => it.topic === 'Error spotting').every((it) => it.ordered === true && it.options[4] === 'No error'));

// Run-together words usually mean a damaged paste. The list has false alarms, so it only warns.
const dictPath = '/usr/share/dict/words';
if (fs.existsSync(dictPath) && items.length) {
  const dict = new Set(fs.readFileSync(dictPath, 'utf8').split('\n').map((w) => w.trim().toLowerCase()).filter(Boolean));
  const known = (w: string): boolean => {
    if (w.length <= 3 || dict.has(w)) return true;
    const tries: string[] = [];
    for (const suf of ['s', 'es', 'd', 'ed', 'ing', 'ly', 'er', 'ers', 'ness', 'ment', 'ments', 'ful']) {
      if (!w.endsWith(suf)) continue;
      const b = w.slice(0, -suf.length);
      tries.push(b, b + 'e', b + 'y', b.slice(0, -1));
    }
    if (w.endsWith('ies')) tries.push(w.slice(0, -3) + 'y');
    return tries.some((t) => t.length > 2 && dict.has(t));
  };
  const unknown = new Set<string>();
  for (const it of items) for (const m of everyText(it).matchAll(/[A-Za-z]+/g)) { const w = m[0].toLowerCase(); if (!known(w)) unknown.add(w); }
  console.log('Words not in the dictionary (look for run-together words; names and rare words are false alarms): ' + (Array.from(unknown).sort().slice(0, 60).join(', ') || 'none') + '\n');
}

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed. ' + files.length + ' English batch file(s), ' + items.length + ' questions.');
if (failed > 0) process.exit(1);
