/** Display helpers. Missing values show as an en dash. */

export const DASH = "–";

export function fmtInt(n: number | null | undefined): string {
  return n === null || n === undefined ? DASH : Math.round(n).toLocaleString("en-GB");
}

export function fmtPct(fraction: number | null | undefined): string {
  return fraction === null || fraction === undefined ? DASH : `${Math.round(fraction * 100)}%`;
}

export function fmtRating(n: number | null | undefined): string {
  return n === null || n === undefined ? DASH : n.toFixed(1);
}

export function fmtScore(n: number | null | undefined): string {
  if (n === null || n === undefined) return DASH;
  const r = Math.round(n);
  return r > 0 ? `+${r}` : String(r);
}

export function fmtMoney(n: number | null | undefined): string {
  return n === null || n === undefined ? DASH : `HK$${Math.round(n).toLocaleString("en-GB")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2027-02-05" → "5 Feb 2027" (or "Fri 5 Feb 2027" with weekday). */
export function fmtDate(iso: string | null | undefined, opts: { weekday?: boolean; year?: boolean } = {}): string {
  if (!iso) return DASH;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return DASH;
  const wd = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const parts = [opts.weekday ? wd : null, String(d), MONTHS[m - 1], opts.year === false ? null : String(y)];
  return parts.filter(Boolean).join(" ");
}

/** Milliseconds → "17 Dec, 14:05" in Hong Kong time. */
export function fmtHkDateTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return DASH;
  const d = new Date(ms + 8 * 3600 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${hh}:${mm}`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;
}

/** Money with a sign: "+HK$200", "−HK$1,250" (a true minus sign), "HK$0". */
export function fmtSignedMoney(n: number | null | undefined): string {
  if (n === null || n === undefined) return DASH;
  const r = Math.round(n);
  if (r === 0) return "HK$0";
  return `${r > 0 ? "+" : "−"}HK$${Math.abs(r).toLocaleString("en-GB")}`;
}

/** Today's date in Hong Kong as YYYY-MM-DD. */
export function hkToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong" }).format(new Date());
}
