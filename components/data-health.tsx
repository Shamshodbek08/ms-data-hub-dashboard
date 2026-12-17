import type { HealthIssue } from "@/lib/data";

const SHOWN = 3;

function Issue({ issue }: { issue: HealthIssue }) {
  const problem = issue.level === "problem";
  return (
    <li className="flex gap-3 py-2.5">
      <span
        className={`mt-0.5 h-fit shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
          problem ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"
        }`}
      >
        {problem ? "Problem" : "Check"}
      </span>
      <div className="min-w-0 space-y-0.5 text-sm">
        <p className="font-medium break-words text-stone-900">{issue.title}</p>
        {issue.detail && <p className="break-words text-stone-700">{issue.detail}</p>}
        <p className="break-words text-stone-600">
          <span className="font-medium text-stone-700">Fix: </span>
          {issue.fix}
        </p>
      </div>
    </li>
  );
}

/**
 * Banner on the Overview when the Sheet has data that would be counted wrong
 * or not at all. Shows nothing when everything looks fine.
 */
export function DataHealthBanner({ issues }: { issues: HealthIssue[] }) {
  if (!issues.length) return null;
  const problems = issues.filter((i) => i.level === "problem").length;
  const checks = issues.length - problems;
  const summary = [
    problems && `${problems} ${problems === 1 ? "problem" : "problems"}`,
    checks && `${checks} ${checks === 1 ? "thing" : "things"} to check`,
  ]
    .filter(Boolean)
    .join(", ");
  const [first, rest] = [issues.slice(0, SHOWN), issues.slice(SHOWN)];

  return (
    <section
      role={problems ? "alert" : "status"}
      aria-label="Data health"
      className={`mb-6 rounded-2xl border px-4 py-3 ${problems ? "border-red-200 bg-red-50/70" : "border-amber-200 bg-amber-50/70"}`}
    >
      <h2 className={`text-sm font-semibold ${problems ? "text-red-900" : "text-amber-900"}`}>Data health: {summary}</h2>
      <p className="mt-0.5 text-sm text-stone-700">
        {problems
          ? "Some survey data isn't being counted, or is counted wrong. The numbers below may be off until it's fixed."
          : "Some data looks unusual. The numbers are probably fine, but it's worth a look."}
      </p>
      <ul className="mt-1 divide-y divide-stone-900/5">
        {first.map((issue, i) => (
          <Issue key={i} issue={issue} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer py-1 text-sm font-medium text-stone-700 underline underline-offset-2 hover:no-underline">
            <span className="group-open:hidden">Show {rest.length} more</span>
            <span className="hidden group-open:inline">Show fewer</span>
          </summary>
          <ul className="divide-y divide-stone-900/5">
            {rest.map((issue, i) => (
              <Issue key={i} issue={issue} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
