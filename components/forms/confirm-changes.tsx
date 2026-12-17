"use client";

import { startTransition, useEffect, useRef, useState, type FormEvent } from "react";
import { buttonStyles } from "@/components/ui";

/**
 * "Are you sure?" for edits. On Save it compares the form with how it looked when the
 * page opened, lists every change (old → new) and only saves after "Yes, save".
 * Stops accidental edits to the Sheet.
 */

type Change = { label: string; before: string; after: string; warn: boolean };

function read(fd: FormData, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = fd.getAll(k).map((v) => String(v).trim()).filter(Boolean).join(", ");
  return out;
}

function show(v: string): string {
  if (v === "yes") return "Yes";
  if (v === "no") return "No";
  return v || "(empty)";
}

export function useConfirmChanges({
  action,
  labels,
  warnFields = [],
  warnText,
}: {
  action: (fd: FormData) => void;
  /** Form field name → label shown in the list. Only these fields are compared. */
  labels: Record<string, string>;
  /** Fields that deserve an extra note (e.g. they change the survey links). */
  warnFields?: string[];
  warnText?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const initial = useRef<Record<string, string> | null>(null);
  const [pending, setPending] = useState<{ fd: FormData; changes: Change[] } | null>(null);
  const keys = Object.keys(labels);

  // Snapshot the form once, as it was when the page opened.
  useEffect(() => {
    if (formRef.current && !initial.current) initial.current = read(new FormData(formRef.current), keys);
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const now = read(fd, keys);
    const before = initial.current ?? {};
    const changes = keys
      .filter((k) => (before[k] ?? "") !== now[k])
      .map((k) => ({ label: labels[k], before: show(before[k] ?? ""), after: show(now[k]), warn: warnFields.includes(k) }));
    setPending({ fd, changes });
    dialogRef.current?.showModal();
  }

  function confirm() {
    const fd = pending?.fd;
    dialogRef.current?.close();
    if (fd) startTransition(() => action(fd));
  }

  const changes = pending?.changes ?? [];
  const anyWarn = changes.some((c) => c.warn);

  const dialog = (
    <dialog
      ref={dialogRef}
      onClose={() => setPending(null)}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-stone-200 bg-white p-0 text-stone-900 shadow-xl backdrop:bg-stone-900/40"
    >
      <div className="p-5">
        <h2 id="confirm-title" className="text-base font-semibold">
          {changes.length ? "Save these changes to the Sheet?" : "Nothing has changed"}
        </h2>
        {changes.length ? (
          <>
            <p className="mt-1 text-sm text-stone-500">
              Check them before saving. {plural(changes.length)}
            </p>
            <ul className="mt-4 max-h-[50vh] divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200">
              {changes.map((c) => (
                <li key={c.label} className="px-3 py-2.5 text-sm">
                  <div className="font-medium">
                    {c.label}
                    {c.warn && <span className="ml-1.5 text-xs font-normal text-amber-700">changes links</span>}
                  </div>
                  <div className="mt-0.5 break-words text-stone-600">
                    <span className="text-stone-400 line-through">{c.before}</span>
                    <span className="mx-1.5 text-stone-400">→</span>
                    <span className="text-stone-900">{c.after}</span>
                  </div>
                </li>
              ))}
            </ul>
            {anyWarn && warnText && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{warnText}</p>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-stone-500">You haven&apos;t changed anything, so there&apos;s nothing to save.</p>
        )}
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-stone-100 bg-stone-50 px-5 py-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => dialogRef.current?.close()} className={buttonStyles.secondary} autoFocus>
          {changes.length ? "Go back" : "Close"}
        </button>
        {changes.length > 0 && (
          <button type="button" onClick={confirm} className={buttonStyles.primary}>
            Yes, save
          </button>
        )}
      </div>
    </dialog>
  );

  return { formRef, onSubmit, dialog };
}

const plural = (n: number) => (n === 1 ? "1 change." : `${n} changes.`);
