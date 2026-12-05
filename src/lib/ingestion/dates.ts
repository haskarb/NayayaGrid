/** Date parsing for ingestion. Every result is midnight UTC of the calendar date written in the input. */

export function buildUtcDate(year: number, month: number, day: number): Date | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  const matches =
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day;
  return matches ? d : null;
}

export function parseDateInput(raw: unknown): Date | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;

  // YYYY, YYYY-MM, YYYY-MM-DD (optionally followed by a time without a time zone)
  const iso = text.match(
    /^(\d{4})(?:[-/](\d{1,2})(?:[-/](\d{1,2})(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?)?)?$/
  );
  if (iso) {
    return buildUtcDate(Number(iso[1]), Number(iso[2] ?? 1), Number(iso[3] ?? 1));
  }

  // DD-MM-YYYY or DD/MM/YYYY, as used in Indian datasets. Month first is accepted
  // only when the day-first reading is not a real date (e.g. 01/31/2026).
  const dmy = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const [first, second, year] = [Number(dmy[1]), Number(dmy[2]), Number(dmy[3])];
    return buildUtcDate(year, second, first) ?? buildUtcDate(year, first, second);
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;

  // Strings that name a time zone are converted to UTC; others were parsed as local time.
  const hasZone = /(Z|[+-]\d{2}:?\d{2}|GMT|UTC)\s*$/i.test(text);
  return hasZone
    ? buildUtcDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate())
    : buildUtcDate(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
}

export function todayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
