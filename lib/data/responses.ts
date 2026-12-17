import "server-only";
import { hkTimestamp, isJunkId, num, text, yes } from "./parse";
import { getSnapshot } from "./snapshot";

/**
 * Raw survey responses (Signups, Checkins, Feedback). Rows with junk ${...}
 * event IDs are skipped; blank timestamps become null instead of crashing.
 */

export type Signup = {
  submittedAt: number | null;
  eventId: string;
  username: string; // blank for guests
  fullName: string;
  status: string;
  year: string;
  gender: string;
  channel: string;
  firstMsEvent: boolean | null;
  guests: number;
  isGuest: boolean;
  dietaryNotes: string;
};

export type Checkin = {
  checkedInAt: number | null;
  eventId: string;
  username: string;
  guestsWithYou: number;
};

/** Anonymous. Never linked to a person. */
export type Feedback = {
  submittedAt: number | null;
  eventId: string;
  rating: number | null; // 1–5
  recommend: number | null; // 0–10
  keep: string;
  change: string;
  customQuestion: string;
  customAnswer: string;
};

function clean<T extends { eventId: string }>(rows: T[], eventId?: string): T[] {
  return rows.filter((r) => r.eventId && !isJunkId(r.eventId) && (!eventId || r.eventId === eventId));
}

export async function getSignups(eventId?: string): Promise<Signup[]> {
  const { tables } = await getSnapshot();
  return clean(
    tables.Signups.rows.map(({ values: v }) => ({
      submittedAt: hkTimestamp(v["SubmittedAt"]),
      eventId: text(v["EventID"]),
      username: text(v["Username"]).toLowerCase(),
      fullName: text(v["FullName"]),
      status: text(v["Status"]),
      year: text(v["Year"]),
      gender: text(v["Gender"]),
      channel: text(v["Channel"]),
      firstMsEvent: text(v["FirstMSEvent"]) ? yes(v["FirstMSEvent"]) : null,
      guests: (num(v["GuestAdults"]) ?? 0) + (num(v["GuestChildren"]) ?? 0),
      isGuest: yes(v["IsGuest"]),
      dietaryNotes: text(v["DietaryNotes"]),
    })),
    eventId,
  );
}

export async function getCheckins(eventId?: string): Promise<Checkin[]> {
  const { tables } = await getSnapshot();
  return clean(
    tables.Checkins.rows.map(({ values: v }) => ({
      checkedInAt: hkTimestamp(v["CheckedInAt"]),
      eventId: text(v["EventID"]),
      username: text(v["Username"]).toLowerCase(),
      guestsWithYou: num(v["GuestsWithYou"]) ?? 0,
    })),
    eventId,
  );
}

export async function getFeedback(eventId?: string): Promise<Feedback[]> {
  const { tables } = await getSnapshot();
  return clean(
    tables.Feedback.rows.map(({ values: v }) => ({
      submittedAt: hkTimestamp(v["SubmittedAt"]),
      eventId: text(v["EventID"]),
      rating: num(v["Rating"]),
      recommend: num(v["Recommend"]),
      keep: text(v["Keep"]),
      change: text(v["Change"]),
      customQuestion: text(v["CustomQuestion"]),
      customAnswer: text(v["CustomAnswer"]),
    })),
    eventId,
  );
}

/** When the data was last fetched from Google (for the "Updated" label). */
export async function getLastUpdated(): Promise<number> {
  return (await getSnapshot()).loadedAt;
}
