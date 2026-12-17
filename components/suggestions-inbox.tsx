"use client";

import { useMemo, useState } from "react";
import type { Suggestion, SuggestionStatus } from "@/lib/data";
import { updateSuggestionAction } from "@/app/(app)/suggestions/actions";
import { fmtHkDateTime } from "@/lib/format";
import { buttonStyles, inputStyles } from "@/components/ui";
import { useConfirmChanges } from "@/components/forms/confirm-changes";

const STATUSES: SuggestionStatus[] = ["New", "In progress", "Done"];
type StatusFilter = "open" | SuggestionStatus | "all";

const STATUS_STYLE: Record<SuggestionStatus, string> = {
  New: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
  "In progress": "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  Done: "bg-brand-50 text-brand-800 ring-1 ring-brand-100",
};

function StatusBadge({ status }: { status: SuggestionStatus }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>{status}</span>;
}

function UrgentBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
      <span aria-hidden>!</span> Urgent
    </span>
  );
}

export function SuggestionsInbox({ suggestions, canEdit }: { suggestions: Suggestion[]; canEdit: boolean }) {
  const [status, setStatus] = useState<StatusFilter>("open");
  const [topic, setTopic] = useState("");
  const [urgentOnly, setUrgentOnly] = useState(false);

  const counts = useMemo(() => {
    const c = { New: 0, "In progress": 0, Done: 0 } as Record<SuggestionStatus, number>;
    for (const s of suggestions) c[s.status]++;
    return c;
  }, [suggestions]);
  const urgentOpen = suggestions.filter((s) => s.urgent && s.status !== "Done").length;

  // Topics come from the data, most common first (never a hard-coded list).
  const topics = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of suggestions) if (s.topic) m.set(s.topic, (m.get(s.topic) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [suggestions]);

  const shown = suggestions.filter(
    (s) =>
      (status === "all" || (status === "open" ? s.status !== "Done" : s.status === status)) &&
      (!topic || s.topic === topic) &&
      (!urgentOnly || s.urgent),
  );

  const tabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: "open", label: "Open", count: counts.New + counts["In progress"] },
    { id: "New", label: "New", count: counts.New },
    { id: "In progress", label: "In progress", count: counts["In progress"] },
    { id: "Done", label: "Done", count: counts.Done },
    { id: "all", label: "All", count: suggestions.length },
  ];

  return (
    <div className="space-y-4">
      {urgentOpen > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <span className="font-semibold">
            {urgentOpen === 1 ? "1 urgent suggestion is" : `${urgentOpen} urgent suggestions are`} still open.
          </span>
          <button
            type="button"
            onClick={() => {
              setStatus("open");
              setUrgentOnly(true);
              setTopic("");
            }}
            className="font-medium underline underline-offset-2 hover:no-underline"
          >
            Show them
          </button>
        </div>
      )}

      {/* Filters, in one row above the list */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const on = status === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setStatus(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  on ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"
                }`}
              >
                {t.label}
                <span className={`tabular-nums text-xs ${on ? "text-stone-300" : "text-stone-400"}`}>{t.count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className={`${inputStyles} py-1.5 sm:w-64`}
          >
            <option value="">All topics</option>
            {topics.map(([t, n]) => (
              <option key={t} value={t}>
                {t} ({n})
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={urgentOnly} onChange={(e) => setUrgentOnly(e.target.checked)} className="h-4 w-4 accent-red-600" />
            Urgent only
          </label>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-stone-700">
            {status === "open" && !topic && !urgentOnly ? "Nothing open. Everything has been dealt with." : "No suggestions match these filters."}
          </p>
          {(topic || urgentOnly || status !== "open") && (
            <button
              type="button"
              onClick={() => {
                setStatus("open");
                setTopic("");
                setUrgentOnly(false);
              }}
              className="mt-2 text-sm font-medium text-brand-700 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((s) => (
            <SuggestionCard key={s.key} suggestion={s} canEdit={canEdit} />
          ))}
        </ul>
      )}
      <p className="text-xs text-stone-500">
        Suggestions are anonymous. A reply email appears only when the person chose to leave one.
      </p>
    </div>
  );
}

function SuggestionCard({ suggestion: s, canEdit }: { suggestion: Suggestion; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [saved, setSaved] = useState(false);
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.replyEmail);

  return (
    <li className={`rounded-2xl border bg-white p-4 sm:p-5 ${s.urgent && s.status !== "Done" ? "border-red-200" : "border-stone-200"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-stone-500">{s.submittedAt ? fmtHkDateTime(s.submittedAt) : "Date unknown"}</span>
        {s.topic && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">{s.topic}</span>}
        {s.urgent && <UrgentBadge />}
        <span className="ml-auto">
          <StatusBadge status={s.status} />
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-stone-900">{s.message || "(No message)"}</p>

      {s.replyEmail && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-stone-500">Left an email for a reply:</span>
          {showEmail ? (
            looksLikeEmail ? (
              <a href={`mailto:${s.replyEmail}`} className="font-medium text-brand-700 hover:underline">
                {s.replyEmail}
              </a>
            ) : (
              <span className="font-medium text-stone-800">{s.replyEmail}</span>
            )
          ) : (
            <button type="button" onClick={() => setShowEmail(true)} className="font-medium text-brand-700 hover:underline">
              Show email
            </button>
          )}
        </div>
      )}

      {s.actionTaken && !editing && (
        <div className="mt-3 rounded-xl bg-stone-50 px-3 py-2 text-sm">
          <span className="font-medium text-stone-700">Action taken: </span>
          <span className="whitespace-pre-wrap break-words text-stone-700">{s.actionTaken}</span>
        </div>
      )}

      {canEdit &&
        (editing ? (
          <SuggestionEditor
            suggestion={s}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              setSaved(true);
            }}
          />
        ) : (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSaved(false);
                setEditing(true);
              }}
              className={`${buttonStyles.secondary} px-3 py-1.5`}
            >
              Update status
            </button>
            <span aria-live="polite" className="text-sm text-brand-700">
              {saved ? "Saved ✓" : ""}
            </span>
          </div>
        ))}
    </li>
  );
}

function SuggestionEditor({
  suggestion: s,
  onCancel,
  onSaved,
}: {
  suggestion: Suggestion;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<SuggestionStatus>(s.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { formRef, onSubmit, dialog } = useConfirmChanges({
    labels: { status: "Status", actionTaken: "Action taken" },
    action: async (fd) => {
      setSaving(true);
      setError("");
      const res = await updateSuggestionAction(fd);
      setSaving(false);
      if (res.ok) onSaved();
      else setError(res.error);
    },
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:p-4">
      <input type="hidden" name="rowNumber" value={s.rowNumber} />
      <input type="hidden" name="key" value={s.key} />

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-stone-800">Status</legend>
        <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-stone-200">
          {STATUSES.map((st) => (
            <label
              key={st}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300 ${
                status === st ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100"
              }`}
            >
              <input type="radio" name="status" value={st} checked={status === st} onChange={() => setStatus(st)} className="sr-only" />
              {st}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-stone-800">Action taken</span>
        <textarea
          name="actionTaken"
          defaultValue={s.actionTaken}
          maxLength={1000}
          rows={3}
          placeholder="e.g. Raised with the prayer room committee on 12 Feb"
          className={`${inputStyles} resize-y`}
        />
      </label>

      {error && <p className="text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={`${buttonStyles.secondary} px-3 py-1.5`} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className={`${buttonStyles.primary} px-3 py-1.5`} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
      {dialog}
    </form>
  );
}
