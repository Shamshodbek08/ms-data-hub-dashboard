import "server-only";
import { unstable_cache } from "next/cache";
import { SHEET_CACHE_SECONDS, SHEET_CACHE_TAG } from "./cache";
import { appendRow, deleteRow, ensureTab, isSheetConfigured, listTabs, readTab, writeCells } from "./sheets";

export type Role = "admin" | "editor";
export const ROLES: Role[] = ["admin", "editor"];

export type AppUser = {
  email: string;
  role: Role;
  addedBy: string;
  addedOn: string;
};

const TAB = "Users";
const HEADERS = ["Email", "Role", "Added by", "Added on"] as const;

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

function parseRole(value: unknown): Role | null {
  const v = String(value ?? "").trim().toLowerCase();
  return v === "admin" || v === "editor" ? v : null;
}

async function readUsersUncached(): Promise<(AppUser & { rowNumber: number })[]> {
  if (!isSheetConfigured()) return [];
  const tabs = await listTabs();
  if (!tabs.some((t) => t.title === TAB)) return [];
  const { rows } = await readTab(TAB);
  const users: (AppUser & { rowNumber: number })[] = [];
  for (const row of rows) {
    const email = normaliseEmail(String(row.values["Email"] ?? ""));
    const role = parseRole(row.values["Role"]);
    if (!email || !role) continue; // skip blank or invalid rows rather than crash
    users.push({
      email,
      role,
      addedBy: String(row.values["Added by"] ?? ""),
      addedOn: String(row.values["Added on"] ?? ""),
      rowNumber: row.rowNumber,
    });
  }
  return users;
}

const readUsersCached = unstable_cache(readUsersUncached, ["users-v1"], {
  revalidate: SHEET_CACHE_SECONDS,
  tags: [SHEET_CACHE_TAG],
});

/** Everyone in the Users tab (the owner from OWNER_EMAIL is not stored there). */
export async function getUsers(): Promise<AppUser[]> {
  const users = await readUsersCached();
  return users.map((u) => ({ email: u.email, role: u.role, addedBy: u.addedBy, addedOn: u.addedOn }));
}

function hongKongNow(): string {
  // e.g. 2026-12-16 19:03, matching the format the surveys write.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

export async function addUser(email: string, role: Role, addedBy: string): Promise<void> {
  const clean = normaliseEmail(email);
  await ensureTab(TAB, [...HEADERS]);
  const existing = await readUsersUncached();
  if (existing.some((u) => u.email === clean)) {
    throw new Error("That email already has access.");
  }
  await appendRow(TAB, [...HEADERS], {
    Email: clean,
    Role: role,
    "Added by": normaliseEmail(addedBy),
    "Added on": hongKongNow(),
  });
}

export async function updateUserRole(email: string, role: Role): Promise<void> {
  const clean = normaliseEmail(email);
  const existing = await readUsersUncached();
  const user = existing.find((u) => u.email === clean);
  if (!user) throw new Error("That user was not found.");
  await writeCells(TAB, [...HEADERS], [{ rowNumber: user.rowNumber, header: "Role", value: role }]);
}

export async function removeUser(email: string): Promise<void> {
  const clean = normaliseEmail(email);
  const existing = await readUsersUncached();
  const user = existing.find((u) => u.email === clean);
  if (!user) throw new Error("That user was not found.");
  await deleteRow(TAB, user.rowNumber);
}
