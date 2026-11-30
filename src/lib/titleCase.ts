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
  let afterColon = false;
  const wordCount = words.filter((w) => /\S/.test(w)).length;
  return words
    .map((part) => {
      if (!/\S/.test(part)) return part;
      const isFirst = wordIndex === 0 || afterColon;
      const isLast = wordIndex === wordCount - 1;
      wordIndex += 1;
      if (preserveToken(part)) {
        afterColon = /:\s*$/.test(part);
        return part;
      }
      const punctLead = part.match(/^[^A-Za-z0-9]*/)?.[0] ?? '';
      const punctTail = part.match(/[^A-Za-z0-9]*$/)?.[0] ?? '';
      const core = part.slice(punctLead.length, part.length - punctTail.length || part.length);
      if (!core) {
        afterColon = /:\s*$/.test(part);
        return part;
      }
      if (preserveToken(core)) {
        afterColon = /:/.test(punctTail);
        return punctLead + core + punctTail;
      }
      const lower = core.toLowerCase();
      const out = (!isFirst && !isLast && SMALL.has(lower))
        ? punctLead + lower + punctTail
        : punctLead + lower.charAt(0).toUpperCase() + lower.slice(1) + punctTail;
      afterColon = /:/.test(punctTail);
      return out;
    })
    .join('');
}

/** Title-case display name/title fields on a data row. Leaves slugs and body copy alone. */
export const DISPLAY_TITLE_KEYS = [
  'name', 'title', 'display_name', 'displayName', 'card_title',
  'hotel_name', 'dish_name', 'tour_name', 'location_name',
] as const;

export function titleCaseFields<T extends Record<string, unknown>>(row: T, keys: readonly string[] = DISPLAY_TITLE_KEYS): T {
  const out: Record<string, unknown> = { ...row };
  for (const key of keys) {
    if (typeof out[key] === 'string' && out[key]) {
      out[key] = toTitleCase(out[key] as string);
    }
  }
  return out as T;
}
