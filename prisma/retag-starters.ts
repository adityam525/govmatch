import 'dotenv/config';
import fs from 'fs';
import { prisma } from '../lib/prisma';
import { BASE_STARTERS } from './data/qb-starters';
import type { TemplateDef } from '../lib/qb/template';

type Level = 'EASY' | 'MEDIUM' | 'HARD';
// Add a slug here to overrule the rule for it, for example 'identity-x-plus-inverse': 'MEDIUM'.
const MANUAL: Record<string, Level> = { 'clock-angle': 'MEDIUM' };

const apply = process.argv.includes('--apply');
// How much work the solver does: arithmetic operations and function calls in the answer formula.
const work = (expr: string) => (expr.match(/[-+*\/^]|[a-z]+\(/g) ?? []).length;

function propose(ops: number, seconds: number): Level {
  if (ops >= 9 || seconds >= 90) return 'HARD';
  if (ops <= 3 && seconds <= 45) return 'EASY';
  return 'MEDIUM';
}

async function main() {
  const rows = BASE_STARTERS.map((st) => {
    const ops = work((st.def as unknown as TemplateDef).answer.expr);
    const to: Level = MANUAL[st.slug] ?? propose(ops, st.seconds);
    return { slug: st.slug, title: st.title, from: st.difficulty as Level, to, ops, seconds: st.seconds };
  });
  const tally = (pick: (r: (typeof rows)[number]) => Level) =>
    (['EASY', 'MEDIUM', 'HARD'] as Level[]).map((l) => l + ' ' + rows.filter((r) => pick(r) === l).length).join('   ');
  rows.filter((r) => r.from !== r.to).forEach((r) =>
    console.log(r.slug.padEnd(34) + (r.from + ' -> ' + r.to).padEnd(18) + String(r.ops).padStart(2) + ' steps, ' + String(r.seconds).padStart(3) + ' s'));
  console.log('\nBefore: ' + tally((r) => r.from));
  console.log('After:  ' + tally((r) => r.to));
  console.log(rows.filter((r) => r.from !== r.to).length + ' of ' + rows.length + ' templates change.');
  if (!apply) { console.log('Preview only. Re-run with --apply (it also overwrites any difficulty edited in Admin).'); return; }

  const body = rows.map((r) => "  '" + r.slug + "': '" + r.to + "',").join('\n');
  fs.writeFileSync('prisma/data/qb-levels.ts',
    '// Written by prisma/retag-starters.ts. Difficulty of the formula templates, by how much work the solver does.\n'
    + "export const LEVELS: Record<string, 'EASY' | 'MEDIUM' | 'HARD'> = {\n" + body + '\n};\n');
  let updated = 0, missing = 0;
  for (const r of rows) {
    const row = await prisma.qbTemplate.findFirst({ where: { OR: [{ slug: r.slug }, { title: r.title }] }, select: { id: true, difficulty: true } });
    if (!row) { missing++; continue; }
    if (row.difficulty !== r.to) { await prisma.qbTemplate.update({ where: { id: row.id }, data: { difficulty: r.to } }); updated++; }
  }
  console.log('Wrote prisma/data/qb-levels.ts. Database: ' + updated + ' updated, ' + missing + ' not found.');
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1); }).finally(() => prisma.$disconnect());
