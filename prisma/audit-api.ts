import fs from 'fs';
import path from 'path';

// Usage: start the app (npm run dev), then: BASE=http://localhost:3000 npx tsx prisma/audit-api.ts
// It writes nothing. A protected route answers 401, 403 or a redirect. Anything else is listed for you to look at.
const BASE = process.env.BASE ?? 'http://localhost:3000';
const ID = 'audit-nonexistent-id';
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name === 'route.ts') out.push(p);
  }
  return out;
}
const urlOf = (file: string) => '/' + path.relative('app', path.dirname(file)).split(path.sep)
  .map((s) => (/^\[\.\.\..*\]$/.test(s) ? 'x' : /^\[.*\]$/.test(s) ? ID : s)).join('/');
const methodsOf = (src: string) => METHODS.filter((m) => new RegExp('export\\s+(async\\s+)?function\\s+' + m + '\\b').test(src));
const refused = (s: number) => s === 401 || s === 403 || (s >= 300 && s < 400);

async function main() {
  try { await fetch(BASE + '/', { redirect: 'manual', signal: AbortSignal.timeout(15000) }); }
  catch { console.error('Cannot reach ' + BASE + '. Start the app first.'); process.exit(1); }

  let ok = 0;
  const look: string[] = [];
  for (const f of walk('app/api').sort()) {
    const url = urlOf(f);
    const dynamic = url.includes(ID);
    const sensitive = (url.startsWith('/api/admin') && !url.startsWith('/api/admin-auth')) || url.startsWith('/api/users/');
    for (const m of methodsOf(fs.readFileSync(f, 'utf8'))) {
      const test = (dynamic && (m === 'PUT' || m === 'PATCH' || m === 'DELETE')) || (sensitive && m === 'GET');
      if (!test) continue;
      let status = 0;
      try {
        const res = await fetch(BASE + url, {
          method: m, redirect: 'manual',
          headers: { Origin: BASE, 'Content-Type': 'application/json' },
          body: m === 'GET' || m === 'DELETE' ? undefined : '{}',
          signal: AbortSignal.timeout(15000),
        });
        status = res.status;
      } catch { status = 0; }
      if (refused(status)) ok++; else look.push(m.padEnd(7) + url + '  ->  ' + status);
    }
  }
  console.log(ok + ' requests were refused, as they should be.');
  if (look.length) { console.log('\nLook at these (a route that is public on purpose is fine):'); look.forEach((l) => console.log('  ' + l)); process.exit(1); }
  console.log('Nothing to look at.');
}
main();
