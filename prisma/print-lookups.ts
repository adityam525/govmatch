import 'dotenv/config';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { prisma } from '../lib/prisma';

// Read-only. Writes the lists the job importer accepts to ~/Desktop/importer-lookups.txt, to paste into the agent prompt.
async function main() {
  const [orgs, states, quals, branches, roles] = await Promise.all([
    prisma.organization.findMany({ select: { name: true, shortName: true }, orderBy: { name: 'asc' } }),
    prisma.state.findMany({ select: { name: true, code: true }, orderBy: { name: 'asc' } }),
    prisma.qualification.findMany({ select: { id: true, name: true, level: true }, orderBy: { name: 'asc' } }),
    prisma.branch.findMany({ select: { name: true, qualificationId: true }, orderBy: { name: 'asc' } }),
    prisma.role.findMany({ select: { name: true }, orderBy: { name: 'asc' } }),
  ]);
  const qname = new Map(quals.map((q) => [q.id, q.name]));
  const byQual = new Map<string, string[]>();
  for (const b of branches) {
    const key = (b.qualificationId ? qname.get(b.qualificationId) : undefined) ?? '(any qualification)';
    byQual.set(key, [...(byQual.get(key) ?? []), b.name]);
  }
  const lines = [
    'ORGANISATIONS (short name = full name)', ...orgs.map((o) => (o.shortName ? o.shortName + ' = ' + o.name : o.name)),
    '', 'STATES (name, code)', ...states.map((s) => s.name + ' (' + s.code + ')'),
    '', 'QUALIFICATIONS AND THEIR BRANCHES', ...quals.map((q) => q.name + ' [level ' + q.level + ']: ' + (byQual.get(q.name) ?? []).join(', ')),
    '', 'ROLES', ...roles.map((r) => r.name),
  ];
  const file = path.join(os.homedir(), 'Desktop', 'importer-lookups.txt');
  fs.writeFileSync(file, lines.join('\n') + '\n');
  console.log('Wrote ' + file + ': ' + orgs.length + ' organisations, ' + states.length + ' states, ' + quals.length + ' qualifications, ' + roles.length + ' roles.');
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
