import "server-only";
import { getUsers, normaliseEmail, type Role } from "@/lib/data";

/**
 * Who may do what. Every permission check in the app goes through this file,
 * so adding a role later (for example "welfare") is a one-file change.
 */

/** Emails in OWNER_EMAIL are always admins, even if the Users tab is empty or unreachable. */
export function ownerEmails(): string[] {
  return (process.env.OWNER_EMAIL ?? "")
    .split(",")
    .map(normaliseEmail)
    .filter(Boolean);
}

export function isOwner(email: string): boolean {
  return ownerEmails().includes(normaliseEmail(email));
}

/** The user's role, or null if they have no access. */
export async function getRoleForEmail(email: string): Promise<Role | null> {
  if (isOwner(email)) return "admin";
  try {
    const users = await getUsers();
    return users.find((u) => u.email === normaliseEmail(email))?.role ?? null;
  } catch (err) {
    // If the Sheet can't be reached, only the owner gets in. Better locked than open.
    console.error("Could not read the Users tab:", err);
    return null;
  }
}

export const can = {
  manageUsers: (role: Role) => role === "admin",
  editEvents: (role: Role) => role === "admin" || role === "editor",
  editSuggestions: (role: Role) => role === "admin" || role === "editor",
  /** Downloads leave the dashboard, so admins only. */
  exportData: (role: Role) => role === "admin",
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  editor: "Editor",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Everything, including giving and removing access",
  editor: "View everything, create and wrap up events, update suggestions",
};
