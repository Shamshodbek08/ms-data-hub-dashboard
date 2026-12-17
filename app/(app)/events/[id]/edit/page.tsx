import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { getEvent, getSettings, isSheetConfigured, type EventRecord } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { SheetError } from "@/components/sheet-error";
import { EventDetailsForm, type EventDetailsValues } from "@/components/forms/event-details-form";

export const metadata = { title: "Edit event · MS Data Hub" };

const s = (n: number | null) => (n === null ? "" : String(n));

/** The Sheet may show "19:30", "7:30 PM" or "19:30:00"; the time box needs "19:30". */
function toTimeInput(t: string): string {
  const m = t.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/);
  if (!m) return "";
  let h = Number(m[1]);
  const ampm = m[3]?.toUpperCase();
  if (ampm === "PM" && h < 12) h += 12;
  if (ampm === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

function toValues(e: EventRecord): EventDetailsValues {
  return {
    name: e.name,
    date: e.date ?? "",
    startTime: toTimeInput(e.startTime),
    durationHours: s(e.durationHours),
    type: e.type,
    audience: e.audience,
    venue: e.venue,
    price: s(e.price),
    quota: s(e.quota),
    promotionStart: e.promotionStart ?? "",
    partner: e.partner,
    feedbackQuestion: e.feedbackQuestion,
    onCampus: e.onCampus ?? true,
    familyGuests: e.familyGuests,
    paid: e.paid,
    whatsapp: e.whatsapp,
    usesCheckin: e.usesCheckin,
    channels: e.mainChannels
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean),
  };
}

export default async function EditEventPage(props: PageProps<"/events/[id]/edit">) {
  const user = await requireUser();
  const id = decodeURIComponent((await props.params).id);
  if (!can.editEvents(user.role)) redirect(`/events/${encodeURIComponent(id)}`);

  const back = (
    <Link href={`/events/${encodeURIComponent(id)}`} className="text-sm text-stone-500 hover:text-stone-900">
      ← Back to the event
    </Link>
  );
  if (!isSheetConfigured()) return (<>{back}<div className="mt-6"><SheetError notConfigured /></div></>);

  let event, settings;
  try {
    [event, settings] = await Promise.all([getEvent(id), getSettings()]);
  } catch (err) {
    console.error(err);
    return (<>{back}<div className="mt-6"><SheetError /></div></>);
  }
  if (!event) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      {back}
      <div className="mt-2">
        <PageHeader
          title={`Edit: ${event.name}`}
          description="Change the planning details. You'll see a list of your changes to check before anything is saved."
        />
      </div>
      <EventDetailsForm
        mode="edit"
        eventId={event.id}
        initial={toValues(event)}
        lists={{
          type: settings.lists["Type"] ?? [],
          audience: settings.lists["Audience"] ?? [],
          channel: settings.lists["Channel"] ?? [],
        }}
      />
    </div>
  );
}
