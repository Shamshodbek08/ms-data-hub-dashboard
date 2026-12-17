import { CalendarIcon } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Events · MS Data Hub" };

export default function EventsPage() {
  return (
    <>
      <PageHeader title="Events" description="Every event, with registrations, attendance and ratings." />
      <EmptyState icon={<CalendarIcon className="h-8 w-8" />} title="No events yet">
        Events will be listed here, each with its sign-up, check-in and feedback links and QR codes.
      </EmptyState>
    </>
  );
}
