import { RULE_CATEGORIES } from './special-categories';
import type { RuleCheck, RuleResult } from './skill-rules';

// Minimum height and chest that differ by gender and category, as in police and forces recruitment.
// The most specific row for a candidate applies as a whole. A blank figure means no requirement for that group.

export type PhysicalGender = 'MALE' | 'FEMALE' | 'ANY';
export interface PhysicalRow { gender: PhysicalGender; category: string; minHeightCm: number | null; minChestCm: number | null; note: string | null; legacy?: boolean }
export interface PhysicalPost { minHeightCm?: number | null; minChestCm?: number | null; physicalRules?: unknown }
export interface PhysicalWho { gender?: string | null; category?: string | null; layer?: string | null; heightCm?: number | null; chestCm?: number | null }

type Gender2 = 'MALE' | 'FEMALE';
type State = 'yes' | 'no' | 'unknown';

const GENDERS: PhysicalGender[] = ['MALE', 'FEMALE', 'ANY'];
const GENDER_LABEL: Record<PhysicalGender, string> = { MALE: 'Male', FEMALE: 'Female', ANY: 'All' };
const GENDER_ORDER: Record<PhysicalGender, number> = { ANY: 0, MALE: 1, FEMALE: 2 };
const CODES: string[] = RULE_CATEGORIES.map((c) => c.code);
const CATEGORY_CODES = new Set<string>(CODES);
const REAL_CATEGORIES = CODES.filter((c) => c !== 'ANY');
const LABELS = new Map<string, string>(RULE_CATEGORIES.map((c): [string, string] => [c.code, c.label]));
const labelOf = (c: string) => LABELS.get(c) ?? c;

const blank = (v: unknown) => v === '' || v === null || v === undefined;
// null when empty, undefined when not a whole number in range
function whole(v: unknown, min: number, max: number): number | null | undefined {
  if (blank(v)) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

const rowName = (g: string, c: string) =>
  g === 'ANY' && c === 'ANY'
    ? 'all candidates'
    : [g !== 'ANY' ? GENDER_LABEL[g as PhysicalGender].toLowerCase() : '', c !== 'ANY' ? labelOf(c) : ''].filter(Boolean).join(', ');

export function parsePhysicalRows(raw: unknown): { rows: PhysicalRow[]; errors: string[] } {
  const rows: PhysicalRow[] = [];
  const errors: string[] = [];
  if (blank(raw)) return { rows, errors };
  if (!Array.isArray(raw)) return { rows, errors: ['physicalRules must be a list of rows.'] };
  raw.forEach((item, i) => {
    const n = i + 1;
    if (!item || typeof item !== 'object' || Array.isArray(item)) { errors.push('Row ' + n + ' of physicalRules must be an object.'); return; }
    const o = item as Record<string, unknown>;
    const gender = blank(o.gender) ? 'ANY' : String(o.gender).trim().toUpperCase();
    if (!(GENDERS as string[]).includes(gender)) { errors.push('Row ' + n + ': gender must be MALE, FEMALE or ANY.'); return; }
    const category = blank(o.category) ? 'ANY' : String(o.category).trim().toUpperCase();
    if (!CATEGORY_CODES.has(category)) { errors.push('Row ' + n + ': category must be one of ' + CODES.join(', ') + '.'); return; }
    const h = whole(o.minHeightCm, 100, 230);
    if (h === undefined) { errors.push('Row ' + n + ': minHeightCm must be a whole number from 100 to 230.'); return; }
    const c = whole(o.minChestCm, 50, 150);
    if (c === undefined) { errors.push('Row ' + n + ': minChestCm must be a whole number from 50 to 150.'); return; }
    const note = blank(o.note) ? null : String(o.note).trim().slice(0, 200) || null;
    if (h === null && c === null && !note) { errors.push('Row ' + n + ': give a height or a chest figure, or a note such as "No physical standard for women".'); return; }
    rows.push({ gender: gender as PhysicalGender, category, minHeightCm: h, minChestCm: c, note });
  });
  return { rows, errors };
}

// The old single fields count as the row for everyone.
export function physicalRowsOf(post: PhysicalPost): { rows: PhysicalRow[]; errors: string[] } {
  const parsed = parsePhysicalRows(post.physicalRules);
  const h = post.minHeightCm ?? null;
  const c = post.minChestCm ?? null;
  const base: PhysicalRow[] = h !== null || c !== null ? [{ gender: 'ANY', category: 'ANY', minHeightCm: h, minChestCm: c, note: null, legacy: true }] : [];
  return { rows: [...base, ...parsed.rows], errors: parsed.errors };
}

// Rows that leave a candidate with two competing standards, or that repeat a group.
export function rowConflicts(rows: PhysicalRow[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    const k = r.gender + '/' + r.category;
    if (seen.has(k)) out.push('Two rows are for ' + rowName(r.gender, r.category) + '. Keep one.');
    seen.add(k);
  }
  const has = (g: string, c: string) => rows.some((r) => r.gender === g && (r.category === c || (c === 'OBC_NCL' && r.category === 'OBC')));
  for (const g of ['MALE', 'FEMALE']) {
    if (!has(g, 'ANY')) continue;
    for (const c of REAL_CATEGORIES) {
      if (has('ANY', c) && !has(g, c)) {
        const gl = g.toLowerCase();
        out.push('A ' + gl + ' candidate in ' + labelOf(c) + ' matches both the ' + gl + ' row and the ' + labelOf(c) + ' row. Add a row for ' + gl + ', ' + labelOf(c) + '.');
      }
    }
  }
  return out;
}

// Everything the importer and the admin form need to refuse a bad set of rows.
export function validatePhysical(post: PhysicalPost): string[] {
  const { rows, errors } = physicalRowsOf(post);
  return [...errors, ...rowConflicts(rows)];
}

function winnerFor(rows: PhysicalRow[], gender: Gender2, category: string): PhysicalRow | null {
  const fits = rows.filter((r) => (r.gender === 'ANY' || r.gender === gender) && (r.category === 'ANY' || r.category === category || (category === 'OBC_NCL' && r.category === 'OBC')));
  if (fits.length === 0) return null;
  const rank = (r: PhysicalRow) => (r.gender !== 'ANY' && r.category !== 'ANY' ? 3 : r.gender !== 'ANY' || r.category !== 'ANY' ? 2 : 1);
  const exact = (r: PhysicalRow) => (r.category === category ? 1 : 0);
  fits.sort((a, b) => rank(b) - rank(a) || exact(b) - exact(a) || (b.minHeightCm ?? 0) - (a.minHeightCm ?? 0));
  return fits[0];
}

// Every gender and category the candidate could be, given what the profile says.
function worldsOf(who: PhysicalWho): [Gender2, string][] {
  const g = (who.gender ?? '').trim().toUpperCase();
  const genders: Gender2[] = g === 'MALE' || g === 'FEMALE' ? [g] : ['MALE', 'FEMALE'];
  const c = (who.category ?? '').trim().toUpperCase();
  let cats: string[];
  if (c === 'OBC' || c === 'OBC_NCL') {
    const layer = (who.layer ?? '').trim().toUpperCase();
    cats = c === 'OBC_NCL' || layer === 'NON_CREAMY' ? ['OBC_NCL'] : layer ? ['OBC'] : ['OBC', 'OBC_NCL'];
  } else if (CATEGORY_CODES.has(c) && c !== 'ANY') cats = [c];
  else cats = REAL_CATEGORIES;
  return genders.flatMap((gg) => cats.map((cc): [Gender2, string] => [gg, cc]));
}

const dim = (need: number | null, have: number | null | undefined): State =>
  need === null ? 'yes' : have === null || have === undefined ? 'unknown' : have + 1e-9 >= need ? 'yes' : 'no';

function line(label: string, need: number | null, have: number | null | undefined): RuleCheck | null {
  if (need === null) return null;
  const word = label.toLowerCase();
  if (have === null || have === undefined) return { label, text: 'Needs at least ' + need + ' cm ' + word + '. Add your ' + word + ' to check.', state: 'unknown' };
  return have + 1e-9 >= need
    ? { label, text: 'Your ' + have + ' cm meets the ' + need + ' cm minimum.', state: 'ok' }
    : { label, text: 'Needs at least ' + need + ' cm ' + word + '; you have ' + have + ' cm.', state: 'fail' };
}

export function evaluatePhysical(post: PhysicalPost, who: PhysicalWho): RuleResult {
  const { rows } = physicalRowsOf(post);
  if (rows.length === 0) return { status: 'yes', checks: [] };
  const worlds = worldsOf(who);
  const picked = worlds.map(([g, c]) => winnerFor(rows, g, c));
  // The single chest figure on older posts has always applied to men only.
  const chestNeed = (r: PhysicalRow, g: Gender2) => (r.legacy && g === 'FEMALE' ? null : r.minChestCm);
  const states = picked.map((r, i): State => {
    if (!r) return 'yes';
    const h = dim(r.minHeightCm, who.heightCm);
    const c = dim(chestNeed(r, worlds[i][0]), who.chestCm);
    return h === 'no' || c === 'no' ? 'no' : h === 'unknown' || c === 'unknown' ? 'unknown' : 'yes';
  });
  const status: State = states.every((s) => s === 'yes') ? 'yes' : states.every((s) => s === 'no') ? 'no' : 'unknown';
  const distinct = Array.from(new Set(picked.map((r, i) => (r ? r.gender + '/' + r.category + '/' + chestNeed(r, worlds[i][0]) : 'none'))));
  const checks: RuleCheck[] = [];
  if (distinct.length === 1 && picked[0]) {
    const r = picked[0];
    for (const c of [line('Height', r.minHeightCm, who.heightCm), line('Chest', chestNeed(r, worlds[0][0]), who.chestCm)]) if (c) checks.push(c);
  } else if (distinct.length > 1) {
    checks.push({
      label: 'Physical standard',
      text: status === 'yes' ? 'Your height and chest meet the standard for every gender and category this post lists.'
        : status === 'no' ? 'Your height and chest are below the standard for every gender and category this post lists.'
        : 'The height and chest standard depends on gender and category. Add your gender, category, height and chest to check.',
      state: status === 'yes' ? 'ok' : status === 'no' ? 'fail' : 'unknown',
    });
  }
  return { status, checks };
}

// One readable line per group, for the job page.
export function physicalLines(post: PhysicalPost): string[] {
  const { rows } = physicalRowsOf(post);
  return [...rows]
    .sort((a, b) => GENDER_ORDER[a.gender] - GENDER_ORDER[b.gender] || CODES.indexOf(a.category) - CODES.indexOf(b.category))
    .map((r) => {
      const who = r.gender === 'ANY' && r.category === 'ANY' ? 'All candidates'
        : [r.gender !== 'ANY' ? GENDER_LABEL[r.gender] : '', r.category !== 'ANY' ? labelOf(r.category) : ''].filter(Boolean).join(', ');
      const parts = [r.minHeightCm !== null ? 'height ' + r.minHeightCm + ' cm' : '', r.minChestCm !== null ? 'chest ' + r.minChestCm + ' cm' : ''].filter(Boolean);
      return who + ': ' + (parts.length ? parts.join(', ') : 'no physical standard') + (r.note ? ' (' + r.note + ')' : r.legacy && r.minChestCm !== null ? ' (chest for men only)' : '');
    });
}
