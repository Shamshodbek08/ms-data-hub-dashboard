"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { createEventAction, type FormResult } from "@/app/(app)/events/actions";
import { suggestEventId } from "@/lib/event-id";
import { buttonStyles, Notice } from "@/components/ui";
import { Field, FormSection, ListSelect, TextInput, YesNoToggle } from "./fields";

type Lists = { type: string[]; audience: string[]; channel: string[] };

export function NewEventForm({ lists, existingIds }: { lists: Lists; existingIds: string[] }) {
  const [state, formAction, pending] = useActionState<FormResult, FormData>(createEventAction, null);
  const err = state?.fields ?? {};

  // Controlled fields, so nothing is lost if the server sends back an error.
  const [v, setV] = useState({
    name: "",
    date: "",
    startTime: "",
    durationHours: "",
    type: "",
    audience: "",
    venue: "",
    price: "0",
    quota: "",
    promotionStart: "",
    partner: "",
    feedbackQuestion: "",
  });
  const [flags, setFlags] = useState({ onCampus: true, familyGuests: false, paid: false, whatsapp: false, usesCheckin: true });
  const [channels, setChannels] = useState<string[]>([]);
  const [isTest, setIsTest] = useState(false);
  const [customId, setCustomId] = useState<string | null>(null);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const setFlag = (k: keyof typeof flags) => (b: boolean) => setFlags((s) => ({ ...s, [k]: b }));
  const suggested = useMemo(() => suggestEventId(v.date, v.name, existingIds, isTest), [v.date, v.name, existingIds, isTest]);
  const id = customId ?? suggested;

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && (
        <Notice tone="error" title="Not saved">
          {state.error}
        </Notice>
      )}

      <FormSection title="The basics">
        <Field label="Event name" required error={err.name} hint="As people will see it on the sign-up form, e.g. Iftar Night.">
          <TextInput name="name" value={v.name} onChange={set("name")} required maxLength={120} invalid={!!err.name} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Date" required error={err.date}>
            <TextInput type="date" name="date" value={v.date} onChange={set("date")} required invalid={!!err.date} />
          </Field>
          <Field label="Start time" error={err.startTime}>
            <TextInput type="time" name="startTime" value={v.startTime} onChange={set("startTime")} invalid={!!err.startTime} />
          </Field>
          <Field label="Duration (hours)" error={err.durationHours}>
            <TextInput type="number" name="durationHours" value={v.durationHours} onChange={set("durationHours")} min={0} step={0.5} inputMode="decimal" invalid={!!err.durationHours} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <ListSelect name="type" value={v.type} onChange={(x) => setV((s) => ({ ...s, type: x }))} options={lists.type} />
          </Field>
          <Field label="Audience">
            <ListSelect name="audience" value={v.audience} onChange={(x) => setV((s) => ({ ...s, audience: x }))} options={lists.audience} />
          </Field>
        </div>
        <Field label="Venue">
          <TextInput name="venue" value={v.venue} onChange={set("venue")} maxLength={120} placeholder="e.g. Atrium" />
        </Field>
        <YesNoToggle name="onCampus" label="On campus" checked={flags.onCampus} onChange={setFlag("onCampus")} />
      </FormSection>

      <FormSection title="Sign-up and promotion">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price (HK$)" hint="0 if free." error={err.price}>
            <TextInput type="number" name="price" value={v.price} onChange={set("price")} min={0} inputMode="decimal" invalid={!!err.price} />
          </Field>
          <Field label="Quota" hint="Leave empty if unlimited." error={err.quota}>
            <TextInput type="number" name="quota" value={v.quota} onChange={set("quota")} min={0} step={1} inputMode="numeric" invalid={!!err.quota} />
          </Field>
          <Field label="Promotion start" error={err.promotionStart}>
            <TextInput type="date" name="promotionStart" value={v.promotionStart} onChange={set("promotionStart")} invalid={!!err.promotionStart} />
          </Field>
        </div>
        {lists.channel.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-800">Main channels used</legend>
            <div className="flex flex-wrap gap-2">
              {lists.channel.map((c) => {
                const on = channels.includes(c);
                return (
                  <label
                    key={c}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm transition ${
                      on ? "border-brand-500 bg-brand-50 text-brand-800" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="channels"
                      value={c}
                      checked={on}
                      onChange={() => setChannels((s) => (on ? s.filter((x) => x !== c) : [...s, c]))}
                      className="sr-only"
                    />
                    {c}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <Field label="Partner" hint="Another society or organisation running it with MS, if any.">
          <TextInput name="partner" value={v.partner} onChange={set("partner")} maxLength={120} />
        </Field>
      </FormSection>

      <FormSection title="Survey settings" description="These change what the sign-up, check-in and feedback forms show for this event.">
        <YesNoToggle
          name="familyGuests"
          label="Family guests"
          description="The sign-up form asks how many guests they're bringing."
          checked={flags.familyGuests}
          onChange={setFlag("familyGuests")}
        />
        <YesNoToggle name="paid" label="Paid event" description="The sign-up form shows the payment note." checked={flags.paid} onChange={setFlag("paid")} />
        <YesNoToggle
          name="usesCheckin"
          label="Uses check-in"
          description="A check-in QR at the door. Turn off for booths or open events; you'll enter a head count afterwards."
          checked={flags.usesCheckin}
          onChange={setFlag("usesCheckin")}
        />
        <YesNoToggle name="whatsapp" label="WhatsApp group" description="For the record only. It doesn't change any form." checked={flags.whatsapp} onChange={setFlag("whatsapp")} />
        <Field label="Feedback question (optional)" hint="Added to the feedback form with Yes / No / Not sure answers." error={err.feedbackQuestion}>
          <TextInput name="feedbackQuestion" value={v.feedbackQuestion} onChange={set("feedbackQuestion")} maxLength={200} placeholder="e.g. Was there enough food?" />
        </Field>
      </FormSection>

      <FormSection title="Event ID" description="Made from the date and name. The surveys use it to file every response under this event.">
        <div className="rounded-xl bg-stone-50 px-4 py-3">
          {id ? (
            <div className="font-mono text-lg font-semibold tracking-tight">{id}</div>
          ) : (
            <div className="text-sm text-stone-500">Fill in the name and date to make the ID.</div>
          )}
        </div>
        <Field label="Change the ID (optional)" error={err.id} hint="Capital letters, digits and dashes, ending in a number.">
          <TextInput
            name="id"
            value={id}
            onChange={(e) => setCustomId(e.target.value.toUpperCase())}
            placeholder="2027-02-IFTAR-1"
            className="font-mono"
            invalid={!!err.id}
            required
          />
        </Field>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {customId !== null && (
            <button type="button" onClick={() => setCustomId(null)} className="font-medium text-brand-700 hover:underline">
              Use the suggested ID
            </button>
          )}
          <label className="inline-flex items-center gap-2 text-stone-700">
            <input type="checkbox" checked={isTest} onChange={(e) => setIsTest(e.target.checked)} className="h-4 w-4 accent-brand-600" />
            This is a test event (ID starts with TEST-, hidden by default)
          </label>
        </div>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href="/events" className={buttonStyles.secondary}>
          Cancel
        </Link>
        <button type="submit" className={buttonStyles.primary} disabled={pending || !id}>
          {pending ? "Saving to the Sheet…" : "Save event"}
        </button>
      </div>
    </form>
  );
}
