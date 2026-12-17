import type { EventRecord, Settings } from "@/lib/data";
import { buildEventLinks } from "@/lib/links";
import { Badge } from "./ui";
import { QrLinkCard } from "./qr-link-card";

const MISSING = "Add this survey's link in the Sheet's Settings tab (ask the owner).";

/** The four survey links for an event, each with a QR code, copy and download. */
export function EventLinks({ event, settings }: { event: EventRecord; settings: Settings }) {
  const links = buildEventLinks(event, settings.surveyLinks);
  const file = event.id.replace(/[^A-Za-z0-9-]/g, "");
  const switches = [
    event.familyGuests && "Asks how many guests",
    event.paid && "Shows payment note",
    event.feedbackQuestion && "Has an event question",
  ].filter(Boolean) as string[];

  return (
    <section className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Links and QR codes</h2>
          <p className="mt-0.5 text-sm text-stone-500">
            Each survey already knows this event. Scan to test before sharing.
          </p>
        </div>
        {switches.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {switches.map((s) => (
              <Badge key={s}>{s}</Badge>
            ))}
          </div>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <QrLinkCard
          title="Sign up"
          description="For the event post. HKUST students and staff sign in with their ITSC account."
          url={links.signup}
          missingMessage={MISSING}
          fileName={`${file}-signup-qr`}
          eventName={event.name}
        />
        <QrLinkCard
          title="Guest sign-up"
          description="For people without an HKUST account (family, friends). No login needed."
          url={links.guestSignup}
          missingMessage={MISSING}
          fileName={`${file}-guest-signup-qr`}
          eventName={event.name}
        />
        {event.usesCheckin ? (
          <QrLinkCard
            title="Check in"
            description="Show at the door. People scan it when they arrive."
            url={links.checkin}
            missingMessage={MISSING}
            fileName={`${file}-checkin-qr`}
            eventName={event.name}
          />
        ) : (
          <div className="flex flex-col justify-center rounded-2xl border border-dashed border-stone-300 bg-white p-4 text-center text-xs text-stone-500">
            <div className="text-sm font-semibold text-stone-700">Check in</div>
            <p className="mt-1">This event doesn&apos;t use check-in, so attendance comes from the head count.</p>
          </div>
        )}
        <QrLinkCard
          title="Feedback"
          description="Show near the end, before people leave. Anonymous."
          url={links.feedback}
          missingMessage={MISSING}
          fileName={`${file}-feedback-qr`}
          eventName={event.name}
        />
      </div>
    </section>
  );
}
