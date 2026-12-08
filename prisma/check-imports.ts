import fs from 'fs';
import path from 'path';

const isFile = (p: string) => fs.existsSync(p) && fs.statSync(p).isFile();
const dirs = ['prisma', 'prisma/data'];
const files = dirs.flatMap((d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.ts')).map((f) => path.join(d, f)) : []));
const missing: string[] = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/from\s+'(\.{1,2}\/[^']+)'/g)) {
    const base = path.resolve(path.dirname(f), m[1]);
    const found = ['', '.ts', '.tsx', '.json', '/index.ts'].some((ext) => isFile(base + ext));
    if (!found) missing.push(f + ' imports ' + m[1]);
  }
}
missing.forEach((m) => console.log('FAIL  ' + m));
console.log(missing.length === 0 ? 'PASS  every relative import in prisma/ points at a file that exists (' + files.length + ' files checked)' : '\n' + missing.length + ' broken import(s).');
if (missing.length) process.exit(1);
