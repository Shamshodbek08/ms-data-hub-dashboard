"use client";

import { useTransition } from "react";
import { changeRoleAction, removeUserAction } from "@/app/(app)/users/actions";
import { buttonStyles } from "@/components/ui";

export function RoleSelect({ email, role }: { email: string; role: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <select
      aria-label={`Role for ${email}`}
      defaultValue={role}
      disabled={pending}
      onChange={(e) => {
        const fd = new FormData();
        fd.set("email", email);
        fd.set("role", e.target.value);
        startTransition(() => changeRoleAction(fd));
      }}
      className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500 disabled:opacity-60"
    >
      <option value="editor">Editor</option>
      <option value="admin">Admin</option>
    </select>
  );
}

export function RemoveButton({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={buttonStyles.danger}
      onClick={() => {
        if (!confirm(`Remove access for ${email}? They won't be able to sign in any more.`)) return;
        const fd = new FormData();
        fd.set("email", email);
        startTransition(() => removeUserAction(fd));
      }}
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
