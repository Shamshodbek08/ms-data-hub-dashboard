"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { isOwner } from "@/lib/auth/roles";
import {
  ROLES,
  SHEET_CACHE_TAG,
  addUser,
  isSheetConfigured,
  normaliseEmail,
  removeUser,
  updateUserRole,
  type Role,
} from "@/lib/data";

export type ActionResult = { ok: boolean; message: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readRole(value: FormDataEntryValue | null): Role | null {
  return ROLES.includes(value as Role) ? (value as Role) : null;
}

function notConnected(): ActionResult {
  return { ok: false, message: "The Google Sheet isn't connected yet, so access can't be changed." };
}

function failed(err: unknown): ActionResult {
  console.error(err);
  const message = err instanceof Error ? err.message : "Something went wrong.";
  return { ok: false, message: `Couldn't save: ${message}` };
}

export async function addUserAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!isSheetConfigured()) return notConnected();

  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const role = readRole(formData.get("role"));
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (!role) return { ok: false, message: "Choose a role." };
  if (isOwner(email)) return { ok: false, message: "That's the owner account. It always has full access." };

  try {
    await addUser(email, role, me.email);
  } catch (err) {
    return failed(err);
  }
  updateTag(SHEET_CACHE_TAG);
  return { ok: true, message: `${email} can now sign in.` };
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  const me = await requireAdmin();
  if (!isSheetConfigured()) return;
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const role = readRole(formData.get("role"));
  if (!role || email === me.email || isOwner(email)) return;
  await updateUserRole(email, role);
  updateTag(SHEET_CACHE_TAG);
}

export async function removeUserAction(formData: FormData): Promise<void> {
  const me = await requireAdmin();
  if (!isSheetConfigured()) return;
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  if (email === me.email || isOwner(email)) return;
  await removeUser(email);
  updateTag(SHEET_CACHE_TAG);
}
