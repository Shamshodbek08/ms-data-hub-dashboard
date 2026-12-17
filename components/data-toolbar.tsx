import { refreshDataAction, setShowTestAction } from "@/app/(app)/actions";
import { fmtHkDateTime } from "@/lib/format";
import { SubmitButton } from "./submit-button";

/** "Updated 14:05 · Refresh" plus the "Show test events" switch (left out when showTest is not given). */
export function DataToolbar({ updatedAt, showTest }: { updatedAt: number; showTest?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
      {showTest !== undefined && (
      <form action={setShowTestAction}>
        <input type="hidden" name="show" value={showTest ? "0" : "1"} />
        <SubmitButton
          role="switch"
          aria-checked={showTest}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-700 transition hover:bg-stone-50"
        >
          <span
            className={`relative inline-block h-4 w-7 rounded-full transition ${showTest ? "bg-brand-600" : "bg-stone-300"}`}
            aria-hidden
          >
            <span
              className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${showTest ? "left-3.5" : "left-0.5"}`}
            />
          </span>
          Show test events
        </SubmitButton>
      </form>
      )}
      <form action={refreshDataAction} className="flex items-center gap-2">
        <span className="hidden sm:inline">Updated {fmtHkDateTime(updatedAt)}</span>
        <SubmitButton
          pendingLabel="Refreshing…"
          className="rounded-full border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-700 transition hover:bg-stone-50"
        >
          Refresh
        </SubmitButton>
      </form>
    </div>
  );
}
