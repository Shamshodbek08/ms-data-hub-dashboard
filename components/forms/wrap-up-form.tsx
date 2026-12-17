"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { wrapUpAction, type FormResult } from "@/app/(app)/events/actions";
import { buttonStyles, Notice } from "@/components/ui";
import { Field, FormSection, ListSelect, TextArea, TextInput } from "./fields";
import { useConfirmChanges } from "./confirm-changes";

const LABELS: Record<string, string> = {
  headCount: "Head count",
  budget: "Budget (HK$)",
  actualCost: "Actual cost (HK$)",
  income: "Income (HK$)",
  whatWorked: "What worked",
  whatToChange: "What to change",
  runAgain: "Run it again?",
};

export type WrapUpDefaults = {
  headCount: string;
  budget: string;
  actualCost: string;
  income: string;
  whatWorked: string;
  whatToChange: string;
  runAgain: string;
};

export function WrapUpForm({
  eventId,
  usesCheckin,
  defaults,
  runAgainOptions,
}: {
  eventId: string;
  usesCheckin: boolean;
  defaults: WrapUpDefaults;
  runAgainOptions: string[];
}) {
  const [state, formAction, pending] = useActionState<FormResult, FormData>(wrapUpAction.bind(null, eventId), null);
  const err = state?.fields ?? {};
  const [v, setV] = useState(defaults);
  const { formRef, onSubmit, dialog } = useConfirmChanges({ action: formAction, labels: LABELS });
  const set = (k: keyof WrapUpDefaults) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
      {state?.error && (
        <Notice tone="error" title="Not saved">
          {state.error}
        </Notice>
      )}

      {!usesCheckin && (
        <FormSection title="Attendance" description="This event didn't use check-in, so count heads instead.">
          <Field label="Head count" hint="How many people came, roughly." error={err.headCount}>
            <TextInput type="number" name="headCount" value={v.headCount} onChange={set("headCount")} min={0} step={1} inputMode="numeric" invalid={!!err.headCount} />
          </Field>
        </FormSection>
      )}

      <FormSection title="Money" description="In HK$. Leave a box empty if you don't know yet.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Budget" error={err.budget}>
            <TextInput type="number" name="budget" value={v.budget} onChange={set("budget")} min={0} inputMode="decimal" invalid={!!err.budget} />
          </Field>
          <Field label="Actual cost" error={err.actualCost}>
            <TextInput type="number" name="actualCost" value={v.actualCost} onChange={set("actualCost")} min={0} inputMode="decimal" invalid={!!err.actualCost} />
          </Field>
          <Field label="Income" hint="Ticket sales, sponsors." error={err.income}>
            <TextInput type="number" name="income" value={v.income} onChange={set("income")} min={0} inputMode="decimal" invalid={!!err.income} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="How it went">
        <Field label="What worked" error={err.whatWorked}>
          <TextArea name="whatWorked" value={v.whatWorked} onChange={set("whatWorked")} maxLength={1000} placeholder="e.g. Great turnout, smooth food queue" />
        </Field>
        <Field label="What to change next time" error={err.whatToChange}>
          <TextArea name="whatToChange" value={v.whatToChange} onChange={set("whatToChange")} maxLength={1000} placeholder="e.g. More seating for families" />
        </Field>
        <Field label="Run it again?">
          <ListSelect name="runAgain" value={v.runAgain} onChange={(x) => setV((s) => ({ ...s, runAgain: x }))} options={runAgainOptions} />
        </Field>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href={`/events/${encodeURIComponent(eventId)}`} className={buttonStyles.secondary}>
          Cancel
        </Link>
        <button type="submit" className={buttonStyles.primary} disabled={pending}>
          {pending ? "Saving to the Sheet…" : "Save wrap-up"}
        </button>
      </div>

      {dialog}
    </form>
  );
}
