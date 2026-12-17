"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import {
  EventWriteError,
  SHEET_CACHE_TAG,
  createEvent,
  getExistingEventIds,
  isSheetConfigured,
  updateEventDetails,
  wrapUpEvent,
  type EventDetailsInput,
  type WrapUpInput,
} from "@/lib/data";
import { EVENT_ID_PATTERN } from "@/lib/event-id";

export type FormResult = { error: string; fields?: Record<string, string> } | null;

class FieldError extends Error {
  constructor(
    public field: string,
    message: string,
  ) {
    super(message);
  }
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const bool = (fd: FormData, k: string) => fd.get(k) === "yes";

function optionalNumber(fd: FormData, k: string, label: string, opts: { integer?: boolean } = {}): number | null {
  const raw = str(fd, k).replace(/,/g, "");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new FieldError(k, `${label} must be a number, 0 or more.`);
  if (opts.integer && !Number.isInteger(n)) throw new FieldError(k, `${label} must be a whole number.`);
  return n;
}

function optionalDate(fd: FormData, k: string, label: string): string | null {
  const v = str(fd, k);
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new FieldError(k, `${label} isn't a valid date.`);
  return v;
}

function maxLen(v: string, k: string, label: string, n = 300): string {
  if (v.length > n) throw new FieldError(k, `${label} is too long (max ${n} characters).`);
  return v;
}

function fail(err: unknown): FormResult {
  if (err instanceof FieldError) return { error: err.message, fields: { [err.field]: err.message } };
  if (err instanceof EventWriteError) return { error: err.message };
  console.error(err);
  return { error: "Couldn't save to the Google Sheet. Nothing was changed. Try again in a minute." };
}

async function requireEditor() {
  const user = await requireUser();
  if (!can.editEvents(user.role)) redirect("/events");
  return user;
}

/** The before-event fields, shared by New event and Edit details. */
function parseDetails(fd: FormData): EventDetailsInput {
  const name = maxLen(str(fd, "name"), "name", "Event name", 120);
  if (!name) throw new FieldError("name", "Give the event a name.");
  const date = optionalDate(fd, "date", "Date");
  if (!date) throw new FieldError("date", "Choose the event date.");
  const startTime = str(fd, "startTime");
  if (startTime && !/^\d{2}:\d{2}$/.test(startTime)) throw new FieldError("startTime", "Start time must look like 18:15.");
  const promotionStart = optionalDate(fd, "promotionStart", "Promotion start");
  if (promotionStart && promotionStart > date) throw new FieldError("promotionStart", "Promotion start should be on or before the event date.");

  return {
    name,
    date,
    startTime,
    durationHours: optionalNumber(fd, "durationHours", "Duration"),
    type: maxLen(str(fd, "type"), "type", "Type", 80),
    audience: maxLen(str(fd, "audience"), "audience", "Audience", 80),
    venue: maxLen(str(fd, "venue"), "venue", "Venue", 120),
    onCampus: bool(fd, "onCampus"),
    price: optionalNumber(fd, "price", "Price"),
    quota: optionalNumber(fd, "quota", "Quota", { integer: true }),
    promotionStart,
    mainChannels: maxLen(fd.getAll("channels").map(String).filter(Boolean).join(", "), "channels", "Channels"),
    partner: maxLen(str(fd, "partner"), "partner", "Partner", 120),
    familyGuests: bool(fd, "familyGuests"),
    paid: bool(fd, "paid"),
    whatsapp: bool(fd, "whatsapp"),
    feedbackQuestion: maxLen(str(fd, "feedbackQuestion"), "feedbackQuestion", "Feedback question", 200),
    usesCheckin: bool(fd, "usesCheckin"),
  };
}

export async function createEventAction(_prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireEditor();
  if (!isSheetConfigured()) return { error: "The Google Sheet isn't connected." };

  let id: string;
  try {
    id = str(fd, "id").toUpperCase();
    if (!EVENT_ID_PATTERN.test(id)) throw new FieldError("id", "Event ID must look like 2027-02-IFTAR-1 (capital letters, digits and dashes).");
    const details = parseDetails(fd);

    const existing = await getExistingEventIds();
    if (existing.some((e) => e.toUpperCase() === id)) {
      throw new FieldError("id", `${id} is already used. Change the number at the end.`);
    }
    await createEvent({ id, ...details });
  } catch (err) {
    return fail(err);
  }

  updateTag(SHEET_CACHE_TAG);
  redirect(`/events/${encodeURIComponent(id)}?saved=new`);
}

/** Edit details. The Event ID comes from the URL, is bound on the server form, and is never written. */
export async function updateEventAction(eventId: string, _prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireEditor();
  if (!isSheetConfigured()) return { error: "The Google Sheet isn't connected." };

  try {
    await updateEventDetails(eventId, parseDetails(fd));
  } catch (err) {
    return fail(err);
  }

  updateTag(SHEET_CACHE_TAG);
  redirect(`/events/${encodeURIComponent(eventId)}?saved=edit`);
}

export async function wrapUpAction(eventId: string, _prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireEditor();
  if (!isSheetConfigured()) return { error: "The Google Sheet isn't connected." };

  try {
    const input: WrapUpInput = {
      headCount: optionalNumber(fd, "headCount", "Head count", { integer: true }),
      budget: optionalNumber(fd, "budget", "Budget"),
      actualCost: optionalNumber(fd, "actualCost", "Actual cost"),
      income: optionalNumber(fd, "income", "Income"),
      whatWorked: maxLen(str(fd, "whatWorked"), "whatWorked", "What worked", 1000),
      whatToChange: maxLen(str(fd, "whatToChange"), "whatToChange", "What to change", 1000),
      runAgain: maxLen(str(fd, "runAgain"), "runAgain", "Run again", 80),
    };
    await wrapUpEvent(eventId, input);
  } catch (err) {
    return fail(err);
  }

  updateTag(SHEET_CACHE_TAG);
  redirect(`/events/${encodeURIComponent(eventId)}?saved=wrapup`);
}
