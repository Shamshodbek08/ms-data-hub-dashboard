import "server-only";
import { isoDate, text } from "./parse";
import { getSnapshot } from "./snapshot";

export type Settings = {
  /** YYYY-MM-DD, or null if not set. */
  semesterStart: string | null;
  surveyLinks: {
    signup: string;
    checkin: string;
    feedback: string;
    suggestions: string;
  };
  /** Dropdown lists from the Settings tab, keyed by their header (Type, Audience, Channel, ...). */
  lists: Record<string, string[]>;
};

/**
 * Settings are found by their label in column A ("Semester start date", ...),
 * not by cell address, so inserting a row in Settings doesn't break anything.
 */
export async function getSettings(): Promise<Settings> {
  const { tables } = await getSnapshot();
  const table = tables.Settings;

  const byLabel = new Map<string, string>();
  for (const row of table.rows) {
    const label = text(row.values["Setting"]).toLowerCase();
    if (label) byLabel.set(label, text(row.values["Value"]));
  }

  const lists: Record<string, string[]> = {};
  for (const header of table.headers) {
    if (!header || header === "Setting" || header === "Value") continue;
    const items = table.rows.map((r) => text(r.values[header])).filter(Boolean);
    if (items.length) lists[header] = items;
  }

  return {
    semesterStart: isoDate(byLabel.get("semester start date")),
    surveyLinks: {
      signup: byLabel.get("sign-up survey link") ?? "",
      checkin: byLabel.get("check-in survey link") ?? "",
      feedback: byLabel.get("feedback survey link") ?? "",
      suggestions: byLabel.get("suggestions survey link") ?? "",
    },
    lists,
  };
}
