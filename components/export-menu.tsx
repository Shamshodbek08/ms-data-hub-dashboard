"use client";

import { useEffect, useRef, useState } from "react";

const CSV_TABS: { tab: string; label: string }[] = [
  { tab: "Events", label: "Events" },
  { tab: "Signups", label: "Sign-ups" },
  { tab: "Checkins", label: "Check-ins" },
  { tab: "Feedback", label: "Feedback" },
  { tab: "Suggestions", label: "Suggestions" },
];

const item = "block rounded-lg px-3 py-2 text-sm text-stone-800 hover:bg-stone-100 focus:bg-stone-100 focus:outline-none";

/** Admin-only download menu. Plain links (no prefetching): the browser saves the file. */
export function ExportMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden>
          <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 14.5V16h12v-1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Export
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-64 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg">
          <a role="menuitem" href="/export" download onClick={() => setOpen(false)} className={item}>
            <span className="font-medium">Everything (Excel)</span>
            <span className="block text-xs text-stone-500">All tabs in one .xlsx file</span>
          </a>
          <div className="my-1 border-t border-stone-100" />
          <div className="px-3 pb-1 pt-1.5 text-xs font-medium text-stone-500">One tab as CSV</div>
          {CSV_TABS.map((t) => (
            <a
              key={t.tab}
              role="menuitem"
              href={`/export?tab=${t.tab}&format=csv`}
              download
              onClick={() => setOpen(false)}
              className={item}
            >
              {t.label}
            </a>
          ))}
          <p className="px-3 pb-1.5 pt-2 text-[11px] leading-snug text-stone-500">
            Includes names and dietary notes. Store the file somewhere private and delete it when done.
          </p>
        </div>
      )}
    </div>
  );
}
