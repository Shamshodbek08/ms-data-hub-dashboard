import type { ReactNode } from "react";

/**
 * Lightweight charts in plain HTML (no chart library): horizontal bars read well
 * on phones and long event names fit. Each chart has a hover/tap tooltip per bar
 * and a "Show as table" view, so nothing depends on colour alone.
 */

/** Categorical slots from the validated reference palette, in fixed order. */
export const SERIES_COLORS = ["#257de0", "#f47230", "#00b894"] as const;
/** Single-series bars use the society's green. */
export const SINGLE_COLOR = "#2f8a5f";

function Tip({ children }: { children: ReactNode }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none invisible absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: i.color }} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="group/tv mt-4">
      <summary className="cursor-pointer select-none text-xs font-medium text-stone-500 hover:text-stone-800">
        Show as table
      </summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-stone-200 text-stone-500">
              {head.map((h, i) => (
                <th key={h} className={`py-1.5 pr-3 font-medium ${i > 0 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className="border-b border-stone-100 last:border-0">
                {r.map((c, ci) => (
                  <td key={ci} className={`py-1.5 pr-3 ${ci > 0 ? "text-right tabular-nums" : ""}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export type HBarRow = { key: string; label: ReactNode; value: number; display?: string; tip?: string };

/** One series: label, bar, value at the end. */
export function HBarChart({ rows, max, color = SINGLE_COLOR }: { rows: HBarRow[]; max?: number; color?: string }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid grid-cols-[fit-content(40%)_1fr_auto] items-center gap-x-3 gap-y-2.5 text-sm">
      {rows.map((r) => {
        const pct = top > 0 ? (r.value / top) * 100 : 0;
        return (
          <li key={r.key} className="contents">
            <span className="truncate text-stone-700">{r.label}</span>
            <span className="relative h-3 rounded-[4px] bg-stone-100">
              {r.value > 0 && (
                <span
                  tabIndex={0}
                  className="group absolute inset-y-0 left-0 rounded-r-[4px] outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
                  style={{ width: `${Math.max(pct, 1.5)}%`, background: color }}
                >
                  <Tip>{r.tip ?? r.display ?? r.value}</Tip>
                </span>
              )}
            </span>
            <span className="w-12 text-right tabular-nums text-stone-900">{r.display ?? r.value}</span>
          </li>
        );
      })}
    </ul>
  );
}

export type StackSegment = { label: string; value: number; color: string };
export type StackRow = { key: string; label: ReactNode; sublabel?: string; segments: StackSegment[]; total: number };

/** Several series stacked per row, with a 2px gap between segments and the total at the end. */
export function StackedHBarChart({ rows }: { rows: StackRow[] }) {
  const top = Math.max(1, ...rows.map((r) => r.total));
  return (
    <ul className="grid grid-cols-[fit-content(40%)_1fr_auto] items-center gap-x-3 gap-y-3 text-sm">
      {rows.map((r) => {
        const visible = r.segments.filter((s) => s.value > 0);
        return (
          <li key={r.key} className="contents">
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-stone-800">{r.label}</span>
              {r.sublabel && <span className="block text-xs text-stone-500">{r.sublabel}</span>}
            </span>
            <span className="flex h-3.5 gap-[2px]" style={{ width: `${(r.total / top) * 100}%` }}>
              {visible.map((s, i) => (
                <span
                  key={s.label}
                  tabIndex={0}
                  className={`group relative h-full outline-none focus-visible:ring-2 focus-visible:ring-stone-400 ${
                    i === visible.length - 1 ? "rounded-r-[4px]" : ""
                  }`}
                  style={{ flexGrow: s.value, flexBasis: 0, background: s.color, minWidth: 3 }}
                >
                  <Tip>
                    {s.label}: {s.value}
                  </Tip>
                </span>
              ))}
            </span>
            <span className="w-10 text-right tabular-nums font-medium text-stone-900">{r.total}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Over budget is a status, so it gets the reserved red, always with the ▲ mark too. */
export const OVER_BUDGET_COLOR = "#dc2626";

export type BudgetRow = {
  key: string;
  label: ReactNode;
  sublabel?: string;
  spent: number;
  budget: number | null;
  display: string;
  /** Shown under the amount when over budget, e.g. "HK$350 over". */
  overLabel?: string;
  tip: string;
};

/**
 * Bullet bars: the bar is what was spent, the dark tick is the budget. Bars past
 * their budget turn red and say "▲ HK$… over" in words, so colour isn't the only cue.
 */
export function BudgetChart({ rows }: { rows: BudgetRow[] }) {
  const top = Math.max(1, ...rows.map((r) => Math.max(r.spent, r.budget ?? 0)));
  return (
    <ul className="grid grid-cols-[fit-content(40%)_1fr_auto] items-center gap-x-3 gap-y-3 text-sm">
      {rows.map((r) => {
        const over = r.budget !== null && r.budget > 0 && r.spent > r.budget;
        return (
          <li key={r.key} className="contents">
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-stone-800">{r.label}</span>
              {r.sublabel && <span className="block text-xs text-stone-500">{r.sublabel}</span>}
            </span>
            <span className="relative h-3.5 rounded-[4px] bg-stone-100">
              {r.spent > 0 && (
                <span
                  tabIndex={0}
                  className="group absolute inset-y-0 left-0 rounded-r-[4px] outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
                  style={{ width: `${Math.max((r.spent / top) * 100, 1.5)}%`, background: over ? OVER_BUDGET_COLOR : SINGLE_COLOR }}
                >
                  <Tip>{r.tip}</Tip>
                </span>
              )}
              {r.budget !== null && r.budget > 0 && (
                <span
                  aria-hidden
                  className="absolute -inset-y-1 w-[2px] -translate-x-1/2 rounded-full bg-stone-900 ring-2 ring-white"
                  style={{ left: `${(r.budget / top) * 100}%` }}
                />
              )}
            </span>
            <span className="whitespace-nowrap text-right leading-tight tabular-nums text-stone-900">
              <span className="block">{r.display}</span>
              {over && r.overLabel && (
                <span className="block text-xs font-medium text-red-700">
                  <span aria-hidden>▲ </span>
                  {r.overLabel}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Legend swatch for the budget tick in BudgetChart. */
export function BudgetLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: SINGLE_COLOR }} aria-hidden />
        Spent, within budget
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: OVER_BUDGET_COLOR }} aria-hidden />
        ▲ Over budget
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-3.5 w-[2px] rounded-full bg-stone-900" aria-hidden />
        Budget
      </li>
    </ul>
  );
}

export function ChartCard({
  title,
  description,
  legend,
  children,
  table,
}: {
  title: string;
  description?: string;
  legend?: ReactNode;
  children: ReactNode;
  table?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="mb-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}
        {legend && <div className="mt-3">{legend}</div>}
      </div>
      {children}
      {table}
    </section>
  );
}
