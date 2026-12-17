import type { Checkin, EventRecord, Feedback, Signup } from "@/lib/data";

/**
 * Pure calculations over data from lib/data. No Sheet access here.
 * Definitions follow "MS Data Hub - Project Context.md", section 3.
 */

export function mean(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/** NPS-style: (% scoring 9–10) − (% scoring 0–6), × 100. */
export function recommendScore(values: number[]): number | null {
  if (!values.length) return null;
  const promoters = values.filter((v) => v >= 9).length;
  const detractors = values.filter((v) => v <= 6).length;
  return ((promoters - detractors) / values.length) * 100;
}

/** Events on or after the semester start (all events if no start date is set). */
export function inSemester(events: EventRecord[], semesterStart: string | null): EventRecord[] {
  if (!semesterStart) return events;
  return events.filter((e) => e.date !== null && e.date >= semesterStart);
}

export type OverviewStats = {
  eventsRun: number;
  totalAttendance: number;
  uniquePeople: number;
  firstTimers: number;
  avgRating: number | null;
  recommendScore: number | null;
  feedbackCount: number;
};

/**
 * Semester headline numbers. Event-level numbers come from the Events tab's
 * verified formulas; the rest are read from the raw tabs for these events only.
 */
export function overviewStats(events: EventRecord[], checkins: Checkin[], feedback: Feedback[]): OverviewStats {
  const ids = new Set(events.map((e) => e.id));
  // The Sheet shows 0 (not blank) for events that haven't happened yet, so count only events people came to.
  const withAttendance = events.filter((e) => (e.attendance ?? 0) > 0);
  const fb = feedback.filter((f) => ids.has(f.eventId));
  const ratings = fb.map((f) => f.rating).filter((r): r is number => r !== null);
  const recs = fb.map((f) => f.recommend).filter((r): r is number => r !== null);
  return {
    eventsRun: withAttendance.length,
    totalAttendance: withAttendance.reduce((s, e) => s + (e.attendance ?? 0), 0),
    uniquePeople: new Set(checkins.filter((c) => ids.has(c.eventId) && c.username).map((c) => c.username)).size,
    firstTimers: events.reduce((s, e) => s + (e.firstTimers ?? 0), 0),
    avgRating: mean(ratings),
    recommendScore: recommendScore(recs),
    feedbackCount: fb.length,
  };
}

export type AttendanceBreakdown = {
  id: string;
  name: string;
  date: string | null;
  firstTimers: number;
  returning: number;
  /** Guests brought along, or the head count for events without check-in. */
  other: number;
  total: number;
};

export function attendanceBreakdown(events: EventRecord[]): AttendanceBreakdown[] {
  return events
    .filter((e) => (e.attendance ?? 0) > 0)
    .map((e) => {
      const total = e.attendance ?? 0;
      const checked = e.usesCheckin ? (e.checkedIn ?? 0) : 0;
      const first = e.usesCheckin ? Math.min(e.firstTimers ?? 0, checked) : 0;
      return {
        id: e.id,
        name: e.name,
        date: e.date,
        firstTimers: first,
        returning: Math.max(checked - first, 0),
        other: Math.max(total - checked, 0),
        total,
      };
    });
}

/** Count values, most common first. Category names are read from the data, never hard-coded. */
export function countBy<T>(items: T[], key: (t: T) => string): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const it of items) {
    const k = key(it).trim();
    if (k) map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function topChannels(events: EventRecord[], signups: Signup[]) {
  const ids = new Set(events.map((e) => e.id));
  return countBy(
    signups.filter((s) => ids.has(s.eventId)),
    (s) => s.channel,
  );
}

export function ratingByType(events: EventRecord[], feedback: Feedback[]) {
  const typeOf = new Map(events.map((e) => [e.id, e.type || "No type"]));
  const groups = new Map<string, number[]>();
  for (const f of feedback) {
    const type = typeOf.get(f.eventId);
    if (type === undefined || f.rating === null) continue;
    groups.set(type, [...(groups.get(type) ?? []), f.rating]);
  }
  return [...groups.entries()]
    .map(([label, ratings]) => ({ label, avg: mean(ratings) ?? 0, count: ratings.length }))
    .sort((a, b) => b.avg - a.avg);
}

/** Star ratings 1–5 with counts (always all five, so gaps are visible). */
export function ratingDistribution(feedback: Feedback[]) {
  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: feedback.filter((f) => f.rating !== null && Math.round(f.rating) === stars).length,
  }));
}

export type SignupCheckinSplit = {
  signedUpPeople: number;
  cameAfterSignup: number;
  noShows: number;
  walkIns: number;
  checkedInPeople: number;
  showUpRate: number | null;
};

/** Compares HKUST sign-ups with check-ins by username (guests have no username). */
export function signupCheckinSplit(signups: Signup[], checkins: Checkin[]): SignupCheckinSplit {
  const signed = new Set(signups.map((s) => s.username).filter(Boolean));
  const checked = new Set(checkins.map((c) => c.username).filter(Boolean));
  const came = [...signed].filter((u) => checked.has(u)).length;
  return {
    signedUpPeople: signed.size,
    cameAfterSignup: came,
    noShows: signed.size - came,
    walkIns: [...checked].filter((u) => !signed.has(u)).length,
    checkedInPeople: checked.size,
    showUpRate: signed.size ? came / signed.size : null,
  };
}

/** For each event, people whose first ever check-in was that event. */
export function firstTimersByEvent(checkins: Checkin[]): Map<string, number> {
  const first = new Map<string, Checkin>();
  const ordered = [...checkins]
    .filter((c) => c.username)
    .sort((a, b) => (a.checkedInAt ?? Infinity) - (b.checkedInAt ?? Infinity));
  for (const c of ordered) if (!first.has(c.username)) first.set(c.username, c);
  const out = new Map<string, number>();
  for (const c of first.values()) out.set(c.eventId, (out.get(c.eventId) ?? 0) + 1);
  return out;
}

/** Answers to an event's custom feedback question, in a sensible order. */
export function customAnswers(feedback: Feedback[]) {
  const counts = countBy(feedback, (f) => f.customAnswer);
  const order = ["yes", "no", "not sure"];
  return counts.sort((a, b) => {
    const ia = order.indexOf(a.label.toLowerCase());
    const ib = order.indexOf(b.label.toLowerCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || b.count - a.count;
  });
}
