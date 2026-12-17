import { requireAdmin } from "@/lib/auth/session";
import { ownerEmails, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";
import { getUsers, isSheetConfigured, type AppUser } from "@/lib/data";
import { AddUserForm } from "@/components/users/add-user-form";
import { RemoveButton, RoleSelect } from "@/components/users/user-row-controls";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";

export const metadata = { title: "Access · MS Data Hub" };

export default async function UsersPage() {
  const me = await requireAdmin();
  const connected = isSheetConfigured();

  let users: AppUser[] = [];
  let loadError = false;
  if (connected) {
    try {
      users = await getUsers();
    } catch (err) {
      console.error(err);
      loadError = true;
    }
  }
  const owners = ownerEmails();

  return (
    <>
      <PageHeader title="Access" description="Who can sign in to the dashboard, and what they can do." />

      <div className="space-y-6">
        {!connected && (
          <Notice tone="info" title="Only the owner can sign in for now">
            Adding people works once the Google Sheet is connected (next milestone). The list is stored in a
            &ldquo;Users&rdquo; tab that the dashboard creates for you.
          </Notice>
        )}
        {loadError && (
          <Notice tone="error" title="Couldn't reach the Google Sheet">
            The access list couldn&apos;t be loaded. Try again in a minute.
          </Notice>
        )}

        <Card>
          <h2 className="text-base font-semibold">Give someone access</h2>
          <p className="mb-4 mt-1 text-sm text-stone-500">
            They sign in with this Google account. No invite email is sent, so let them know.
          </p>
          <AddUserForm disabled={!connected || loadError} />
          <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
            {(["admin", "editor"] as const).map((r) => (
              <div key={r} className="rounded-xl bg-stone-50 px-3 py-2">
                <dt className="font-medium">{ROLE_LABELS[r]}</dt>
                <dd className="text-stone-500">{ROLE_DESCRIPTIONS[r]}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-0">
          <div className="border-b border-stone-100 px-5 py-4">
            <h2 className="text-base font-semibold">People with access</h2>
            <p className="text-sm text-stone-500">
              {owners.length + users.length} {owners.length + users.length === 1 ? "person" : "people"}
            </p>
          </div>
          <ul className="divide-y divide-stone-100">
            {owners.map((email) => (
              <li key={email} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{email}</div>
                  <div className="text-xs text-stone-500">Permanent full access</div>
                </div>
                <Badge tone="brand">Owner</Badge>
              </li>
            ))}
            {users.map((u) => {
              const isMe = u.email === me.email;
              return (
                <li key={u.email} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {u.email} {isMe && <span className="font-normal text-stone-500">(you)</span>}
                    </div>
                    <div className="text-xs text-stone-500">
                      {u.addedBy ? `Added by ${u.addedBy}` : "Added"}
                      {u.addedOn ? ` · ${u.addedOn}` : ""}
                    </div>
                  </div>
                  {isMe ? (
                    <Badge>{ROLE_LABELS[u.role]}</Badge>
                  ) : (
                    <div className="flex items-center gap-1">
                      <RoleSelect key={`${u.email}-${u.role}`} email={u.email} role={u.role} />
                      <RemoveButton email={u.email} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
