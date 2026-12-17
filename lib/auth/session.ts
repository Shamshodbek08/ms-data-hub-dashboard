import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "@/lib/data";
import { getRoleForEmail, isOwner } from "./roles";

export type CurrentUser = {
  email: string;
  name: string;
  role: Role;
  isOwner: boolean;
};

/**
 * The signed-in user with their CURRENT role. The role is re-checked against the
 * Users list on every request (cached ~60s), so removing someone takes effect
 * without waiting for their login to expire.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  const role = await getRoleForEmail(email);
  if (!role) return null;
  return {
    email: email.toLowerCase(),
    name: session.user?.name ?? email,
    role,
    isOwner: isOwner(email),
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?error=AccessDenied");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
