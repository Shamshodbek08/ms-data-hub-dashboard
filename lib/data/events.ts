import "server-only";
import { isJunkId, isTestId, isoDate, num, text, yes } from "./parse";
import { getSnapshot } from "./snapshot";
import type { SheetRow } from "./sheets";

/** One row of the Events tab: the inputs plus the metrics the Sheet's formulas compute. */
export type EventRecord = {
  rowNumber: number;
  id: string;
  isTest: boolean;

  // Before the event (green)
  name: string;
  date: string | null; // YYYY-MM-DD
  startTime: string;
  durationHours: number | null;
  type: string;
  audience: string;
  venue: string;
  onCampus: boolean | null;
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

  // After the event (amber)
  headCount: number | null;
  budget: number | null;
  actualCost: number | null;
  income: number | null;
  whatWorked: string;
  whatToChange: string;
  runAgain: string;

  // Computed by the Sheet (grey)
  day: string;
  weekOfSemester: number | null;
  daysPromoted: number | null;
  registrations: number | null;
  registeredHeads: number | null;
  checkedIn: number | null;
  walkIns: number | null;
  attendance: number | null;
  showUpRate: number | null; // 0–1
  firstTimers: number | null;
  returningPct: number | null; // 0–1
  feedbackResponses: number | null;
  responseRate: number | null; // 0–1
  avgRating: number | null; // 1–5
  recommendScore: number | null; // -100 to 100
  topChannel: string;
  costPerAttendee: number | null;
};

function yesNoOrNull(v: SheetRow["values"][string] | undefined): boolean | null {
  const s = text(v);
  return s ? yes(v) : null;
}

function parseEvent(row: SheetRow): EventRecord {
  const v = row.values;
  const id = text(v["Event ID"]);
  return {
    rowNumber: row.rowNumber,
    id,
    isTest: isTestId(id),

    name: text(v["Event name"]) || id,
    date: isoDate(v["Date"]),
    startTime: text(v["Start time"]),
    durationHours: num(v["Duration (h)"]),
    type: text(v["Type"]),
    audience: text(v["Audience"]),
    venue: text(v["Venue"]),
    onCampus: yesNoOrNull(v["On campus?"]),
    price: num(v["Price (HK$)"]),
    quota: num(v["Quota"]),
    promotionStart: isoDate(v["Promotion start"]),
    mainChannels: text(v["Main channels used"]),
    partner: text(v["Partner"]),
    familyGuests: yes(v["Family guests?"]),
    paid: yes(v["Paid?"]),
    whatsapp: yes(v["WhatsApp?"]),
    feedbackQuestion: text(v["Feedback question (optional)"]),
    usesCheckin: text(v["Uses check-in?"]) ? yes(v["Uses check-in?"]) : true,

    headCount: num(v["Head count (no check-in only)"]),
    budget: num(v["Budget (HK$)"]),
    actualCost: num(v["Actual cost (HK$)"]),
    income: num(v["Income (HK$)"]),
    whatWorked: text(v["What worked"]),
    whatToChange: text(v["What to change"]),
    runAgain: text(v["Run again?"]),

    day: text(v["Day"]),
    weekOfSemester: num(v["Week of semester"]),
    daysPromoted: num(v["Days promoted"]),
    registrations: num(v["Registrations"]),
    registeredHeads: num(v["Registered heads"]),
    checkedIn: num(v["Checked in"]),
    walkIns: num(v["Walk-ins"]),
    attendance: num(v["Attendance"]),
    showUpRate: num(v["Show-up rate"]),
    firstTimers: num(v["First-timers"]),
    returningPct: num(v["Returning %"]),
    feedbackResponses: num(v["Feedback responses"]),
    responseRate: num(v["Response rate"]),
    avgRating: num(v["Avg rating (1-5)"]),
    recommendScore: num(v["Recommend score"]),
    topChannel: text(v["Top channel"]),
    costPerAttendee: num(v["Cost per attendee (HK$)"]),
  };
}

/** Events in the 60 slots that have an Event ID, oldest first. */
async function allEvents(): Promise<EventRecord[]> {
  const { tables } = await getSnapshot();
  return tables.Events.rows
    .filter((r) => {
      const id = text(r.values["Event ID"]);
      return id && !isJunkId(id);
    })
    .map(parseEvent)
    .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.name.localeCompare(b.name));
}

export async function getEvents(opts: { includeTest?: boolean } = {}): Promise<EventRecord[]> {
  const events = await allEvents();
  return opts.includeTest ? events : events.filter((e) => !e.isTest);
}

export async function getEvent(id: string): Promise<EventRecord | null> {
  const events = await allEvents();
  return events.find((e) => e.id === id) ?? null;
}

/** How many events exist, and how many of those are test events (for empty states). */
export async function countEvents(): Promise<{ total: number; test: number }> {
  const events = await allEvents();
  return { total: events.length, test: events.filter((e) => e.isTest).length };
}
