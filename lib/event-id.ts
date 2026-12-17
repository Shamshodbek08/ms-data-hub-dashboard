/**
 * Event IDs look like YYYY-MM-NAME-N, e.g. 2027-02-IFTAR-1.
 * NAME is a short keyword from the event name; N counts events with the same
 * month and keyword. Pure functions: used by the form (live preview) and the server.
 */

export const EVENT_ID_PATTERN = /^(TEST-)?\d{4}-\d{2}-[A-Z0-9]+-\d+$/;

// Words that rarely identify an event on their own.
const SKIP = new Set([
  "THE", "A", "AN", "OF", "AND", "FOR", "WITH", "AT", "IN", "ON", "TO",
  "MS", "HKUST", "SISTERS", "BROTHERS", "SISTER", "BROTHER", "ANNUAL", "WEEKLY", "MONTHLY",
  "NIGHT", "DAY", "EVENING", "SESSION", "TEST",
]);

/** "Sisters' Halaqa" → "HALAQA", "Iftar Night 1" → "IFTAR", "EidFest" → "EIDFEST". */
export function nameKeyword(name: string): string {
  const words = name
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const pick = words.find((w) => !SKIP.has(w) && !/^\d+$/.test(w)) ?? words[0] ?? "EVENT";
  return pick.slice(0, 12);
}

/** The next free ID for this date and name, given the IDs that already exist. */
export function suggestEventId(date: string, name: string, existingIds: string[], test = false): string {
  const m = date.match(/^(\d{4})-(\d{2})/);
  if (!m || !name.trim()) return "";
  const prefix = `${test ? "TEST-" : ""}${m[1]}-${m[2]}-${nameKeyword(name)}-`;
  const used = existingIds
    .map((id) => id.toUpperCase())
    .filter((id) => id.startsWith(prefix))
    .map((id) => Number(id.slice(prefix.length)))
    .filter((n) => Number.isInteger(n) && n > 0);
  return `${prefix}${used.length ? Math.max(...used) + 1 : 1}`;
}
