import { signOut } from "@/auth";
import type { CurrentUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";

function initials(name: string) {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
}

export function UserMenu({ user, compact = false }: { user: CurrentUser; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-semibold text-stone-700"
        aria-hidden
      >
        {initials(user.name)}
      </div>
      {!compact && (
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-medium">{user.name}</div>
          <div className="truncate text-xs text-stone-500">{ROLE_LABELS[user.role]}</div>
        </div>
      )}
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          className="rounded-lg px-2 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
