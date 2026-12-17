import "server-only";
import { createHash } from "node:crypto";
import { hkTimestamp, safeText, text, yes } from "./parse";
import { readTab, writeCells, type CellValue } from "./sheets";
import { getSnapshot } from "./snapshot";

/**
 * The Suggestions tab. Anonymous: never linked to a person.
 * The dashboard writes ONLY the "Status (welfare team)" and "Action taken" cells.
 * Every other column is the raw Qualtrics response and is never touched.
 */

const TAB = "Suggestions";
const STATUS_COL = "Status (welfare team)";
const ACTION_COL = "Action taken";

export const SUGGESTION_STATUSES = ["New", "In progress", "Done"] as const;
export type SuggestionStatus = (typeof SUGGESTION_STATUSES)[number];

export type Suggestion = {
  rowNumber: number;
  /** Fingerprint of the response, so a write can check it still has the right row. */
  key: string;
  submittedAt: number | null;
  topic: string;
  message: string;
  urgent: boolean;
  /** Only if the person chose to leave one, for a reply. */
  replyEmail: string;
  status: SuggestionStatus;
  actionTaken: string;
};

export class SuggestionWriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SuggestionWriteError";
  }
}

function normaliseStatus(v: CellValue | undefined): SuggestionStatus {
  const s = text(v).toLowerCase();
  if (s.includes("progress")) return "In progress";
  if (s === "done" || s === "closed" || s === "resolved") return "Done";
  return "New"; // blank means nobody has looked at it yet
}

function fingerprint(values: Record<string, CellValue>): string {
  const raw = [text(values["SubmittedAt"]), text(values["Topic"]), text(values["Message"])].join("␟");
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

function parse(rowNumber: number, v: Record<string, CellValue>): Suggestion | null {
  const message = text(v["Message"]);
  const topic = text(v["Topic"]);
  if (!message && !topic && !text(v["SubmittedAt"])) return null; // empty row
  return {
    rowNumber,
    key: fingerprint(v),
    submittedAt: hkTimestamp(v["SubmittedAt"]),
    topic,
    message,
    urgent: yes(v["Urgent"]),
    replyEmail: text(v["ReplyEmail"]),
    status: normaliseStatus(v[STATUS_COL]),
    actionTaken: text(v[ACTION_COL]),
  };
}

/** All suggestions, newest first (blank timestamps last). Cached with the rest of the Sheet. */
export async function getSuggestions(): Promise<Suggestion[]> {
  const { tables } = await getSnapshot();
  return tables.Suggestions.rows
    .map((r) => parse(r.rowNumber, r.values))
    .filter((s): s is Suggestion => s !== null)
    .sort((a, b) => (b.submittedAt ?? -Infinity) - (a.submittedAt ?? -Infinity) || b.rowNumber - a.rowNumber);
}

/**
 * Set Status and Action taken on one suggestion. Re-reads the live tab first and checks
 * the row still holds the same response; if rows moved, it finds the response by its
 * fingerprint, and refuses if it can't be sure.
 */
export async function updateSuggestionStatus(
  target: { rowNumber: number; key: string },
  status: SuggestionStatus,
  actionTaken: string,
): Promise<void> {
  const table = await readTab(TAB);
  const missing = [STATUS_COL, ACTION_COL].filter((h) => !table.headers.includes(h));
  if (missing.length) {
    throw new SuggestionWriteError(`The Suggestions tab is missing column(s): ${missing.join(", ")}. Ask the owner to check the headers.`);
  }

  let rowNumber: number | null = null;
  const atRow = table.rows.find((r) => r.rowNumber === target.rowNumber);
  if (atRow && fingerprint(atRow.values) === target.key) {
    rowNumber = atRow.rowNumber;
  } else {
    const matches = table.rows.filter((r) => fingerprint(r.values) === target.key);
    if (matches.length === 1) rowNumber = matches[0].rowNumber;
  }
  if (rowNumber === null) {
    throw new SuggestionWriteError("This suggestion couldn't be found in the Sheet any more. Refresh the page and try again.");
  }

  await writeCells(TAB, table.headers, [
    { rowNumber, header: STATUS_COL, value: status },
    { rowNumber, header: ACTION_COL, value: safeText(actionTaken) },
  ]);
}
