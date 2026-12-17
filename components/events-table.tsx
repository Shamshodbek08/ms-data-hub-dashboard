"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { fmtDate, fmtInt, fmtMoney, fmtPct, fmtRating } from "@/lib/format";
import { inputStyles } from "./ui";

export type EventRow = {
  id: string;
  name: string;
  date: string | null;
  type: string;
  isTest: boolean;
  registrations: number | null;
  attendance: number | null;
  showUpRate: number | null;
  firstTimers: number | null;
  avgRating: number | null;
  costPerAttendee: number | null;
};

type SortKey = "date" | "name" | "type" | "registrations" | "attendance" | "showUpRate" | "firstTimers" | "avgRating" | "costPerAttendee";

const COLUMNS: { key: SortKey; label: string; numeric?: boolean; fmt?: (r: EventRow) => string }[] = [
  { key: "date", label: "Date", fmt: (r) => fmtDate(r.date) },
  { key: "name", label: "Event" },
  { key: "type", label: "Type" },
  { key: "registrations", label: "Sign-ups", numeric: true, fmt: (r) => fmtInt(r.registrations) },
  { key: "attendance", label: "Attendance", numeric: true, fmt: (r) => fmtInt(r.attendance) },
  { key: "showUpRate", label: "Show-up", numeric: true, fmt: (r) => fmtPct(r.showUpRate) },
  { key: "firstTimers", label: "First-timers", numeric: true, fmt: (r) => fmtInt(r.firstTimers) },
  { key: "avgRating", label: "Rating", numeric: true, fmt: (r) => fmtRating(r.avgRating) },
  { key: "costPerAttendee", label: "Cost / person", numeric: true, fmt: (r) => fmtMoney(r.costPerAttendee) },
];

function compare(a: EventRow, b: EventRow, key: SortKey): number {
  const va = a[key];
  const vb = b[key];
  // Missing values always sort last.
  if (va === null || va === "") return vb === null || vb === "" ? 0 : 1;
  if (vb === null || vb === "") return -1;
  return typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
}

export function EventsTable({ rows }: { rows: EventRow[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "date", dir: -1 });

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? rows.filter((r) => `${r.name} ${r.type} ${r.id}`.toLowerCase().includes(q))
      : rows;
    return [...filtered].sort((a, b) => {
      const c = compare(a, b, sort.key);
      const aMissing = a[sort.key] === null || a[sort.key] === "";
      const bMissing = b[sort.key] === null || b[sort.key] === "";
      return aMissing || bMissing ? c : c * sort.dir;
    });
  }, [rows, query, sort]);

  function toggleSort(key: SortKey, numeric?: boolean) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: numeric || key === "date" ? -1 : 1 }));
  }

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search events by name or type"
        aria-label="Search events"
        className={`${inputStyles} sm:max-w-sm`}
      />

      {shown.length === 0 && <p className="py-8 text-center text-sm text-stone-500">No events match “{query}”.</p>}

      {/* Desktop table */}
      {shown.length > 0 && (
        <div className="hidden overflow-x-auto rounded-2xl border border-stone-200 bg-white md:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-stone-50 text-left text-xs text-stone-500">
              <tr>
                {COLUMNS.map((c) => {
                  const active = sort.key === c.key;
                  return (
                    <th
                      key={c.key}
                      aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
                      className={`px-3 py-2.5 font-medium first:pl-5 last:pr-5 ${c.numeric ? "text-right" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(c.key, c.numeric)}
                        className={`inline-flex items-center gap-1 hover:text-stone-900 ${active ? "text-stone-900" : ""}`}
                      >
                        {c.label}
                        <span aria-hidden className={active ? "" : "opacity-0"}>
                          {sort.dir === 1 ? "↑" : "↓"}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {shown.map((r) => (
                <tr key={r.id} className="transition hover:bg-stone-50">
                  {COLUMNS.map((c) => (
                    <td
                      key={c.key}
                      className={`px-3 py-3 first:pl-5 last:pr-5 ${c.numeric ? "text-right tabular-nums" : ""} ${
                        c.key === "date" ? "whitespace-nowrap text-stone-500" : ""
                      }`}
                    >
                      {c.key === "name" ? (
                        <Link href={`/events/${encodeURIComponent(r.id)}`} className="font-medium text-stone-900 hover:text-brand-700 hover:underline">
                          {r.name}
                          {r.isTest && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">TEST</span>}
                        </Link>
                      ) : c.fmt ? (
                        c.fmt(r)
                      ) : (
                        r[c.key] || "–"
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Phone cards */}
      <ul className="space-y-3 md:hidden">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/events/${encodeURIComponent(r.id)}`} className="block rounded-2xl border border-stone-200 bg-white p-4 active:bg-stone-50">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium">
                    {r.name}
                    {r.isTest && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">TEST</span>}
                  </div>
                  <div className="text-xs text-stone-500">
                    {fmtDate(r.date, { weekday: true })}
                    {r.type ? ` · ${r.type}` : ""}
                  </div>
                </div>
                <span className="text-stone-400" aria-hidden>
                  ›
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
                {[
                  ["Came", fmtInt(r.attendance)],
                  ["Show-up", fmtPct(r.showUpRate)],
                  ["New", fmtInt(r.firstTimers)],
                  ["Rating", fmtRating(r.avgRating)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-stone-50 py-1.5">
                    <dt className="text-[10px] uppercase tracking-wide text-stone-500">{label}</dt>
                    <dd className="text-sm font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
