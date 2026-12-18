import Link from "next/link";
import type { SemesterMoney } from "@/lib/metrics";
import { fmtDate, fmtMoney, fmtPct, fmtSignedMoney, plural } from "@/lib/format";
import { BudgetChart, BudgetLegend, ChartCard, TableView } from "./charts";
import { Stat } from "./stat";

function EventLinks({ items }: { items: { id: string; name: string }[] }) {
  return (
    <>
      {items.map((e, i) => (
        <span key={e.id}>
          {i > 0 && ", "}
          <Link href={`/events/${encodeURIComponent(e.id)}`} className="font-medium underline underline-offset-2 hover:no-underline">
            {e.name}
          </Link>
        </span>
      ))}
    </>
  );
}

/** "Money this semester" on the Overview: totals from the wrap-ups, and budget vs spent per event. */
export function MoneySection({ money }: { money: SemesterMoney }) {
  const { rows } = money;
  const notes = (
    <>
      {money.notWrappedUp.length > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {money.notWrappedUp.length === 1 ? "1 past event isn't" : `${money.notWrappedUp.length} past events aren't`} wrapped up yet, so{" "}
          {money.notWrappedUp.length === 1 ? "it isn't" : "they aren't"} in these totals: <EventLinks items={money.notWrappedUp} />.
        </p>
      )}
      {money.paidWithoutIncome.length > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {money.paidWithoutIncome.length === 1 ? "1 paid event has" : `${money.paidWithoutIncome.length} paid events have`} no income
          entered, so income looks lower than it was: <EventLinks items={money.paidWithoutIncome} />.
        </p>
      )}
    </>
  );

  return (
    <section aria-labelledby="money-title" className="space-y-4">
      <div>
        <h2 id="money-title" className="text-lg font-semibold tracking-tight">
          Money this semester
        </h2>
        <p className="mt-0.5 text-sm text-stone-500">
          {rows.length
            ? `From the wrap-ups of ${plural(rows.length, "event")}. Events count once their actual cost is entered.`
            : "Totals appear once events are wrapped up with their actual cost."}
        </p>
      </div>

      {notes}

      {rows.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Spent"
              value={fmtMoney(money.spent)}
              hint={
                money.budgetUsed !== null
                  ? `${fmtPct(money.budgetUsed)} of the ${fmtMoney(money.budgetTotal)} budget${
                      money.overBudgetCount ? ` · ${plural(money.overBudgetCount, "event")} over` : ""
                    }`
                  : "No budgets entered"
              }
            />
            <Stat
              label="Income"
              value={fmtMoney(money.income)}
              hint={money.income > 0 ? "Tickets and sponsors" : "No income entered"}
            />
            <Stat
              label="Net (income − spent)"
              value={fmtSignedMoney(money.net)}
              hint={money.net < 0 ? "MS covered this" : money.net > 0 ? "Surplus" : "Broke even"}
            />
            <Stat
              label="Net cost per attendee"
              value={money.netPerAttendee === null ? "–" : money.netPerAttendee <= 0 ? "HK$0" : fmtMoney(money.netPerAttendee)}
              hint={money.attendance > 0 ? `After income, across ${plural(money.attendance, "person", "people")}` : "No attendance yet"}
            />
          </div>

          <ChartCard
            title="Budget vs spent, per event"
            description="The bar is what was spent, the tick is the budget."
            legend={<BudgetLegend />}
            table={
              <TableView
                head={["Event", "Budget", "Spent", "Over / under", "Income", "Net", "Net per person"]}
                rows={rows.map((r) => [
                  `${r.name} (${fmtDate(r.date, { year: false })})`,
                  fmtMoney(r.budget),
                  fmtMoney(r.cost),
                  r.overBudget === null ? "–" : r.overBudget > 0 ? `${fmtMoney(r.overBudget)} over` : r.overBudget < 0 ? `${fmtMoney(-r.overBudget)} under` : "On budget",
                  fmtMoney(r.income ?? 0),
                  fmtSignedMoney(r.net),
                  r.netPerPerson === null ? "–" : r.netPerPerson <= 0 ? "HK$0" : fmtMoney(r.netPerPerson),
                ])}
              />
            }
          >
            <BudgetChart
              rows={rows.map((r) => {
                const vs =
                  r.overBudget === null
                    ? "no budget entered"
                    : r.overBudget > 0
                      ? `${fmtMoney(r.overBudget)} over budget`
                      : r.overBudget < 0
                        ? `${fmtMoney(-r.overBudget)} under budget`
                        : "on budget";
                return {
                  key: r.id,
                  label: (
                    <Link href={`/events/${encodeURIComponent(r.id)}`} className="hover:underline">
                      {r.name}
                    </Link>
                  ),
                  sublabel: fmtDate(r.date, { weekday: true, year: false }),
                  spent: r.cost ?? 0,
                  budget: r.budget,
                  display: fmtMoney(r.cost),
                  overLabel: r.overBudget !== null && r.overBudget > 0 ? `${fmtMoney(r.overBudget)} over` : undefined,
                  tip: `Spent ${fmtMoney(r.cost)} of ${fmtMoney(r.budget)}: ${vs}`,
                };
              })}
            />
          </ChartCard>
        </>
      )}
    </section>
  );
}
