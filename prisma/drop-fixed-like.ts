import 'dotenv/config';
import { prisma } from '../lib/prisma';

// Deletes fixed questions (slug fx-) whose title starts with the given text, so one generated family can be regenerated.
const apply = process.argv.includes('--apply');
const prefix = process.argv.find((a, i) => i > 1 && !a.startsWith('--'));
async function main() {
  if (!prefix || prefix.length < 25) throw new Error('Usage: npx tsx prisma/drop-fixed-like.ts "the first 25 or more characters of the questions" [--apply]');
  const rows = await prisma.qbTemplate.findMany({ where: { slug: { startsWith: 'fx-' }, title: { startsWith: prefix } }, select: { id: true, title: true, published: true } });
  console.log((apply ? 'Deleting ' : 'Would delete ') + rows.length + ' questions (' + rows.filter((r) => r.published).length + ' published). First: ' + (rows[0]?.title ?? 'none'));
  if (apply && rows.length) await prisma.qbTemplate.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
  if (!apply) console.log('Preview only. Re-run with --apply.');
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1); }).finally(() => prisma.$disconnect());
