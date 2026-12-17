import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { countEvents, getEvents, getLastUpdated, isSheetConfigured } from "@/lib/data";
import { getShowTest } from "@/lib/view-prefs";
import { CalendarIcon } from "@/components/icons";
import { buttonStyles, EmptyState, PageHeader } from "@/components/ui";
import { DataToolbar } from "@/components/data-toolbar";
import { ExportMenu } from "@/components/export-menu";
import { SheetError } from "@/components/sheet-error";
import { EventsTable, type EventRow } from "@/components/events-table";

export const metadata = { title: "Events · MS Data Hub" };

export default async function EventsPage() {
  const user = await requireUser();
  const showTest = await getShowTest();
  const newButton = can.editEvents(user.role) ? (
    <Link href="/events/new" className={buttonStyles.primary}>
      + New event
    </Link>
  ) : null;
  const header = (actions?: React.ReactNode) => (
    <PageHeader
      title="Events"
      description="Every event, with sign-ups, attendance and ratings."
      actions={
        <div className="flex flex-wrap items-center gap-3">
          {actions}
          {newButton}
        </div>
      }
    />
  );

  if (!isSheetConfigured()) return (<>{header()}<SheetError notConfigured /></>);

  let events, counts, updatedAt;
  try {
    [events, counts, updatedAt] = await Promise.all([getEvents({ includeTest: showTest }), countEvents(), getLastUpdated()]);
  } catch (err) {
    console.error(err);
    return (<>{header()}<SheetError /></>);
  }

  const rows: EventRow[] = events.map((e) => ({
    id: e.id,
    name: e.name,
    date: e.date,
    type: e.type,
    isTest: e.isTest,
    registrations: e.registrations,
    attendance: e.attendance,
    showUpRate: e.showUpRate,
    firstTimers: e.firstTimers,
    avgRating: e.avgRating,
    costPerAttendee: e.costPerAttendee,
  }));

  return (
    <>
      {header(
        <>
          <DataToolbar updatedAt={updatedAt} showTest={showTest} />
          {can.exportData(user.role) && <ExportMenu />}
        </>,
      )}
      {rows.length === 0 ? (
        <EmptyState icon={<CalendarIcon className="h-8 w-8" />} title="No events yet">
          {!showTest && counts.test > 0
            ? `There ${counts.test === 1 ? "is 1 test event" : `are ${counts.test} test events`}. Turn on “Show test events” above to see them.`
            : "Events will be listed here, each with its sign-up, check-in and feedback links."}
        </EmptyState>
      ) : (
        <EventsTable rows={rows} />
      )}
    </>
  );
}
