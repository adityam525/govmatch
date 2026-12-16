// Usage: BASE=https://your-domain npx tsx prisma/audit-seo.ts
// To test a production build on your machine: npm run build && npm start, then BASE=http://localhost:3000 npx tsx prisma/audit-seo.ts
// Reads pages the way a search engine does and reports what is missing. It changes nothing.
const BASE = (process.env.BASE ?? 'http://localhost:3000').replace(/\/+$/, '');
const UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

let fails = 0;
let warns = 0;
function say(level: 'FAIL' | 'WARN' | 'ok', where: string, text: string) {
  if (level === 'FAIL') fails++;
  if (level === 'WARN') warns++;
  console.log(level.padEnd(5) + ' ' + where.padEnd(34) + ' ' + text);
}

interface Got { status: number; headers: Headers; body: string }
async function get(path: string, method: 'GET' | 'HEAD' = 'GET'): Promise<Got> {
  const res = await fetch(BASE + path, { method, redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  const body = method === 'GET' && res.status >= 200 && res.status < 300 ? await res.text() : '';
  return { status: res.status, headers: res.headers, body };
}

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i'));
  if (!m) return null;
  return m[1] !== undefined ? m[1] : (m[2] ?? '');
}
const tagsOf = (html: string, name: string): string[] => html.match(new RegExp('<' + name + '\\b[^>]*>', 'gi')) ?? [];
function metaContent(html: string, attrName: string, key: string): string | null {
  for (const t of tagsOf(html, 'meta')) {
    if ((attr(t, attrName) ?? '').toLowerCase() === key) return decode(attr(t, 'content') ?? '');
  }
  return null;
}

const titles = new Map<string, string>();
const descriptions = new Map<string, string>();

async function page(path: string, opts: { index: boolean; minWords?: number }) {
  const where = path.length > 34 ? path.slice(0, 33) + '~' : path;
  let r: Got;
  try { r = await get(path); } catch { say('FAIL', where, 'could not be fetched'); return; }
  if (r.status >= 300 && r.status < 400) { say(opts.index ? 'FAIL' : 'ok', where, 'redirects to ' + (r.headers.get('location') ?? '?')); return; }
  if (r.status !== 200) { say('FAIL', where, 'answers ' + r.status); return; }
  const html = r.body;
  const header = (r.headers.get('x-robots-tag') ?? '').toLowerCase();
  const robots = (metaContent(html, 'name', 'robots') ?? '').toLowerCase();
  const noindex = header.includes('noindex') || robots.includes('noindex');
  if (!opts.index) { say(noindex ? 'ok' : 'WARN', where, noindex ? 'kept out of search results, as intended' : 'is private but is not marked noindex'); return; }
  if (noindex) { say('FAIL', where, 'is blocked from indexing (' + (header ? 'header ' + header : 'meta ' + robots) + '). Vercel preview addresses always send noindex, so test the real domain'); return; }

  const bad: string[] = [];
  const meh: string[] = [];
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim());
  const description = (metaContent(html, 'name', 'description') ?? '').trim();
  if (!title) bad.push('no title');
  else if (title.length < 15 || title.length > 65) meh.push('title is ' + title.length + ' characters (aim for 15 to 65)');
  if (!description) bad.push('no meta description');
  else if (description.length < 70 || description.length > 165) meh.push('description is ' + description.length + ' characters (aim for 70 to 165)');

  const link = tagsOf(html, 'link').find((t) => (attr(t, 'rel') ?? '').toLowerCase() === 'canonical');
  const canonical = link ? attr(link, 'href') : null;
  if (!canonical) bad.push('no canonical link');
  else {
    let cp = '';
    try { cp = new URL(canonical, BASE).pathname.replace(/\/+$/, ''); } catch { cp = '?'; }
    if (!/^https?:\/\//i.test(canonical)) meh.push('canonical is not a full address');
    if (cp !== path.split('?')[0].replace(/\/+$/, '')) meh.push('canonical points to ' + canonical);
  }

  const missingOg = ['og:title', 'og:description', 'og:image'].filter((k) => !metaContent(html, 'property', k));
  if (missingOg.length) meh.push('missing ' + missingOg.join(', '));
  if (!metaContent(html, 'name', 'twitter:card')) meh.push('missing twitter:card');
  const h1 = (html.match(/<h1\b/gi) ?? []).length;
  if (h1 === 0) bad.push('no h1'); else if (h1 > 1) meh.push(h1 + ' h1 headings');
  const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] ?? '';
  if (!attr(htmlTag, 'lang')) bad.push('no lang on the html tag');

  const types: string[] = [];
  for (const m of Array.from(html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi))) {
    try {
      const data = JSON.parse(m[1]);
      for (const item of Array.isArray(data) ? data : [data]) types.push(String((item as { '@type'?: unknown })['@type'] ?? '?'));
    } catch { bad.push('invalid JSON-LD'); }
  }
  const noAlt = tagsOf(html, 'img').filter((t) => attr(t, 'alt') === null).length;
  if (noAlt > 0) meh.push(noAlt + ' images without alt text');
  const words = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  if (opts.minWords && words < opts.minWords) meh.push('only ' + words + ' words of text');
  if (title && titles.has(title)) meh.push('same title as ' + titles.get(title)); else if (title) titles.set(title, path);
  if (description && descriptions.has(description)) meh.push('same description as ' + descriptions.get(description)); else if (description) descriptions.set(description, path);

  const facts = 'title ' + title.length + ', description ' + description.length + ', ' + h1 + ' h1, ' + words + ' words' + (types.length ? ', JSON-LD ' + types.join('/') : ', no JSON-LD');
  if (bad.length) say('FAIL', where, bad.concat(meh).join('; ') + ' [' + facts + ']');
  else if (meh.length) say('WARN', where, meh.join('; ') + ' [' + facts + ']');
  else say('ok', where, facts);
}

async function main() {
  try { await get('/'); } catch { console.error('Cannot reach ' + BASE + '. Is the site running?'); process.exit(1); }
  console.log('Checking ' + BASE + '\n');

  const robots = await get('/robots.txt');
  if (robots.status !== 200) say('WARN', '/robots.txt', 'answers ' + robots.status + ' (add app/robots.ts)');
  else {
    const txt = robots.body;
    if (!/^\s*sitemap:/im.test(txt)) say('WARN', '/robots.txt', 'has no Sitemap line');
    const blocksAll = txt.split(/\r?\n\s*\r?\n/).some((b) => /user-agent:\s*\*/i.test(b) && /^\s*disallow:\s*\/\s*$/im.test(b));
    say(blocksAll ? 'FAIL' : 'ok', '/robots.txt', blocksAll ? 'blocks the whole site' : 'does not block the site; ' + (txt.match(/^\s*disallow:.*$/gim) ?? []).length + ' disallow rule(s)');
  }

  let paths: string[] = [];
  const sm = await get('/sitemap.xml');
  if (sm.status !== 200) say('FAIL', '/sitemap.xml', 'answers ' + sm.status);
  else {
    const locs = Array.from(sm.body.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => decode(m[1].trim()));
    const dup = locs.length - new Set(locs).size;
    let host = '';
    try { host = new URL(locs[0]).host; } catch { host = ''; }
    paths = locs.map((l) => { try { return new URL(l).pathname; } catch { return l; } });
    say(locs.length ? 'ok' : 'FAIL', '/sitemap.xml', locs.length + ' addresses' + (dup ? ', ' + dup + ' duplicated' : ''));
    if (host && host !== new URL(BASE).host) say('WARN', '/sitemap.xml', 'lists ' + host + ', not the site tested (fine for a preview; on the real domain set NEXT_PUBLIC_SITE_URL)');
    const step = Math.max(1, Math.floor(paths.length / 30));
    const sample = paths.filter((_, i) => i % step === 0).slice(0, 30);
    const broken: string[] = [];
    for (const p of sample) {
      try { const g = await get(p, 'HEAD'); if (g.status !== 200) broken.push(p + ' -> ' + g.status); } catch { broken.push(p + ' -> unreachable'); }
    }
    say(broken.length ? 'FAIL' : 'ok', '/sitemap.xml', 'checked ' + sample.length + ' addresses' + (broken.length ? ': ' + broken.slice(0, 5).join(', ') : ', all answer 200'));
  }

  const fixed = ['/', '/jobs', '/blog', '/about', '/contact', '/study-zone', '/tools/typing-test', '/tools/photo-resizer', '/resources/gate-calculator'];
  for (const p of fixed) await page(p, { index: true, minWords: p === '/' ? 120 : 60 });
  for (const p of paths.filter((x) => x.startsWith('/jobs/')).slice(0, 3)) await page(p, { index: true, minWords: 150 });
  for (const p of paths.filter((x) => x.startsWith('/blog/')).slice(0, 2)) await page(p, { index: true, minWords: 150 });
  for (const p of ['/login', '/jobs?state=BR']) await page(p, { index: false });

  const missing = await get('/this-page-should-not-exist-' + Date.now());
  say(missing.status === 404 ? 'ok' : 'FAIL', '(a page that does not exist)', missing.status === 404 ? 'answers 404' : 'answers ' + missing.status + ' instead of 404');

  console.log('\n' + fails + ' failing, ' + warns + ' warnings.');
  process.exit(fails > 0 ? 1 : 0);
}
main();
