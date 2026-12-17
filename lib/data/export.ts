import "server-only";
import { text } from "./parse";
import { listTabs, readTabsRaw, type CellValue } from "./sheets";

/**
 * Tabs included in the export, in this order. Read live (not from the 60-second cache)
 * so a download is always current. Values only: the formulas stay in the Google Sheet.
 * Dashboard, Channels and README are left out: they're summaries the formulas rebuild.
 */
export const EXPORT_TABS = ["Events", "Signups", "Checkins", "Feedback", "Suggestions", "Settings", "Users"] as const;
export type ExportTab = (typeof EXPORT_TABS)[number];

export function isExportTab(name: string): name is ExportTab {
  return (EXPORT_TABS as readonly string[]).includes(name);
}

const blank = (v: CellValue | undefined) => v === null || v === undefined || String(v).trim() === "";

export async function readExportTables(only?: ExportTab): Promise<{ name: ExportTab; rows: CellValue[][] }[]> {
  const existing = new Set((await listTabs()).map((t) => t.title));
  const wanted = (only ? [only] : [...EXPORT_TABS]).filter((t) => existing.has(t));
  if (wanted.length === 0) return [];

  const raw = await readTabsRaw(wanted);
  return wanted.map((name) => {
    const [header = [], ...rest] = raw[name] ?? [];
    let rows = rest.filter((r) => r.some((v) => !blank(v)));
    if (name === "Events") {
      // Rows 2–61 hold formulas even when no event is there yet: keep only real events.
      const idCol = header.findIndex((h) => text(h) === "Event ID");
      if (idCol >= 0) rows = rows.filter((r) => !blank(r[idCol]));
    }
    return { name, rows: [header, ...rows] };
  });
}
