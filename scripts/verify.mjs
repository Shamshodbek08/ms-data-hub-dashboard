/**
 * Cross-check: recompute each event's metrics from the raw tabs (Signups,
 * Checkins, Feedback) and compare them with the Events tab's formulas.
 *
 *   npm run verify
 *
 * Reads .env.local. Read-only: never writes to the Sheet. Prints counts only,
 * no names or usernames.
 */
import { google } from "googleapis";
import { buildEventLinks } from "../lib/links.ts";

const { SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY } = process.env;
if (!SHEET_ID || !GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY) {
  console.error("Missing SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY in .env.local");
  process.exit(1);
}

const auth = new google.auth.JWT({
  email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});
const sheets = google.sheets({ version: "v4", auth });
const tabs = ["Events", "Signups", "Checkins", "Feedback", "Settings"];
const res = await sheets.spreadsheets.values.batchGet({
  spreadsheetId: SHEET_ID,
  ranges: tabs.map((t) => `'${t}'`),
  valueRenderOption: "UNFORMATTED_VALUE",
  dateTimeRenderOption: "FORMATTED_STRING",
});

const table = (i) => {
  const [head = [], ...rows] = res.data.valueRanges[i].values ?? [];
  return rows.map((r) => Object.fromEntries(head.map((h, c) => [String(h).trim(), r[c] ?? ""])));
};
const [events, signups, checkins, feedback, settings] = tabs.map((_, i) => table(i));
const str = (v) => String(v ?? "").trim();
const num = (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(/,/g, "")));
const ts = (v) => {
  const m = str(v).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+08:00`) : Infinity;
};
const ok = (id) => id && !id.startsWith("${");

// First ever check-in per person.
const firstEvent = new Map();
[...checkins]
  .filter((c) => ok(str(c.EventID)) && str(c.Username))
  .sort((a, b) => ts(a.CheckedInAt) - ts(b.CheckedInAt))
  .forEach((c) => {
    const u = str(c.Username).toLowerCase();
    if (!firstEvent.has(u)) firstEvent.set(u, str(c.EventID));
  });

const round = (n, d = 0) => (n === null || Number.isNaN(n) ? null : Math.round(n * 10 ** d) / 10 ** d);
let failures = 0;
const rows = [];
for (const e of events) {
  const id = str(e["Event ID"]);
  if (!ok(id)) continue;
  const usesCheckin = str(e["Uses check-in?"]).toLowerCase() !== "no";
  const S = new Set(signups.filter((s) => str(s.EventID) === id).map((s) => str(s.Username).toLowerCase()).filter(Boolean));
  const C = new Set(checkins.filter((c) => str(c.EventID) === id).map((c) => str(c.Username).toLowerCase()).filter(Boolean));
  const came = [...S].filter((u) => C.has(u)).length;
  const fb = feedback.filter((f) => str(f.EventID) === id);
  const ratings = fb.map((f) => num(f.Rating)).filter((n) => n !== null);
  const recs = fb.map((f) => num(f.Recommend)).filter((n) => n !== null);
  const nps = recs.length ? ((recs.filter((r) => r >= 9).length - recs.filter((r) => r <= 6).length) / recs.length) * 100 : null;

  const checks = [
    ["Registrations", signups.filter((s) => str(s.EventID) === id).length, num(e["Registrations"])],
    ["Checked in", usesCheckin ? C.size : null, num(e["Checked in"])],
    ["Walk-ins", usesCheckin ? [...C].filter((u) => !S.has(u)).length : null, num(e["Walk-ins"])],
    ["Show-up %", usesCheckin && S.size ? round((came / S.size) * 100) : null, round(num(e["Show-up rate"]) * 100)],
    ["First-timers", usesCheckin ? [...firstEvent.values()].filter((x) => x === id).length : null, num(e["First-timers"])],
    ["Feedback", fb.length, num(e["Feedback responses"])],
    ["Avg rating", ratings.length ? round(ratings.reduce((a, b) => a + b, 0) / ratings.length, 1) : null, round(num(e["Avg rating (1-5)"]), 1)],
    ["Recommend", round(nps), round(num(e["Recommend score"]))],
  ];
  for (const [metric, mine, sheet] of checks) {
    const match = (mine ?? null) === (sheet ?? null) || (mine === 0 && sheet === null) || (mine === null && sheet === 0);
    if (!match) failures++;
    rows.push({ event: id, metric, recomputed: mine, sheet, match: match ? "✓" : "✗ MISMATCH" });
  }
}

// Links: the dashboard's builder vs the Sheet's link formulas (ignoring the unused &wa=1).
const setting = (label) => str(settings.find((s) => str(s.Setting).toLowerCase() === label)?.Value);
const bases = { signup: setting("sign-up survey link"), checkin: setting("check-in survey link"), feedback: setting("feedback survey link") };
const linkRows = [];
for (const e of events) {
  const id = str(e["Event ID"]);
  if (!ok(id)) continue;
  const yesNo = (v) => ["yes", "1", "true"].includes(str(v).toLowerCase());
  const mine = buildEventLinks(
    { id, name: str(e["Event name"]) || id, familyGuests: yesNo(e["Family guests?"]), paid: yesNo(e["Paid?"]), feedbackQuestion: str(e["Feedback question (optional)"]) },
    bases,
  );
  for (const [key, col] of [["signup", "Sign-up link"], ["guestSignup", "Guest sign-up link"], ["checkin", "Check-in link"], ["feedback", "Feedback link"]]) {
    const sheet = str(e[col]).replace(/&wa=1/g, "");
    const match = mine[key] === sheet;
    if (!match) {
      failures++;
      console.log(`Link mismatch ${id} ${col}\n  dashboard: ${mine[key]}\n  sheet:     ${sheet}`);
    }
    linkRows.push(match);
  }
}
console.log(`Links: ${linkRows.filter(Boolean).length}/${linkRows.length} match the Sheet's link columns.`);

const allIds = new Set(events.map((e) => str(e["Event ID"])).filter(ok));
const unique = new Set(checkins.filter((c) => allIds.has(str(c.EventID))).map((c) => str(c.Username).toLowerCase()).filter(Boolean));
console.table(rows);
console.log(`Different people checked in (events on the Events tab): ${unique.size}`);
const orphan = [...new Set([...signups, ...checkins, ...feedback].map((r) => str(r.EventID)).filter((id) => ok(id) && !allIds.has(id)))];
if (orphan.length) console.log(`Responses for IDs not on the Events tab (ignored by the dashboard): ${orphan.join(", ")}`);
console.log(failures ? `\n${failures} mismatch(es).` : "\nAll metrics match the Events tab.");
process.exit(failures ? 1 : 0);
