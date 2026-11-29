// A question may be written as "setup, blank line, question". Anything else is one block of text.
// The setup must be at least 40 characters, so a short first paragraph is never mistaken for one.
export function splitStem(text: string): { stem: string | null; body: string } {
  const i = text.indexOf('\n\n');
  if (i < 40) return { stem: null, body: text };
  const stem = text.slice(0, i).trim();
  const body = text.slice(i + 2).trim();
  return body ? { stem, body } : { stem: null, body: text };
}
