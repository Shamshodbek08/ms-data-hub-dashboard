import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import {
  countEvents,
  getCheckins,
  getEvents,
  getDataHealth,
  getFeedback,
  getLastUpdated,
  getSettings,
  getSignups,
  isSheetConfigured,
} from "@/lib/data";
import { attendanceBreakdown, inSemester, overviewStats, ratingByType, semesterMoney, topChannels } from "@/lib/metrics";
import { fmtDate, fmtInt, fmtRating, fmtScore, hkToday, plural } from "@/lib/format";
import { getShowTest } from "@/lib/view-prefs";
import { ChartIcon } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";
import { DataToolbar } from "@/components/data-toolbar";
import { ExportMenu } from "@/components/export-menu";
import { DataHealthBanner } from "@/components/data-health";
import { MoneySection } from "@/components/money-section";
import { SheetError } from "@/components/sheet-error";
import { Stat, StatGrid } from "@/components/stat";
import { ChartCard, HBarChart, Legend, SERIES_COLORS, StackedHBarChart, TableView } from "@/components/charts";

const SEGMENTS = [
  { key: "firstTimers", label: "First-timers", color: SERIES_COLORS[0] },
  { key: "returning", label: "Returning", color: SERIES_COLORS[1] },
  { key: "other", label: "Guests or head count", color: SERIES_COLORS[2] },
] as const;

async function load(showTest: boolean) {
  const [events, settings, checkins, feedback, signups, counts, updatedAt, health] = await Promise.all([
    getEvents({ includeTest: showTest }),
    getSettings(),
    getCheckins(),
    getFeedback(),
    getSignups(),
    countEvents(),
    getLastUpdated(),
    getDataHealth(),
  ]);
  const semester = inSemester(events, settings.semesterStart);
  return {
    settings,
    counts,
    updatedAt,
    health,
    semester,
    stats: overviewStats(semester, checkins, feedback),
    attendance: attendanceBreakdown(semester),
    channels: topChannels(semester, signups),
    byType: ratingByType(semester, feedback),
    money: semesterMoney(semester, hkToday()),
  };
}

export default async function OverviewPage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];
  const showTest = await getShowTest();

  if (!isSheetConfigured()) {
    return (
      <>
        <PageHeader title={`Assalamu alaikum, ${firstName}`} />
        <SheetError notConfigured />
      </>
    );
  }

  let data: Awaited<ReturnType<typeof load>>;
  try {
    data = await load(showTest);
  } catch (err) {
    console.error(err);
    return (
      <>
        <PageHeader title={`Assalamu alaikum, ${firstName}`} />
        <SheetError />
      </>
    );
  }

  const { settings, counts, updatedAt, health, semester, stats, attendance, channels, byType, money } = data;
  const since = settings.semesterStart ? `since ${fmtDate(settings.semesterStart)}` : "all events";

  return (
    <>
      <PageHeader
        title={`Assalamu alaikum, ${firstName}`}
        description={`This semester at a glance, ${since}${showTest ? " (including test events)" : ""}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DataToolbar updatedAt={updatedAt} showTest={showTest} />
            {can.exportData(user.role) && <ExportMenu />}
          </div>
        }
      />

      <DataHealthBanner issues={health} />

      {semester.length === 0 ? (
        <EmptyState icon={<ChartIcon className="h-8 w-8" />} title="No events this semester yet">
          {!showTest && counts.test > 0
            ? `There ${counts.test === 1 ? "is 1 test event" : `are ${counts.test} test events`}. Turn on “Show test events” above to see them.`
            : "Once an event is added and people check in, the numbers appear here."}
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <StatGrid>
            <Stat label="Events run" value={fmtInt(stats.eventsRun)} hint="with attendance recorded" />
            <Stat label="Total attendance" value={fmtInt(stats.totalAttendance)} hint="including guests" />
            <Stat label="Different people" value={fmtInt(stats.uniquePeople)} hint="checked in at least once" />
            <Stat label="First-timers" value={fmtInt(stats.firstTimers)} hint="first ever MS check-in" />
            <Stat
              label="Average rating"
              value={
                <>
                  {fmtRating(stats.avgRating)}
                  <span className="text-base font-normal text-stone-400"> / 5</span>
                </>
              }
              hint={plural(stats.feedbackCount, "response")}
            />
            <Stat label="Recommend score" value={fmtScore(stats.recommendScore)} hint="from −100 to +100" />
          </StatGrid>

          <ChartCard
            title="Attendance per event"
            description="Who came: first-timers, returning members, and guests or head counts (events without check-in)."
            legend={<Legend items={SEGMENTS.map((s) => ({ label: s.label, color: s.color }))} />}
            table={
              <TableView
                head={["Event", "First-timers", "Returning", "Guests or head count", "Total"]}
                rows={attendance.map((a) => [`${a.name} (${fmtDate(a.date, { year: false })})`, a.firstTimers, a.returning, a.other, a.total])}
              />
            }
          >
            <StackedHBarChart
              rows={attendance.map((a) => ({
                key: a.id,
                label: (
                  <Link href={`/events/${encodeURIComponent(a.id)}`} className="hover:underline">
                    {a.name}
                  </Link>
                ),
                sublabel: fmtDate(a.date, { weekday: true, year: false }),
                total: a.total,
                segments: SEGMENTS.map((s) => ({ label: s.label, value: a[s.key], color: s.color })),
              }))}
            />
          </ChartCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="How people heard about events"
              description="Sign-ups by channel, this semester."
              table={<TableView head={["Channel", "Sign-ups"]} rows={channels.map((c) => [c.label, c.count])} />}
            >
              {channels.length ? (
                <HBarChart rows={channels.map((c) => ({ key: c.label, label: c.label, value: c.count, tip: `${c.label}: ${plural(c.count, "sign-up")}` }))} />
              ) : (
                <p className="text-sm text-stone-500">No sign-ups yet.</p>
              )}
            </ChartCard>

            <ChartCard
              title="Average rating by event type"
              description="Star rating out of 5, from all feedback for each type."
              table={
                <TableView
                  head={["Type", "Average rating", "Responses"]}
                  rows={byType.map((t) => [t.label, fmtRating(t.avg), t.count])}
                />
              }
            >
              {byType.length ? (
                <HBarChart
                  max={5}
                  rows={byType.map((t) => ({
                    key: t.label,
                    label: t.label,
                    value: t.avg,
                    display: fmtRating(t.avg),
                    tip: `${t.label}: ${fmtRating(t.avg)} from ${plural(t.count, "response")}`,
                  }))}
                />
              ) : (
                <p className="text-sm text-stone-500">No feedback yet.</p>
              )}
            </ChartCard>
          </div>

          <MoneySection money={money} />
        </div>
      )}
    </>
  );
}
