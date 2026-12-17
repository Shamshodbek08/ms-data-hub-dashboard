import type { CellValue } from "./sheets";

/**
 * Cleaning helpers for values read from the Sheet. They never throw: a value
 * that can't be understood becomes null (shown as "–" in the dashboard).
 */

export function text(v: CellValue | undefined): string {
  if (v === undefined || v === null) return "";
  return String(v).trim();
}

/** Numbers may arrive as numbers, or as text like "6,000", "82%" or "". */
export function num(v: CellValue | undefined): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return null;
  const s = text(v).replace(/,/g, "").replace(/HK\$/i, "").trim();
  if (!s) return null;
  if (s.endsWith("%")) {
    const n = Number(s.slice(0, -1));
    return Number.isFinite(n) ? n / 100 : null;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** "Yes", "1", "true" (any case) → true. Everything else → false. */
export function yes(v: CellValue | undefined): boolean {
  if (v === true || v === 1) return true;
  const s = text(v).toLowerCase();
  return s === "yes" || s === "1" || s === "true" || s === "y";
}

/** Google Sheets date serial (days since 1899-12-30) → YYYY-MM-DD. */
function serialToIso(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400 * 1000);
  return new Date(ms).toISOString().slice(0, 10);
}

/** A date cell → "YYYY-MM-DD", or null. */
export function isoDate(v: CellValue | undefined): string | null {
  if (typeof v === "number") return serialToIso(v);
  const s = text(v);
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

/**
 * A timestamp like "2026-12-16 19:03" (Hong Kong time) → milliseconds since epoch,
 * or null if blank or unreadable. Hong Kong has no daylight saving, so +08:00 is exact.
 */
export function hkTimestamp(v: CellValue | undefined): number | null {
  if (typeof v === "number") return Math.round((v - 25569) * 86400 * 1000) - 8 * 3600 * 1000;
  const s = text(v);
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const [, y, mo, d, h = "0", mi = "0", sec = "0"] = m;
    const iso = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}T${h.padStart(2, "0")}:${mi}:${sec.padStart(2, "0")}+08:00`;
    const t = Date.parse(iso);
    return Number.isNaN(t) ? null : t;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

/** Rows written by Qualtrics "Run immediately" carry raw ${e://...} codes. */
export function isJunkId(id: string): boolean {
  return id.startsWith("${");
}

/** Demo/test events have IDs starting with TEST. */
export function isTestId(id: string): boolean {
  return id.toUpperCase().startsWith("TEST");
}

/** Free text is stored as text: a leading ' stops "=..." from becoming a formula. */
export function safeText(s: string): string {
  const t = s.trim();
  return /^[=+\-@']/.test(t) ? `'${t}` : t;
}
