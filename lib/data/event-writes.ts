import "server-only";
import { text } from "./parse";
import { readTab, writeCells, type CellValue } from "./sheets";

/**
 * Writes to the Events tab. Rules (from the build brief):
 * - New events go into the FIRST row in 2–61 whose Event ID is empty. Never append:
 *   those rows already hold the formulas, and append would land below them.
 * - Only input columns are written: green (before) on create, amber (after) on wrap-up.
 * - Formula (grey) columns and the header row are never touched.
 */

const TAB = "Events";
const FIRST_SLOT = 2;
const LAST_SLOT = 61;

export class EventWriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EventWriteError";
  }
}

export type NewEventInput = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM or ""
  durationHours: number | null;
  type: string;
  audience: string;
  venue: string;
  onCampus: boolean;
  price: number | null;
  quota: number | null;
  promotionStart: string | null;
  mainChannels: string;
  partner: string;
  familyGuests: boolean;
  paid: boolean;
  whatsapp: boolean;
  feedbackQuestion: string;
  usesCheckin: boolean;
};

export type WrapUpInput = {
  headCount: number | null;
  budget: number | null;
  actualCost: number | null;
  income: number | null;
  whatWorked: string;
  whatToChange: string;
  runAgain: string;
};

/** Free text is stored as text: a leading ' stops "=..." from becoming a formula. */
function safeText(s: string): string {
  const t = s.trim();
  return /^[=+\-@']/.test(t) ? `'${t}` : t;
}
const yesNo = (b: boolean) => (b ? "Yes" : "No");
const numOrBlank = (n: number | null): CellValue => (n === null ? "" : n);

/** Green columns, by their exact header text. */
function beforeEventCells(e: NewEventInput): Record<string, CellValue> {
  return {
    // Always text, so an ID can never be read as a date or number.
    "Event ID": `'${e.id}`,
    "Event name": safeText(e.name),
    Date: e.date,
    "Start time": e.startTime,
    "Duration (h)": numOrBlank(e.durationHours),
    Type: safeText(e.type),
    Audience: safeText(e.audience),
    Venue: safeText(e.venue),
    "On campus?": yesNo(e.onCampus),
    "Price (HK$)": numOrBlank(e.price),
    Quota: numOrBlank(e.quota),
    "Promotion start": e.promotionStart ?? "",
    "Main channels used": safeText(e.mainChannels),
    Partner: safeText(e.partner),
    "Family guests?": yesNo(e.familyGuests),
    "Paid?": yesNo(e.paid),
    "WhatsApp?": yesNo(e.whatsapp),
    "Feedback question (optional)": safeText(e.feedbackQuestion),
    "Uses check-in?": yesNo(e.usesCheckin),
  };
}

/** Amber columns, by their exact header text. */
function afterEventCells(w: WrapUpInput): Record<string, CellValue> {
  return {
    "Head count (no check-in only)": numOrBlank(w.headCount),
    "Budget (HK$)": numOrBlank(w.budget),
    "Actual cost (HK$)": numOrBlank(w.actualCost),
    "Income (HK$)": numOrBlank(w.income),
    "What worked": safeText(w.whatWorked),
    "What to change": safeText(w.whatToChange),
    "Run again?": safeText(w.runAgain),
  };
}

function idAt(rows: Map<number, Record<string, CellValue>>, rowNumber: number): string {
  return text(rows.get(rowNumber)?.["Event ID"]);
}

async function freshEvents() {
  // Uncached on purpose: decisions about which row to write must use the live Sheet.
  const table = await readTab(TAB);
  const byRow = new Map(table.rows.map((r) => [r.rowNumber, r.values]));
  return { headers: table.headers, byRow, rows: table.rows };
}

function assertHeaders(headers: string[], needed: string[]) {
  const missing = needed.filter((h) => !headers.includes(h));
  if (missing.length) {
    throw new EventWriteError(`The Events tab is missing column(s): ${missing.join(", ")}. Ask the owner to check the headers.`);
  }
}

/** All Event IDs currently in the Events tab (for uniqueness and ID numbering). */
export async function getExistingEventIds(): Promise<string[]> {
  const { rows } = await freshEvents();
  return rows.map((r) => text(r.values["Event ID"])).filter(Boolean);
}

export async function createEvent(input: NewEventInput): Promise<{ rowNumber: number }> {
  const { headers, byRow, rows } = await freshEvents();
  const cells = beforeEventCells(input);
  assertHeaders(headers, Object.keys(cells));

  const taken = rows.some((r) => text(r.values["Event ID"]).toUpperCase() === input.id.toUpperCase());
  if (taken) throw new EventWriteError(`The Event ID ${input.id} is already used. Pick another number.`);

  let slot: number | null = null;
  for (let r = FIRST_SLOT; r <= LAST_SLOT; r++) {
    if (!idAt(byRow, r)) {
      slot = r;
      break;
    }
  }
  if (slot === null) {
    throw new EventWriteError("All 60 event rows in the Sheet are full. Ask the owner to add more rows (with formulas) to the Events tab.");
  }

  await writeCells(
    TAB,
    headers,
    Object.entries(cells).map(([header, value]) => ({ rowNumber: slot, header, value })),
  );

  // Read back: if someone saved another event into the same row at the same moment, say so.
  const after = await freshEvents();
  if (idAt(after.byRow, slot).toUpperCase() !== input.id.toUpperCase()) {
    throw new EventWriteError("Someone else saved an event at the same moment. Please check the Events list and try again.");
  }
  return { rowNumber: slot };
}

export async function wrapUpEvent(eventId: string, input: WrapUpInput): Promise<void> {
  const { headers, rows } = await freshEvents();
  const cells = afterEventCells(input);
  assertHeaders(headers, Object.keys(cells));

  const row = rows.find((r) => text(r.values["Event ID"]) === eventId);
  if (!row) throw new EventWriteError("This event is no longer in the Sheet. It may have been renamed.");

  await writeCells(
    TAB,
    headers,
    Object.entries(cells).map(([header, value]) => ({ rowNumber: row.rowNumber, header, value })),
  );
}

export type EventDetailsInput = Omit<NewEventInput, "id">;

/**
 * Edit an existing event's before-event (green) columns. The Event ID is never written:
 * every survey response is filed under it, so changing it would orphan them.
 */
export async function updateEventDetails(eventId: string, input: EventDetailsInput): Promise<void> {
  const { headers, rows } = await freshEvents();
  const { "Event ID": _id, ...cells } = beforeEventCells({ ...input, id: eventId });
  void _id;
  assertHeaders(headers, Object.keys(cells));

  const row = rows.find((r) => text(r.values["Event ID"]) === eventId);
  if (!row) throw new EventWriteError("This event is no longer in the Sheet.");
  if (row.rowNumber < FIRST_SLOT || row.rowNumber > LAST_SLOT) {
    throw new EventWriteError("This event's row is outside the event rows (2–61), so it can't be edited here.");
  }

  await writeCells(
    TAB,
    headers,
    Object.entries(cells).map(([header, value]) => ({ rowNumber: row.rowNumber, header, value })),
  );
}
