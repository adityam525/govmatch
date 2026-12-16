// Features that are built but not ready for users stay hidden until their name is listed in NEXT_PUBLIC_FEATURES,
// for example NEXT_PUBLIC_FEATURES=previousYearPapers,syllabus. The value is fixed at build time.
export type Feature = 'previousYearPapers' | 'syllabus';
export const FEATURES: Feature[] = ['previousYearPapers', 'syllabus'];

export function enabledFeatures(raw: string | undefined): Set<Feature> {
  const on = new Set<Feature>();
  for (const part of (raw ?? '').split(',')) {
    const name = part.trim();
    if ((FEATURES as string[]).includes(name)) on.add(name as Feature);
  }
  return on;
}

export function visibleItems<T extends { feature?: Feature }>(items: T[], on: Set<Feature>): T[] {
  return items.filter((i) => !i.feature || on.has(i.feature));
}
