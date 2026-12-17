/**
 * Fill an EMPTY Sheet with made-up example data: 5 events from autumn 2026, with
 * sign-ups, check-ins, feedback, wrap-ups and suggestions. For demos and practice.
 *
 *   npm run sheet:reset -- --yes     first, to empty the Sheet
 *   npm run sheet:demo -- --yes      then this
 *
 * SAMPLE DATA. Every name and username is invented. Wipe it (sheet:reset) before real
 * events, or it mixes into the real numbers. Refuses to run if the Sheet has any data.
 * Also sets Settings B2 (semester start) to 2026-09-01 so the events count as
 * "this semester". The same seed always produces the same data.
 */
import { google } from "googleapis";

const yes = process.argv.includes("--yes");
const SEMESTER_START = "2026-09-01";

const { SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY } = process.env;
if (!SHEET_ID || !GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY) {
  console.error("Missing SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY in .env.local");
  process.exit(1);
}

// ---------- deterministic randomness ----------
let seed = 20260911;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const chance = (p) => rand() < p;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
function weighted(pairs) {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of pairs) if ((r -= w) <= 0) return v;
  return pairs[pairs.length - 1][0];
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Sheets date-time serial for a Hong Kong local time (the Sheet stores local times).
const serial = (iso, hh = 0, mm = 0) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) / 86400000 + 25569;
};
const MIN = 1 / 1440;
/** People don't fill in forms between 1am and 8am: move those to the same day's daytime, staying before `limit`. */
function awake(t, limit = Infinity) {
  const day = Math.floor(t);
  const hour = (t - day) * 24;
  if (hour < 1 || hour >= 8) return t;
  let moved = day + (9 + rand() * 14) / 24;
  if (moved >= limit) moved = day - 1 + (21 + rand() * 2.9) / 24; // the evening before
  return moved;
}

// ---------- invented members ----------
const BROTHER_FIRST = ["Ahmad", "Bilal", "Hamza", "Yusuf", "Ibrahim", "Omar", "Zaid", "Imran", "Faisal", "Arif", "Hassan", "Rizwan", "Danial", "Farhan", "Haris", "Idris", "Karim", "Musa", "Nabil", "Rayyan", "Salman", "Tariq", "Umar", "Yahya", "Zubair", "Adam", "Anas", "Ilyas", "Jamal", "Luqman", "Ma Jun", "Ho Wing", "Daniyar", "Timur", "Aziz", "Rahim", "Fikri", "Hafiz", "Irfan", "Syafiq", "Amir", "Kamal", "Sami", "Walid", "Yasin", "Ehsan", "Junaid", "Talha", "Usman", "Waqas", "Nurlan", "Dilshod"];
const SISTER_FIRST = ["Aisha", "Fatima", "Maryam", "Zainab", "Khadija", "Sumaya", "Amina", "Hafsa", "Iman", "Nadia", "Sara", "Huda", "Layla", "Noor", "Rania", "Safiya", "Yasmin", "Zahra", "Alya", "Farah", "Hana", "Inaya", "Jannah", "Lina", "Malak", "Nur", "Ma Li", "Ho Yan", "Aigerim", "Madina", "Nurul", "Siti", "Aliya", "Dina", "Mehreen", "Sana", "Hiba", "Amal", "Lubna", "Rukhsar", "Kamila", "Dilnoza", "Shirin", "Elif"];
const LAST = ["Khan", "Ahmed", "Hussain", "Ali", "Malik", "Rahman", "Abdullah", "Ismail", "Hassan", "Chaudhry", "Siddiqui", "Qureshi", "Sheikh", "Mohamed", "Yusuf", "Karimov", "Saidova", "Nurmagambetov", "Tan", "Lim", "Wong", "Ma", "Ho", "Ibrahim", "Hamid", "Aziz", "Rashid", "Farooq", "Iqbal", "Mirza", "Abbas", "Hakim", "Salleh", "Rosli", "Pratama", "Hidayat", "Saleh", "Haddad", "Demir", "Yilmaz", "Osman", "Bakr", "Noor", "Latif"];

const usernames = new Set();
function makeUsername(first, last) {
  const base = (first.split(" ")[0][0] + last).toLowerCase().replace(/[^a-z]/g, "");
  let u = base;
  let n = 0;
  while (usernames.has(u)) u = base + "abcdefghij"[n++];
  usernames.add(u);
  return u;
}
const usedNames = new Set();
function makePerson(gender) {
  let first, last, full;
  do {
    first = pick(gender === "Brother" ? BROTHER_FIRST : SISTER_FIRST);
    last = pick(LAST);
    full = `${first} ${last}`;
  } while (usedNames.has(full));
  usedNames.add(full);
  const pg = chance(0.2);
  return {
    fullName: full,
    username: makeUsername(first, last),
    gender,
    status: pg ? "Postgraduate" : "Undergraduate",
    year: pg ? "N/A" : weighted([["Year 1", 4], ["Year 2", 2.5], ["Year 3", 2], ["Year 4", 1.5]]),
    engagement: rand(), // how often they come to things
    lateJoiner: chance(0.18), // only shows up later in the semester
    attended: false,
  };
}
const people = [...Array.from({ length: 52 }, () => makePerson("Brother")), ...Array.from({ length: 44 }, () => makePerson("Sister"))];

// ---------- the 5 events ----------
const EVENTS = [
  {
    id: "2026-09-WELCOME-1", name: "Welcome Night", date: "2026-09-11", time: [18, 30], hours: 3,
    type: "Big gathering", audience: "All", venue: "LG1 Multi-function Room", onCampus: "Yes", price: 0, quota: 80,
    promo: "2026-09-01", channels: ["Instagram post", "WhatsApp group", "Booth"], partner: "", family: "No", paid: "No",
    whatsapp: "Yes", question: "Did you hear about our weekly halaqas tonight?", usesCheckin: "Yes",
    signups: 72, showUp: 0.86, walkIns: 6, feedbackRate: 0.45, ratingMean: 4.4,
    wrap: { headCount: "", budget: 1500, cost: 1380, income: 0, worked: "Great turnout from first-years. The ice-breaker games kept people talking.", change: "Start on time. Order more food, it ran out by 8pm.", runAgain: "Yes" },
    keep: ["The games", "Meeting other Muslim students", "The food", "The welcome talk", "Friendly atmosphere"],
    change: ["More food", "Start on time", "Bigger room", "Name tags"],
  },
  {
    id: "2026-10-HALAQA-1", name: "Sisters' Halaqa", date: "2026-10-07", time: [19, 0], hours: 1.5,
    type: "Religious & learning", audience: "Sisters", venue: "Room 2465", onCampus: "Yes", price: 0, quota: 30,
    promo: "2026-09-28", channels: ["WhatsApp group", "Instagram story or reel"], partner: "", family: "No", paid: "No",
    whatsapp: "Yes", question: "", usesCheckin: "Yes",
    signups: 24, showUp: 0.9, walkIns: 2, feedbackRate: 0.5, ratingMean: 4.7,
    wrap: { headCount: "", budget: 300, cost: 240, income: 0, worked: "Small group, so everyone joined the discussion.", change: "Book a bigger room and share the topic in advance.", runAgain: "Yes" },
    keep: ["The discussion", "Small group", "The speaker", "Tea and dates"],
    change: ["Bigger room", "Share the topic earlier", "Make it longer"],
  },
  {
    id: "2026-10-HIKE-1", name: "Brothers' Hike: Dragon's Back", date: "2026-10-24", time: [9, 0], hours: 5,
    type: "Community", audience: "Brothers", venue: "Dragon's Back, Shek O", onCampus: "No", price: 0, quota: 30,
    promo: "2026-10-12", channels: ["WhatsApp group", "Friend"], partner: "", family: "No", paid: "No",
    whatsapp: "Yes", question: "Would you join a monthly hike?", usesCheckin: "Yes",
    signups: 27, showUp: 0.78, walkIns: 2, feedbackRate: 0.5, ratingMean: 4.5,
    wrap: { headCount: "", budget: 400, cost: 350, income: 0, worked: "Good bonding, and the pace suited beginners.", change: "Send the meeting point map the night before.", runAgain: "Yes" },
    keep: ["The view", "Praying Dhuhr together at the top", "Good pace", "Meeting new brothers"],
    change: ["Clearer meeting point", "Start earlier", "Bring more water"],
  },
  {
    id: "2026-11-BOOTH-1", name: "Islamic Awareness Booth", date: "2026-11-11", time: [11, 0], hours: 6,
    type: "Outreach", audience: "All", venue: "Atrium", onCampus: "Yes", price: 0, quota: "",
    promo: "2026-11-04", channels: ["Instagram post", "Poster"], partner: "", family: "No", paid: "No",
    whatsapp: "No", question: "", usesCheckin: "No",
    signups: 0, showUp: 0, walkIns: 0, feedbackCount: 14, ratingMean: 4.2,
    wrap: { headCount: 140, budget: 800, cost: 720, income: 0, worked: "Free dates and name-in-Arabic calligraphy drew a crowd.", change: "More volunteers for the lunch rush. Leaflets in Chinese too.", runAgain: "Yes with changes" },
    keep: ["Calligraphy", "Friendly volunteers", "Free dates", "Q&A corner"],
    change: ["More leaflets", "Chinese materials", "More volunteers at lunchtime"],
  },
  {
    id: "2026-12-DINNER-1", name: "End-of-Term Family Dinner", date: "2026-12-05", time: [18, 30], hours: 3,
    type: "Big gathering", audience: "All", venue: "Halal restaurant, Tsim Sha Tsui", onCampus: "No", price: 50, quota: 70,
    promo: "2026-11-20", channels: ["Instagram post", "WhatsApp group", "Newsletter"], partner: "", family: "Yes", paid: "Yes",
    whatsapp: "Yes", question: "Was the food portion enough?", usesCheckin: "Yes",
    signups: 56, guestSignups: 3, showUp: 0.9, walkIns: 3, feedbackRate: 0.42, ratingMean: 4.3,
    wrap: { headCount: "", budget: 4000, cost: 4350, income: 3100, worked: "Families loved it, and the kids' corner was a hit.", change: "Collect payment before the day. Book a bigger space.", runAgain: "Yes with changes" },
    keep: ["The food", "Bringing family", "Kids' corner", "End-of-term reflections"],
    change: ["Bigger venue", "Pay online beforehand", "Less waiting for food"],
  },
];

// ---------- generate responses ----------
const signupRows = [];
const checkinRows = [];
const feedbackRows = [];
const DIET = ["No nuts", "Vegetarian", "Seafood allergy", "No spicy food", "Lactose intolerant"];

function eligible(ev, person) {
  if (ev.audience === "Sisters") return person.gender === "Sister";
  if (ev.audience === "Brothers") return person.gender === "Brother";
  return true;
}

EVENTS.forEach((ev, idx) => {
  const start = serial(ev.date, ev.time[0], ev.time[1]);
  const promoStart = serial(ev.promo, 9, 0);
  const pool = people.filter((p) => eligible(ev, p) && !(p.lateJoiner && idx < 2));

  // Who signs up: first-years dominate Welcome Night, engaged members later on.
  const score = (p) => (idx === 0 ? (p.year === "Year 1" ? 2 : 0.6) : 0.3 + p.engagement * 1.7) * (0.5 + rand());
  const signedUp = [...pool].sort((a, b) => score(b) - score(a)).slice(0, ev.signups);

  for (const p of signedUp) {
    const t = awake(promoStart + rand() ** 0.6 * (start - promoStart - 0.1), start - 0.05); // more sign-ups closer to the day
    const adults = ev.family === "Yes" && chance(0.35) ? int(0, 2) : 0;
    const children = ev.family === "Yes" && chance(0.3) ? int(1, 3) : 0;
    signupRows.push([
      Math.round(t / MIN) * MIN, ev.id, p.username, p.fullName, p.status, p.year, p.gender,
      weighted(ev.channels.map((c, i) => [c, ev.channels.length - i + 1]).concat([["Friend", 1]])),
      p.attended ? "No" : (idx === 0 && p.year !== "Year 1" && chance(0.6) ? "No" : "Yes"),
      ev.family === "Yes" ? adults : null, ev.family === "Yes" ? children : null, null,
      ev.family === "Yes" && chance(0.25) ? pick(DIET) : chance(0.06) ? pick(DIET) : null,
    ]);
    p._guests = adults + children;
  }
  for (let g = 0; g < (ev.guestSignups ?? 0); g++) {
    // Guest-link sign-ups: no HKUST login, so no username.
    const first = pick([...BROTHER_FIRST, ...SISTER_FIRST]);
    const t = awake(promoStart + rand() * (start - promoStart - 0.2), start - 0.05);
    signupRows.push([Math.round(t / MIN) * MIN, ev.id, null, `${first} ${pick(LAST)}`, null, null, null, "Friend", "Yes", 1, 0, "Yes", null]);
  }

  if (ev.usesCheckin === "No") {
    // Booth: no check-in, anonymous feedback from visitors.
    for (let i = 0; i < ev.feedbackCount; i++) feedbackRows.push(feedback(ev, start));
    return;
  }

  const came = signedUp.filter(() => chance(ev.showUp));
  const walkIns = shuffle(pool.filter((p) => !signedUp.includes(p))).slice(0, ev.walkIns);
  const scans = [];
  for (const p of [...came, ...walkIns]) {
    const guests = ev.family === "Yes" ? Math.max(0, (p._guests ?? 0) + (chance(0.15) ? -1 : 0)) : idx === 0 && chance(0.04) ? 1 : 0;
    const t = start + int(-25, 40) * MIN;
    scans.push([t, ev.id, p.username, guests]);
    p.attended = true;
  }
  // A couple of people scan twice (the Sheet counts them once).
  for (const s of shuffle(scans).slice(0, idx === 0 ? 2 : idx === 4 ? 1 : 0)) scans.push([s[0] + int(1, 3) * MIN, s[1], s[2], s[3]]);
  scans.sort((a, b) => a[0] - b[0]);
  checkinRows.push(...scans.map((s) => [Math.round(s[0] / MIN) * MIN, s[1], s[2], s[3]]));

  const attendees = came.length + walkIns.length;
  const n = Math.round(attendees * ev.feedbackRate);
  for (let i = 0; i < n; i++) feedbackRows.push(feedback(ev, start));
});

function feedback(ev, start) {
  const end = start + ev.hours / 24;
  const t = awake(end + (chance(0.7) ? int(5, 120) : int(120, 2600)) * MIN);
  let rating = Math.round(ev.ratingMean + (rand() - 0.5) * 1.6 + (chance(0.06) ? -1.5 : 0));
  rating = Math.min(5, Math.max(2, rating));
  const recommend = Math.min(10, Math.max(3, rating * 2 + int(-1, 1) - (rating < 4 ? 1 : 0)));
  return [
    Math.round(t / MIN) * MIN, ev.id, rating, recommend,
    chance(0.6) ? pick(ev.keep) : null,
    chance(0.45) ? pick(ev.change) : null,
    ev.question || null,
    ev.question ? weighted([["Yes", 6], ["No", 2], ["Not sure", 1.5]]) : null,
  ];
}

signupRows.sort((a, b) => a[0] - b[0]);
feedbackRows.sort((a, b) => a[0] - b[0]);

const S = (iso, h, m) => serial(iso, h, m);
const suggestionRows = [
  [S("2026-09-15", 13, 20), "Prayer room", "The brothers' prayer room gets very crowded at Jumu'ah. Could we ask for a second room on Fridays?", "No", null, null, "Done", "Booked Room 1104 for Friday overflow with the Students' Union. Announced on WhatsApp."],
  [S("2026-09-22", 21, 5), "Events", "Could we have a weekly Arabic reading circle for beginners?", "No", null, null, "In progress", "Looking for a volunteer teacher. Poll sent to members."],
  [S("2026-10-05", 8, 40), "Welfare", "The wudu area near the prayer room floods often and the floor is slippery. Someone could fall.", "Yes", "wudu.area@example.com", null, "Done", "Reported to the Facilities Management Office. Mats added and drain fixed on 14 Oct."],
  [S("2026-10-19", 22, 15), "Communication", "Please post event details earlier. A week's notice is hard for students with labs.", "No", null, null, "Done", "Events are now announced at least 10 days ahead."],
  [S("2026-11-02", 18, 0), "Events", "A sisters' sports afternoon (badminton?) would be great.", "No", null, null, "In progress", "Asked the Sports Centre for a sisters-only booking slot."],
  [S("2026-11-18", 12, 30), "Something else", "Could MS share a list of halal food options near campus?", "No", null, null, null, null],
  [S("2026-12-01", 16, 45), "Prayer room", "The sisters' prayer room has no clock or prayer timetable.", "No", null, null, null, null],
  [S("2026-12-09", 23, 10), "Welfare", "Exam stress is really high this month. Maybe a short talk, or a quiet study space during finals?", "Yes", "finals.help@example.com", null, null, null],
  [S("2026-12-14", 20, 25), "Events", "Loved the family dinner! Can we do one in the spring semester too?", "No", null, null, null, null],
];

const eventRows = EVENTS.map((e) => [
  `'${e.id}`, e.name, e.date, `${String(e.time[0]).padStart(2, "0")}:${String(e.time[1]).padStart(2, "0")}`, e.hours, e.type, e.audience,
  e.venue, e.onCampus, e.price, e.quota, e.promo, e.channels.join(", "), e.partner, e.family, e.paid, e.whatsapp, e.question,
  e.usesCheckin, e.wrap.headCount, e.wrap.budget, e.wrap.cost, e.wrap.income, e.wrap.worked, e.wrap.change, e.wrap.runAgain,
]);

// ---------- write ----------
const auth = new google.auth.JWT({
  email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });
const RAW_TABS = ["Signups", "Checkins", "Feedback", "Suggestions"];
const EVENT_INPUT_HEADERS = [
  "Event ID", "Event name", "Date", "Start time", "Duration (h)", "Type", "Audience", "Venue", "On campus?",
  "Price (HK$)", "Quota", "Promotion start", "Main channels used", "Partner", "Family guests?", "Paid?",
  "WhatsApp?", "Feedback question (optional)", "Uses check-in?", "Head count (no check-in only)",
  "Budget (HK$)", "Actual cost (HK$)", "Income (HK$)", "What worked", "What to change", "Run again?",
];
const RAW_HEADERS = {
  Signups: ["SubmittedAt", "EventID", "Username", "FullName", "Status", "Year", "Gender", "Channel", "FirstMSEvent", "GuestAdults", "GuestChildren", "IsGuest", "DietaryNotes"],
  Checkins: ["CheckedInAt", "EventID", "Username", "GuestsWithYou"],
  Feedback: ["SubmittedAt", "EventID", "Rating", "Recommend", "Keep", "Change", "CustomQuestion", "CustomAnswer"],
  Suggestions: ["SubmittedAt", "Topic", "Message", "Urgent", "ReplyEmail", "ShareOK", "Status (welfare team)", "Action taken"],
};

const check = await sheets.spreadsheets.values.batchGet({
  spreadsheetId: SHEET_ID,
  ranges: ["'Events'!A1:Z61", ...RAW_TABS.map((t) => `'${t}'!A1:Z`)],
});
const [ev, ...raws] = check.data.valueRanges.map((v) => v.values ?? []);
const problems = [];
EVENT_INPUT_HEADERS.forEach((h, i) => ev[0]?.[i] !== h && problems.push(`Events column ${i + 1} should be "${h}"`));
RAW_TABS.forEach((t, i) => RAW_HEADERS[t].forEach((h, c) => raws[i][0]?.[c] !== h && problems.push(`${t} column ${c + 1} should be "${h}"`)));
if (ev.slice(1).some((r) => r.some((v) => v !== ""))) problems.push("Events already has data in rows 2–61");
RAW_TABS.forEach((t, i) => raws[i].length > 1 && problems.push(`${t} already has ${raws[i].length - 1} row(s)`));
if (problems.length) {
  console.error("Stopped, nothing was written:\n  " + problems.join("\n  ") + "\nEmpty the Sheet first with: npm run sheet:reset -- --yes");
  process.exit(1);
}

console.log("Example data to write (SAMPLE DATA, invented names):");
console.log(`  Events: ${eventRows.length} | Signups: ${signupRows.length} | Checkins: ${checkinRows.length} | Feedback: ${feedbackRows.length} | Suggestions: ${suggestionRows.length}`);
console.log(`  Settings B2 (semester start) → ${SEMESTER_START}`);
if (!yes) {
  console.log("\nDry run: nothing written. Add --yes to write.");
  process.exit(0);
}

await sheets.spreadsheets.values.batchUpdate({
  spreadsheetId: SHEET_ID,
  requestBody: {
    valueInputOption: "USER_ENTERED", // same as the dashboard's forms
    data: [
      { range: "'Events'!A2", values: eventRows },
      { range: "'Settings'!B2", values: [[SEMESTER_START]] },
    ],
  },
});
await sheets.spreadsheets.values.batchUpdate({
  spreadsheetId: SHEET_ID,
  requestBody: {
    valueInputOption: "RAW", // like survey responses: numbers stay numbers, text stays text
    data: [
      { range: "'Signups'!A2", values: signupRows },
      { range: "'Checkins'!A2", values: checkinRows },
      { range: "'Feedback'!A2", values: feedbackRows },
      { range: "'Suggestions'!A2", values: suggestionRows },
    ],
  },
});

// Show timestamps as "yyyy-mm-dd hh:mm", like the rows the surveys write.
const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: "sheets.properties(title,sheetId)" });
const idOf = (t) => meta.data.sheets.find((s) => s.properties.title === t).properties.sheetId;
await sheets.spreadsheets.batchUpdate({
  spreadsheetId: SHEET_ID,
  requestBody: {
    requests: RAW_TABS.map((t) => ({
      repeatCell: {
        range: { sheetId: idOf(t), startRowIndex: 1, endRowIndex: 2003, startColumnIndex: 0, endColumnIndex: 1 },
        cell: { userEnteredFormat: { numberFormat: { type: "DATE_TIME", pattern: "yyyy-mm-dd hh:mm" } } },
        fields: "userEnteredFormat.numberFormat",
      },
    })),
  },
});
console.log("\nDone. Remember: this is sample data. Run sheet:reset before real events.");
