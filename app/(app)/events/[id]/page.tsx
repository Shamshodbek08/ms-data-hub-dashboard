import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getCheckins, getEvent, getFeedback, getLastUpdated, getSettings, getSignups, isSheetConfigured } from "@/lib/data";
import { EventLinks } from "@/components/event-links";
import { countBy, customAnswers, eventMoney, ratingDistribution, signupCheckinSplit } from "@/lib/metrics";
import { fmtDate, fmtHkDateTime, fmtInt, fmtMoney, fmtPct, fmtRating, fmtScore, fmtSignedMoney, plural } from "@/lib/format";
import { getShowTest } from "@/lib/view-prefs";
import { Badge, buttonStyles, Card, EmptyState, Notice } from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { DataToolbar } from "@/components/data-toolbar";
import { SheetError } from "@/components/sheet-error";
import { Stat, StatGrid } from "@/components/stat";
import { ChartCard, HBarChart, Legend, SERIES_COLORS, StackedHBarChart, TableView } from "@/components/charts";

export async function generateMetadata(props: PageProps<"/events/[id]">) {
  const { id } = await props.params;
  return { title: `${decodeURIComponent(id)} · MS Data Hub` };
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-stone-500">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "–"}</dd>
    </div>
  );
}

/** Identical comments are grouped with a count, most common first. */
function CommentList({ title, items }: { title: string; items: string[] }) {
  const grouped = countBy(items, (t) => t);
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">
        {title} <span className="font-normal text-stone-400">({items.length})</span>
      </h3>
      {items.length ? (
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {grouped.map((g) => (
            <li key={g.label} className="flex items-start justify-between gap-3 rounded-xl bg-stone-50 px-3 py-2 text-sm text-stone-700">
              <span>{g.label}</span>
              {g.count > 1 && <span className="shrink-0 text-xs font-medium tabular-nums text-stone-500">×{g.count}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-stone-500">No comments.</p>
      )}
    </div>
  );
}

export default async function EventPage(props: PageProps<"/events/[id]">) {
  const user = await requireUser();
  const id = decodeURIComponent((await props.params).id);
  const { saved } = await props.searchParams;
  const showTest = await getShowTest();
  const back = (
    <Link href="/events" className="text-sm text-stone-500 hover:text-stone-900">
      ← All events
    </Link>
  );

  if (!isSheetConfigured()) return (<>{back}<div className="mt-6"><SheetError notConfigured /></div></>);

  let data;
  try {
    const [event, signups, checkins, feedback, updatedAt, settings] = await Promise.all([
      getEvent(id),
      getSignups(id),
      getCheckins(id),
      getFeedback(id),
      getLastUpdated(),
      getSettings(),
    ]);
    data = { event, signups, checkins, feedback, updatedAt, settings };
  } catch (err) {
    console.error(err);
    return (<>{back}<div className="mt-6"><SheetError /></div></>);
  }

  const { event, signups, checkins, feedback, updatedAt, settings } = data;
  if (!event) notFound();

  const split = signupCheckinSplit(signups, checkins);
  const money = eventMoney(event);
  const checkedInUsers = new Set(checkins.map((c) => c.username).filter(Boolean));
  const dist = ratingDistribution(feedback);
  const keeps = feedback.map((f) => f.keep).filter(Boolean);
  const changes = feedback.map((f) => f.change).filter(Boolean);
  const question = event.feedbackQuestion || feedback.find((f) => f.customQuestion)?.customQuestion || "";
  const answers = customAnswers(feedback);
  const wrappedUp = event.actualCost !== null || event.whatWorked || event.whatToChange || event.runAgain;
  const sortedSignups = [...signups].sort((a, b) => a.fullName.localeCompare(b.fullName));
  const SPLIT = [
    { label: "Signed up and came", value: split.cameAfterSignup, color: SERIES_COLORS[0] },
    { label: "Signed up, didn't come", value: split.noShows, color: SERIES_COLORS[1] },
    { label: "Came without signing up", value: split.walkIns, color: SERIES_COLORS[2] },
  ];

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {back}
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {event.name} {event.isTest && <Badge tone="amber">Test event</Badge>}
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {[fmtDate(event.date, { weekday: true }), event.startTime, event.venue].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <DataToolbar updatedAt={updatedAt} showTest={showTest} />
          {can.editEvents(user.role) && (
            <div className="flex flex-wrap gap-2">
              <Link href={`/events/${encodeURIComponent(event.id)}/edit`} className={buttonStyles.secondary}>
                Edit details
              </Link>
              <Link href={`/events/${encodeURIComponent(event.id)}/wrap-up`} className={buttonStyles.secondary}>
                {wrappedUp ? "Edit wrap-up" : "Wrap up event"}
              </Link>
            </div>
          )}
        </div>
      </div>

      {saved === "new" && (
        <div className="mb-6">
          <Notice tone="success" title="Event saved to the Sheet">
            The links and QR codes below are ready to share. Scan one to test it first.
            {event.isTest && !showTest && " This is a test event, so it's hidden in lists until you turn on “Show test events”."}
          </Notice>
        </div>
      )}
      {saved === "edit" && (
        <div className="mb-6">
          <Notice tone="success" title="Changes saved to the Sheet">
            If you changed the name, family guests, paid or the feedback question, the links and QR codes below have changed too.
          </Notice>
        </div>
      )}
      {saved === "wrapup" && (
        <div className="mb-6">
          <Notice tone="success" title="Wrap-up saved">
            Thanks. The cost per person and other numbers update from the Sheet.
          </Notice>
        </div>
      )}

      <div className="space-y-6">
        <StatGrid>
          <Stat label="Attendance" value={fmtInt(event.attendance)} hint={event.usesCheckin ? "check-ins plus guests" : "head count"} />
          <Stat
            label="Sign-ups"
            value={fmtInt(event.registrations)}
            hint={event.registeredHeads !== null ? `${fmtInt(event.registeredHeads)} people incl. guests` : undefined}
          />
          <Stat label="Show-up rate" value={fmtPct(event.showUpRate)} hint="of people who signed up" />
          <Stat
            label="First-timers"
            value={fmtInt(event.firstTimers)}
            hint={event.returningPct !== null ? `${fmtPct(event.returningPct)} returning` : undefined}
          />
          <Stat
            label="Average rating"
            value={
              <>
                {fmtRating(event.avgRating)}
                <span className="text-base font-normal text-stone-400"> / 5</span>
              </>
            }
            hint={`${plural(event.feedbackResponses ?? 0, "response")}${event.responseRate !== null ? ` · ${fmtPct(event.responseRate)}` : ""}`}
          />
          <Stat label="Recommend score" value={fmtScore(event.recommendScore)} hint="from −100 to +100" />
        </StatGrid>

        <EventLinks event={event} settings={settings} />

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard
            title="Sign-ups vs check-ins"
            description={event.usesCheckin ? "HKUST sign-ups matched to check-ins by username." : undefined}
            legend={event.usesCheckin && split.checkedInPeople + split.signedUpPeople > 0 ? <Legend items={SPLIT} /> : undefined}
            table={
              event.usesCheckin ? (
                <TableView head={["Group", "People"]} rows={SPLIT.map((s) => [s.label, s.value])} />
              ) : undefined
            }
          >
            {!event.usesCheckin ? (
              <p className="text-sm text-stone-600">
                This event didn&apos;t use check-in. Attendance is the head count: <strong>{fmtInt(event.headCount ?? event.attendance)}</strong>.
              </p>
            ) : split.checkedInPeople + split.signedUpPeople === 0 ? (
              <p className="text-sm text-stone-500">No sign-ups or check-ins yet.</p>
            ) : (
              <>
                <StackedHBarChart
                  rows={[
                    {
                      key: "split",
                      label: "People",
                      total: split.cameAfterSignup + split.noShows + split.walkIns,
                      segments: SPLIT,
                    },
                  ]}
                />
                <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-stone-50 py-2">
                    <dt className="text-xs text-stone-500">Checked in</dt>
                    <dd className="text-lg font-semibold tabular-nums">{fmtInt(event.checkedIn)}</dd>
                  </div>
                  <div className="rounded-xl bg-stone-50 py-2">
                    <dt className="text-xs text-stone-500">Walk-ins</dt>
                    <dd className="text-lg font-semibold tabular-nums">{fmtInt(event.walkIns)}</dd>
                  </div>
                  <div className="rounded-xl bg-stone-50 py-2">
                    <dt className="text-xs text-stone-500">Top channel</dt>
                    <dd className="truncate px-1 pt-1 text-sm font-semibold">{event.topChannel || "–"}</dd>
                  </div>
                </dl>
              </>
            )}
          </ChartCard>

          <ChartCard
            title="Star ratings"
            description={feedback.length ? plural(feedback.length, "anonymous response") : undefined}
            table={feedback.length ? <TableView head={["Stars", "Responses"]} rows={dist.map((d) => [`${d.stars} stars`, d.count])} /> : undefined}
          >
            {feedback.length ? (
              <HBarChart
                rows={dist.map((d) => ({
                  key: String(d.stars),
                  label: `${"★".repeat(d.stars)}${"☆".repeat(5 - d.stars)}`,
                  value: d.count,
                  tip: `${d.stars} stars: ${plural(d.count, "response")}`,
                }))}
              />
            ) : (
              <p className="text-sm text-stone-500">No feedback yet. Share the feedback link or QR before people leave.</p>
            )}
          </ChartCard>
        </div>

        {feedback.length > 0 && (
          <Card>
            <h2 className="mb-4 text-base font-semibold">What people said</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <CommentList title="Keep" items={keeps} />
              <CommentList title="Change" items={changes} />
            </div>
            {question && (
              <div className="mt-6 border-t border-stone-100 pt-5">
                <h3 className="text-sm font-medium">Event question: “{question}”</h3>
                {answers.length ? (
                  <div className="mt-3">
                    <HBarChart rows={answers.map((a) => ({ key: a.label, label: a.label, value: a.count, tip: `${a.label}: ${plural(a.count, "answer")}` }))} />
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-stone-500">No answers yet.</p>
                )}
              </div>
            )}
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="mb-4 text-base font-semibold">Money</h2>
            <dl className="grid grid-cols-2 gap-4">
              <Detail label="Budget" value={fmtMoney(money.budget)} />
              <Detail label="Actual cost" value={fmtMoney(money.cost)} />
              <Detail label="Income" value={fmtMoney(money.income)} />
              <Detail
                label="Net (income − cost)"
                value={
                  money.net === null ? (
                    ""
                  ) : (
                    <>
                      <span className="font-semibold tabular-nums">{fmtSignedMoney(money.net)}</span>
                      <span className="block text-xs text-stone-500">
                        {money.net < 0 ? "MS covered this" : money.net > 0 ? "Surplus" : "Broke even"}
                      </span>
                    </>
                  )
                }
              />
              <Detail label="Cost per person" value={fmtMoney(event.costPerAttendee)} />
              <Detail
                label="Net cost per person"
                value={money.netPerPerson === null ? "" : money.netPerPerson <= 0 ? "HK$0" : fmtMoney(money.netPerPerson)}
              />
            </dl>
            {money.overBudget !== null && (
              <p
                className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                  money.overBudget > 0 ? "bg-red-50 text-red-800 ring-1 ring-red-200" : "bg-brand-50 text-brand-800 ring-1 ring-brand-100"
                }`}
              >
                <span aria-hidden>{money.overBudget > 0 ? "▲" : "✓"}</span>
                {money.overBudget > 0
                  ? `${fmtMoney(money.overBudget)} over budget`
                  : money.overBudget < 0
                    ? `${fmtMoney(-money.overBudget)} under budget`
                    : "Exactly on budget"}
              </p>
            )}
            {money.expectedIncome !== null && (
              <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Income not entered yet. This is a paid event: expect about {fmtMoney(money.expectedIncome)} (
                {fmtMoney(event.price)} × {plural(event.registrations ?? 0, "sign-up")}). Add the real figure in Wrap up.
              </p>
            )}
            {money.cost === null && (
              <p className="mt-4 text-xs text-stone-500">The net result appears once the actual cost is entered in Wrap up.</p>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 text-base font-semibold">Wrap-up</h2>
            {wrappedUp ? (
              <dl className="space-y-3">
                <Detail label="What worked" value={event.whatWorked} />
                <Detail label="What to change" value={event.whatToChange} />
                <Detail label="Run again?" value={event.runAgain} />
              </dl>
            ) : (
              <p className="text-sm text-stone-500">Not wrapped up yet. The event lead fills this in after the event.</p>
            )}
          </Card>
        </div>

        <Card>
          <h2 className="mb-4 text-base font-semibold">Event details</h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Detail label="Type" value={event.type} />
            <Detail label="Audience" value={event.audience} />
            <Detail label="Duration" value={event.durationHours !== null ? `${event.durationHours} h` : ""} />
            <Detail label="On campus" value={event.onCampus === null ? "" : event.onCampus ? "Yes" : "No"} />
            <Detail label="Price" value={event.price ? fmtMoney(event.price) : "Free"} />
            <Detail label="Quota" value={fmtInt(event.quota)} />
            <Detail label="Promotion start" value={fmtDate(event.promotionStart)} />
            <Detail label="Days promoted" value={fmtInt(event.daysPromoted)} />
            <Detail label="Channels used" value={event.mainChannels} />
            <Detail label="Partner" value={event.partner} />
            <Detail label="Week of semester" value={fmtInt(event.weekOfSemester)} />
            <Detail label="Event ID" value={<span className="font-mono text-xs">{event.id}</span>} />
          </dl>
        </Card>

        <Card className="p-0">
          <div className="border-b border-stone-100 px-5 py-4">
            <h2 className="text-base font-semibold">Sign-up list</h2>
            <p className="text-sm text-stone-500">
              {plural(signups.length, "sign-up")}. Personal data: only use it to run this event.
            </p>
          </div>
          {signups.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No sign-ups yet">Share the sign-up link or QR to start collecting sign-ups.</EmptyState>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="bg-stone-50 text-left text-xs text-stone-500">
                  <tr>
                    {["Name", "I am", "Year", "Brother / Sister", "Heard via", "First MS event", "Guests", "Dietary needs", "Signed up", "Checked in"].map((h) => (
                      <th key={h} className="px-3 py-2.5 font-medium first:pl-5 last:pr-5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {sortedSignups.map((s, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2.5 pl-5 font-medium">
                        {s.fullName || "–"} {s.isGuest && <Badge>Guest</Badge>}
                      </td>
                      <td className="px-3 py-2.5">{s.status || "–"}</td>
                      <td className="px-3 py-2.5">{s.year || "–"}</td>
                      <td className="px-3 py-2.5">{s.gender || "–"}</td>
                      <td className="px-3 py-2.5">{s.channel || "–"}</td>
                      <td className="px-3 py-2.5">{s.firstMsEvent === null ? "–" : s.firstMsEvent ? "Yes" : "No"}</td>
                      <td className="px-3 py-2.5 tabular-nums">{s.guests || "–"}</td>
                      <td className="px-3 py-2.5">{s.dietaryNotes || "–"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-stone-500">{fmtHkDateTime(s.submittedAt)}</td>
                      <td className="px-3 py-2.5 pr-5">
                        {s.username ? (checkedInUsers.has(s.username) ? <span className="text-brand-700">Yes</span> : <span className="text-stone-400">No</span>) : "–"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
