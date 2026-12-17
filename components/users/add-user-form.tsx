"use client";

import { useActionState, useEffect, useRef } from "react";
import { addUserAction, type ActionResult } from "@/app/(app)/users/actions";
import { buttonStyles, inputStyles, Notice } from "@/components/ui";

export function AddUserForm({ disabled }: { disabled: boolean }) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(addUserAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Google email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            placeholder="name@gmail.com"
            className={inputStyles}
            disabled={disabled || pending}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Role</span>
          <select name="role" defaultValue="editor" className={`${inputStyles} sm:w-36`} disabled={disabled || pending}>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="submit" className={buttonStyles.primary} disabled={disabled || pending}>
          {pending ? "Adding…" : "Give access"}
        </button>
      </div>
      {state && <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>}
    </form>
  );
}
