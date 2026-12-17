import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { getEvent, getSettings, isSheetConfigured } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { SheetError } from "@/components/sheet-error";
import { WrapUpForm } from "@/components/forms/wrap-up-form";

export const metadata = { title: "Wrap up · MS Data Hub" };

const s = (n: number | null) => (n === null ? "" : String(n));

export default async function WrapUpPage(props: PageProps<"/events/[id]/wrap-up">) {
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
          title={`Wrap up: ${event.name}`}
          description={`${fmtDate(event.date, { weekday: true })}. Fill this in after the event. You can come back and change it.`}
        />
      </div>
      <WrapUpForm
        eventId={event.id}
        usesCheckin={event.usesCheckin}
        runAgainOptions={settings.lists["RunAgain"] ?? []}
        defaults={{
          headCount: s(event.headCount),
          budget: s(event.budget),
          actualCost: s(event.actualCost),
          income: s(event.income),
          whatWorked: event.whatWorked,
          whatToChange: event.whatToChange,
          runAgain: event.runAgain,
        }}
      />
    </div>
  );
}
