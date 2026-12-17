import "server-only";
import { unstable_cache } from "next/cache";
import { SHEET_CACHE_SECONDS, SHEET_CACHE_TAG } from "./cache";
import { readTabsRaw, toTable, type CellValue, type SheetTable } from "./sheets";

/** Tabs the dashboard reads. Fetched together in one API call. */
export const TABS = ["Events", "Settings", "Signups", "Checkins", "Feedback", "Suggestions"] as const;
export type TabName = (typeof TABS)[number];

type RawSnapshot = { loadedAt: number; values: Record<string, CellValue[][]> };

const loadRaw = unstable_cache(
  async (): Promise<RawSnapshot> => ({ loadedAt: Date.now(), values: await readTabsRaw([...TABS]) }),
  ["sheet-snapshot-v1"],
  { revalidate: SHEET_CACHE_SECONDS, tags: [SHEET_CACHE_TAG] },
);

export type Snapshot = { loadedAt: number; tables: Record<TabName, SheetTable> };

/** All tabs, cached ~60 seconds. Refresh and every write expire the cache. */
export async function getSnapshot(): Promise<Snapshot> {
  const raw = await loadRaw();
  const tables = {} as Record<TabName, SheetTable>;
  for (const t of TABS) tables[t] = toTable(raw.values[t] ?? []);
  return { loadedAt: raw.loadedAt, tables };
}
