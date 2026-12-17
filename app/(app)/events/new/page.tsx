import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { getExistingEventIds, getSettings, isSheetConfigured } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { SheetError } from "@/components/sheet-error";
import { EventDetailsForm } from "@/components/forms/event-details-form";

export const metadata = { title: "New event · MS Data Hub" };

export default async function NewEventPage() {
  const user = await requireUser();
  if (!can.editEvents(user.role)) redirect("/events");

  const header = (
    <>
      <Link href="/events" className="text-sm text-stone-500 hover:text-stone-900">
        ← All events
      </Link>
      <div className="mt-2">
        <PageHeader title="New event" description="Fill in what you know now. Costs and notes come later, in Wrap up." />
      </div>
    </>
  );

  if (!isSheetConfigured()) return (<>{header}<SheetError notConfigured /></>);

  let settings, existingIds;
  try {
    [settings, existingIds] = await Promise.all([getSettings(), getExistingEventIds()]);
  } catch (err) {
    console.error(err);
    return (<>{header}<SheetError /></>);
  }

  return (
    <div className="mx-auto max-w-3xl">
      {header}
      <EventDetailsForm
        mode="new"
        existingIds={existingIds}
        lists={{
          type: settings.lists["Type"] ?? [],
          audience: settings.lists["Audience"] ?? [],
          channel: settings.lists["Channel"] ?? [],
        }}
      />
    </div>
  );
}
