import "server-only";
import { hkTimestamp, isJunkId, isTestId, isoDate, num, text } from "./parse";
import { FIRST_SLOT, LAST_SLOT } from "./event-writes";
import { getSettings } from "./settings";
import { getSnapshot, type TabName } from "./snapshot";
import type { CellValue, SheetTable } from "./sheets";

/**
 * Data health: looks through the Sheet for things that would quietly make the
 * numbers wrong (unknown Event IDs, missing columns, odd answers, silence during
 * an event). Read-only. Messages never contain names, usernames or free text,
 * only tab names, row numbers, Event IDs and fixed-choice answers.
 */

export type HealthIssue = {
  /** "problem": data is being lost or miscounted. "check": looks odd, worth a look. */
  level: "problem" | "check";
  title: string;
  detail?: string;
  fix: string;
};

/** The Events tab has formulas in rows FIRST_SLOT–LAST_SLOT only. */
const LAST_FORMULA_ROW = LAST_SLOT;
const SLOTS = LAST_SLOT - FIRST_SLOT + 1;
const FULL_HELP = 'See "All 60 event rows in the Sheet are full" under Troubleshooting in HANDOVER.md.';

const EVENT_INPUTS = [
  "Event ID", "Event name", "Date", "Start time", "Duration (h)", "Type", "Audience", "Venue", "On campus?",
  "Price (HK$)", "Quota", "Promotion start", "Main channels used", "Partner", "Family guests?", "Paid?",
  "WhatsApp?", "Feedback question (optional)", "Uses check-in?", "Head count (no check-in only)",
  "Budget (HK$)", "Actual cost (HK$)", "Income (HK$)", "What worked", "What to change", "Run again?",
];

/** Every column the dashboard reads, per tab. A renamed column reads as blank, so it must be caught. */
const REQUIRED: Partial<Record<TabName, string[]>> = {
  Events: [
    ...EVENT_INPUTS,
    "Day", "Week of semester", "Days promoted", "Registrations", "Registered heads", "Checked in", "Walk-ins",
    "Attendance", "Show-up rate", "First-timers", "Returning %", "Feedback responses", "Response rate",
    "Avg rating (1-5)", "Recommend score", "Top channel", "Cost per attendee (HK$)",
  ],
  Signups: ["SubmittedAt", "EventID", "Username", "FullName", "Status", "Year", "Gender", "Channel", "FirstMSEvent", "GuestAdults", "GuestChildren", "IsGuest", "DietaryNotes"],
  Checkins: ["CheckedInAt", "EventID", "Username", "GuestsWithYou"],
  Feedback: ["SubmittedAt", "EventID", "Rating", "Recommend", "Keep", "Change", "CustomQuestion", "CustomAnswer"],
  Suggestions: ["SubmittedAt", "Topic", "Message", "Urgent", "ReplyEmail", "ShareOK", "Status (welfare team)", "Action taken"],
  Settings: ["Setting", "Value"],
};

const RESPONSE_TABS = [
  { tab: "Signups", time: "SubmittedAt" },
  { tab: "Checkins", time: "CheckedInAt" },
  { tab: "Feedback", time: "SubmittedAt" },
] as const;

const YES_NO = ["Yes", "No"];

/** Short list of row numbers: "rows 4, 9 and 12" or "rows 4, 9, 12 and 17 more". */
function rowList(rows: number[]): string {
  if (rows.length === 1) return `row ${rows[0]}`;
  const shown = rows.slice(0, 4);
  if (rows.length <= 4) return `rows ${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
  return `rows ${shown.join(", ")} and ${rows.length - 4} more`;
}

const s = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function hasData(values: Record<string, CellValue>): boolean {
  return Object.values(values).some((v) => text(v) !== "");
}

export function checkHealth(
  tables: Record<TabName, SheetTable>,
  lists: Record<string, string[]>,
  now: number,
): HealthIssue[] {
  const issues: HealthIssue[] = [];

  // 1. Missing columns: the dashboard finds columns by header text.
  for (const [tab, headers] of Object.entries(REQUIRED) as [TabName, string[]][]) {
    const have = new Set(tables[tab].headers);
    if (have.size === 0) {
      issues.push({
        level: "problem",
        title: `The ${tab} tab is missing or has no header row`,
        fix: `In the Sheet, check that a tab named exactly "${tab}" exists and that row 1 has its headers.`,
      });
      continue;
    }
    const missing = headers.filter((h) => !have.has(h));
    if (missing.length) {
      issues.push({
        level: "problem",
        title: `${tab}: ${missing.length === 1 ? "a column is" : `${missing.length} columns are`} missing`,
        detail: `Not found in row 1: ${missing.map((m) => `"${m}"`).join(", ")}. Those values read as blank.`,
        fix: "Someone renamed or deleted a header. Put the exact name back in row 1 (Version history shows the old one).",
      });
    }
  }

  // 2. The Events tab itself.
  const eventRows = tables.Events.rows;
  const events = new Map<string, { row: number; date: string | null; time: string; hours: number | null; usesCheckin: boolean; promo: string | null; name: string }>();
  const dupes = new Map<string, number[]>();
  const noId: number[] = [];
  const noFormulas: number[] = [];
  for (const r of eventRows) {
    const v = r.values;
    const id = text(v["Event ID"]);
    const hasInputs = EVENT_INPUTS.some((h) => text(v[h]) !== "");
    if (!id) {
      if (hasInputs) noId.push(r.rowNumber);
      continue;
    }
    if (r.rowNumber > LAST_FORMULA_ROW) noFormulas.push(r.rowNumber);
    if (events.has(id)) {
      dupes.set(id, [...(dupes.get(id) ?? [events.get(id)!.row]), r.rowNumber]);
      continue;
    }
    events.set(id, {
      row: r.rowNumber,
      date: isoDate(v["Date"]),
      time: text(v["Start time"]),
      hours: num(v["Duration (h)"]),
      usesCheckin: text(v["Uses check-in?"]).toLowerCase() !== "no",
      promo: isoDate(v["Promotion start"]),
      name: text(v["Event name"]) || id,
    });
  }
  for (const [id, rows] of dupes) {
    issues.push({
      level: "problem",
      title: `Event ID ${id} is on the Events tab twice`,
      detail: `Events ${rowList(rows)}. Both rows count the same responses, so totals are doubled.`,
      fix: "Give one of them a different ID, or clear columns A to Z of the extra row.",
    });
  }
  if (noFormulas.length) {
    issues.push({
      level: "problem",
      title: "An event is below the formula rows",
      detail: `Events ${rowList(noFormulas)} ${noFormulas.length === 1 ? "has" : "have"} no grey formulas, so ${noFormulas.length === 1 ? "its" : "their"} numbers stay blank.`,
      fix: `Only rows ${FIRST_SLOT}–${LAST_FORMULA_ROW} have formulas. ${FULL_HELP}`,
    });
  }
  if (noId.length) {
    issues.push({
      level: "check",
      title: "Event details without an Event ID",
      detail: `Events ${rowList(noId)} ${noId.length === 1 ? "has" : "have"} details filled in but no ID, so the dashboard skips ${noId.length === 1 ? "it" : "them"}.`,
      fix: "Add the ID, or clear columns A to Z of that row.",
    });
  }
  const used = eventRows.filter((r) => r.rowNumber <= LAST_FORMULA_ROW && text(r.values["Event ID"])).length;
  if (used >= SLOTS - 5) {
    issues.push({
      level: used >= SLOTS ? "problem" : "check",
      title: `The Events tab is ${used >= SLOTS ? "full" : "almost full"} (${used} of ${SLOTS} rows used)`,
      fix: `Add more formula rows before new events can be added. ${FULL_HELP}`,
    });
  }
  for (const [header, list] of [["Type", "Type"], ["Audience", "Audience"], ["Run again?", "RunAgain"]] as const) {
    const allowed = lists[list];
    if (!allowed?.length) continue;
    const odd = new Map<string, number[]>();
    for (const r of eventRows) {
      const val = text(r.values[header]);
      if (val && text(r.values["Event ID"]) && !allowed.includes(val)) odd.set(val, [...(odd.get(val) ?? []), r.rowNumber]);
    }
    for (const [val, rows] of odd) {
      issues.push({
        level: "check",
        title: `Events: "${header}" has "${val}", which isn't in the list`,
        detail: `Events ${rowList(rows)}. Charts group it on its own.`,
        fix: `Pick one of: ${allowed.join(", ")}.`,
      });
    }
  }

  // 3. Response rows: unknown or missing Event IDs, unreadable timestamps.
  const checkinsByEvent = new Map<string, number>();
  const feedbackByEvent = new Map<string, number>();
  const signupsByEvent = new Map<string, number>();
  const unknown = new Map<string, Map<string, number>>(); // id → tab → count
  for (const { tab, time } of RESPONSE_TABS) {
    const noEventId: number[] = [];
    const badTime: number[] = [];
    const future: number[] = [];
    for (const r of tables[tab].rows) {
      if (!hasData(r.values)) continue;
      const id = text(r.values["EventID"]);
      if (isJunkId(id)) continue; // Qualtrics test runs: skipped on purpose
      if (!id) {
        noEventId.push(r.rowNumber);
        continue;
      }
      const t = hkTimestamp(r.values[time]);
      if (t === null) badTime.push(r.rowNumber);
      else if (t > now + 86400000) future.push(r.rowNumber);
      if (!events.has(id)) {
        const byTab = unknown.get(id) ?? new Map<string, number>();
        byTab.set(tab, (byTab.get(tab) ?? 0) + 1);
        unknown.set(id, byTab);
        continue;
      }
      const counter = tab === "Checkins" ? checkinsByEvent : tab === "Feedback" ? feedbackByEvent : signupsByEvent;
      counter.set(id, (counter.get(id) ?? 0) + 1);
    }
    if (noEventId.length) {
      issues.push({
        level: "problem",
        title: `${tab}: ${s(noEventId.length, "response")} with no Event ID`,
        detail: `${tab} ${rowList(noEventId)}. ${noEventId.length === 1 ? "It isn't" : "They aren't"} counted for any event.`,
        fix: "Someone used a survey link without ?event=… (for example the bare Qualtrics link). Share the links from the event's page instead. You can type the right Event ID into those rows.",
      });
    }
    if (badTime.length) {
      issues.push({
        level: "check",
        title: `${tab}: ${s(badTime.length, "timestamp")} can't be read`,
        detail: `${tab} ${rowList(badTime)}, column "${time}".`,
        fix: "Times should look like 2026-09-11 18:30. Check the Qualtrics web service sends the date in that format.",
      });
    }
    if (future.length) {
      issues.push({
        level: "check",
        title: `${tab}: ${s(future.length, "timestamp")} in the future`,
        detail: `${tab} ${rowList(future)}.`,
        fix: "Check the Qualtrics web service sends Hong Kong time, and that nobody typed over the time.",
      });
    }
  }
  for (const [id, byTab] of unknown) {
    const total = [...byTab.values()].reduce((a, b) => a + b, 0);
    const where = [...byTab].map(([tab, n]) => `${n} in ${tab}`).join(", ");
    issues.push({
      level: isTestId(id) ? "check" : "problem",
      title: `${s(total, "response")} for an event that isn't on the Events tab: ${id}`,
      detail: `${where}. ${total === 1 ? "It isn't" : "They aren't"} counted anywhere.`,
      fix: "Usually a typo in a shared link, or an event whose ID was changed after its QR codes went out. Add the event with exactly this ID, or correct the EventID in those rows.",
    });
  }

  // 4. Answers the surveys shouldn't be able to send.
  const choice = (tab: TabName, header: string, allowed: string[] | ((v: string) => boolean), blankOk = true) => {
    const ok = typeof allowed === "function" ? allowed : (v: string) => allowed.includes(v);
    const odd = new Map<string, number[]>();
    for (const r of tables[tab].rows) {
      if (!hasData(r.values) || isJunkId(text(r.values["EventID"]))) continue;
      const v = text(r.values[header]);
      if ((!v && blankOk) || (v && ok(v))) continue;
      odd.set(v, [...(odd.get(v) ?? []), r.rowNumber]);
    }
    for (const [val, rows] of odd) {
      issues.push({
        level: "check",
        title: `${tab}: "${header}" has ${val ? `"${val.length > 30 ? `${val.slice(0, 30)}…` : val}"` : "blanks"}, which isn't an expected answer`,
        detail: `${s(rows.length, "response")} (${tab} ${rowList(rows)}). Charts count it as its own group.`,
        fix: typeof allowed === "function"
          ? "Check the answer choices in the Qualtrics survey."
          : `Expected: ${allowed.join(", ")}. If the survey's wording changed, change it back in Qualtrics, then fix the old rows in the Sheet.`,
      });
    }
  };
  choice("Signups", "Gender", ["Brother", "Sister"]);
  choice("Signups", "Status", ["Undergraduate", "Postgraduate"]);
  choice("Signups", "Year", (v) => /^Year [1-6]$/.test(v) || v === "N/A");
  if (lists.Channel?.length) choice("Signups", "Channel", lists.Channel);
  choice("Signups", "FirstMSEvent", YES_NO);
  choice("Signups", "IsGuest", YES_NO);
  choice("Feedback", "CustomAnswer", ["Yes", "No", "Not sure"]);
  choice("Suggestions", "Urgent", YES_NO);

  const numbers = (tab: TabName, header: string, lo: number, hi: number, label: string) => {
    const bad: number[] = [];
    for (const r of tables[tab].rows) {
      if (!hasData(r.values) || isJunkId(text(r.values["EventID"]))) continue;
      const raw = text(r.values[header]);
      if (!raw) continue;
      const n = num(r.values[header]);
      if (n === null || n < lo || n > hi || !Number.isInteger(n)) bad.push(r.rowNumber);
    }
    if (bad.length) {
      issues.push({
        level: "problem",
        title: `${tab}: ${s(bad.length, "value")} in "${header}" ${bad.length === 1 ? "is" : "are"} out of range`,
        detail: `${tab} ${rowList(bad)}. ${label} These skew the averages and totals.`,
        fix: "Check the Qualtrics web service sends the number (not the answer text), then correct those cells.",
      });
    }
  };
  numbers("Feedback", "Rating", 1, 5, "Should be a whole number from 1 to 5.");
  numbers("Feedback", "Recommend", 0, 10, "Should be a whole number from 0 to 10.");
  numbers("Signups", "GuestAdults", 0, 20, "Should be a whole number from 0 to 20.");
  numbers("Signups", "GuestChildren", 0, 20, "Should be a whole number from 0 to 20.");
  numbers("Checkins", "GuestsWithYou", 0, 20, "Should be a whole number from 0 to 20.");

  // 5. Silence: a survey that should be receiving answers isn't.
  const DAY = 86400000;
  for (const [id, e] of events) {
    if (isTestId(id) || !e.date) continue;
    const m = e.time.match(/^(\d{1,2}):(\d{2})/);
    const start = hkTimestamp(`${e.date} ${m ? `${m[1]}:${m[2]}` : "00:00"}`);
    if (start === null) continue;
    const end = start + (e.hours ?? 2) * 3600000;
    const checkins = checkinsByEvent.get(id) ?? 0;
    if (e.usesCheckin && now >= start + 20 * 60000 && now <= end + 2 * 3600000 && checkins === 0) {
      issues.push({
        level: "problem",
        title: `No check-ins have arrived for ${e.name}`,
        detail: `It started at ${m ? `${m[1].padStart(2, "0")}:${m[2]}` : "its start time"} today.`,
        fix: "Scan the check-in QR code from the event's page yourself. If your scan doesn't appear here after Refresh, the survey isn't reaching the Sheet: check the Qualtrics web service.",
      });
    }
    const promo = e.promo ? hkTimestamp(e.promo) : null;
    if (e.usesCheckin && promo !== null && now >= promo + 3 * DAY && now < start && (signupsByEvent.get(id) ?? 0) === 0) {
      issues.push({
        level: "check",
        title: `No sign-ups yet for ${e.name}`,
        detail: `Promoted since ${e.promo}.`,
        fix: "If people say they signed up, test the sign-up link from the event's page. Otherwise it may just need more promotion.",
      });
    }
    if (now >= end + DAY && now <= end + 14 * DAY && checkins >= 10 && (feedbackByEvent.get(id) ?? 0) === 0) {
      issues.push({
        level: "check",
        title: `No feedback for ${e.name}`,
        detail: `${s(checkins, "check-in")}, but no feedback responses.`,
        fix: "Test the feedback link from the event's page. Next time, show the feedback QR before people leave.",
      });
    }
  }

  return issues.sort((a, b) => (a.level === b.level ? 0 : a.level === "problem" ? -1 : 1));
}

/** Issues for the whole Sheet, from the same cached snapshot the pages use. */
export async function getDataHealth(): Promise<HealthIssue[]> {
  const [{ tables }, settings] = await Promise.all([getSnapshot(), getSettings()]);
  return checkHealth(tables, settings.lists, Date.now());
}
