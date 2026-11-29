/**
 * Title Case for headings, card titles, nav labels and buttons.
 * Leaves brand and hyphenated proper nouns alone (AfghanTours, Mazar-e-Sharif, Gosh-e-Fil).
 * Kickers and eyebrow labels stay uppercase in CSS and should not pass through this helper.
 */
const SMALL = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into',
  'nor', 'of', 'on', 'or', 'the', 'to', 'vs', 'via', 'with',
]);

const PRESERVE = /^(AfghanTours|AfghanTours'|OK|FAQ|CTA|AI|VIP|SUV|4x4|4WD)$/;

function preserveToken(token: string): boolean {
  if (PRESERVE.test(token)) return true;
  // already mixed or has an internal hyphenated capital (Mazar-e-Sharif, Band-e-Amir)
  if (/[A-Z]/.test(token.slice(1)) || /-[A-Z]/.test(token) || /-e-/.test(token) || /-ye-/.test(token)) {
    return true;
  }
  return false;
}

export function toTitleCase(input: string): string {
  const text = String(input ?? '').trim();
  if (!text) return text;
  const words = text.split(/(\s+)/);
  let wordIndex = 0;
  const wordCount = words.filter((w) => /\S/.test(w)).length;
  return words
    .map((part) => {
      if (!/\S/.test(part)) return part;
      const isFirst = wordIndex === 0;
      const isLast = wordIndex === wordCount - 1;
      wordIndex += 1;
      if (preserveToken(part)) return part;
      const punctLead = part.match(/^[^A-Za-z0-9]*/)?.[0] ?? '';
      const punctTail = part.match(/[^A-Za-z0-9]*$/)?.[0] ?? '';
      const core = part.slice(punctLead.length, part.length - punctTail.length || part.length);
      if (!core) return part;
      if (preserveToken(core)) return punctLead + core + punctTail;
      const lower = core.toLowerCase();
      if (!isFirst && !isLast && SMALL.has(lower)) {
        return punctLead + lower + punctTail;
      }
      return punctLead + lower.charAt(0).toUpperCase() + lower.slice(1) + punctTail;
    })
    .join('');
}
