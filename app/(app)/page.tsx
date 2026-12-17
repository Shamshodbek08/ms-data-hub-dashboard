import { requireUser } from "@/lib/auth/session";
import { isSheetConfigured } from "@/lib/data";
import { ChartIcon } from "@/components/icons";
import { EmptyState, Notice, PageHeader } from "@/components/ui";

export default async function OverviewPage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageHeader title={`Assalamu alaikum, ${firstName}`} description="How this semester's events are going." />

      {!isSheetConfigured() && user.role === "admin" && (
        <div className="mb-6">
          <Notice tone="info" title="Data connection not set up yet">
            Sign-in works. Event numbers will appear here once the Google Sheet is connected (next milestone).
          </Notice>
        </div>
      )}

      <EmptyState icon={<ChartIcon className="h-8 w-8" />} title="No numbers to show yet">
        Attendance, first-timers, ratings and cost per head for the semester will appear here.
      </EmptyState>
    </>
  );
}
