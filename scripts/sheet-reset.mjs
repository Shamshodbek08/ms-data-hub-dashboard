/**
 * Empty the Sheet's data, keeping every formula, header, setting and format.
 *
 *   npm run sheet:reset -- --yes                              clear all data
 *   npm run sheet:reset -- --yes --semester-start=2027-02-01  …and set Settings B2
 *
 * Clears:
 *   - Events: the input columns (A–Z, green + amber) of rows 2–61. The grey formula
 *     columns stay and go blank by themselves.
 *   - Signups, Checkins, Feedback, Suggestions: every row under the header.
 * Never touches: Settings (except B2 when asked), Users, README, Dashboard, Channels.
 *
 * Make a backup first: the owner opens the Sheet → File → Make a copy.
 * Reads .env.local. Prints counts only, never names.
 */
import { google } from "googleapis";

const args = process.argv.slice(2);
const yes = args.includes("--yes");
const semesterArg = args.find((a) => a.startsWith("--semester-start="))?.split("=")[1];

const { SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY } = process.env;
if (!SHEET_ID || !GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY) {
  console.error("Missing SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY in .env.local");
  process.exit(1);
}
if (semesterArg && !/^\d{4}-\d{2}-\d{2}$/.test(semesterArg)) {
  console.error("--semester-start must look like 2027-02-01");
  process.exit(1);
}

const auth = new google.auth.JWT({
  email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

// The 26 input columns, in Sheet order (A–Z). Checked against the live headers before clearing.
const EVENT_INPUT_HEADERS = [
  "Event ID", "Event name", "Date", "Start time", "Duration (h)", "Type", "Audience", "Venue", "On campus?",
  "Price (HK$)", "Quota", "Promotion start", "Main channels used", "Partner", "Family guests?", "Paid?",
  "WhatsApp?", "Feedback question (optional)", "Uses check-in?", "Head count (no check-in only)",
  "Budget (HK$)", "Actual cost (HK$)", "Income (HK$)", "What worked", "What to change", "Run again?",
];
const RAW_TABS = ["Signups", "Checkins", "Feedback", "Suggestions"];

const res = await sheets.spreadsheets.values.batchGet({
  spreadsheetId: SHEET_ID,
  ranges: ["'Events'!A1:Z61", ...RAW_TABS.map((t) => `'${t}'!A1:Z`), "'Settings'!B2"],
  valueRenderOption: "FORMATTED_VALUE",
});
const [events, ...rest] = res.data.valueRanges.map((v) => v.values ?? []);
const raw = rest.slice(0, RAW_TABS.length);
const currentStart = rest[RAW_TABS.length]?.[0]?.[0] ?? "(empty)";

const headers = events[0] ?? [];
const mismatch = EVENT_INPUT_HEADERS.findIndex((h, i) => headers[i] !== h);
if (mismatch !== -1) {
  console.error(`Stopped: Events column ${mismatch + 1} is "${headers[mismatch]}", expected "${EVENT_INPUT_HEADERS[mismatch]}". Nothing was changed.`);
  process.exit(1);
}

const eventCount = events.slice(1).filter((r) => (r[0] ?? "") !== "").length;
console.log("This will clear:");
console.log(`  Events: ${eventCount} event(s) (input columns A–Z of rows 2–61)`);
RAW_TABS.forEach((t, i) => console.log(`  ${t}: ${Math.max(0, raw[i].length - 1)} row(s)`));
if (semesterArg) console.log(`  Settings B2 (semester start): ${currentStart} → ${semesterArg}`);

if (!yes) {
  console.log("\nDry run: nothing changed. Add --yes to clear.");
  process.exit(0);
}

await sheets.spreadsheets.values.batchClear({
  spreadsheetId: SHEET_ID,
  requestBody: { ranges: ["'Events'!A2:Z61", ...RAW_TABS.map((t) => `'${t}'!A2:Z`)] },
});
if (semesterArg) {
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: "'Settings'!B2",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[semesterArg]] },
  });
}
console.log("\nDone. The Sheet's data is empty; formulas, headers and settings are untouched.");
