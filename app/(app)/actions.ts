"use server";

import { cookies } from "next/headers";
import { refresh, updateTag } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { SHEET_CACHE_TAG } from "@/lib/data";
import { SHOW_TEST_COOKIE } from "@/lib/view-prefs";

/** "Refresh" button: fetch fresh data from the Sheet now instead of waiting up to 60s. */
export async function refreshDataAction(): Promise<void> {
  await requireUser();
  updateTag(SHEET_CACHE_TAG);
}

/** "Show test events" switch. Remembered in this browser for a year. */
export async function setShowTestAction(formData: FormData): Promise<void> {
  await requireUser();
  const show = formData.get("show") === "1";
  (await cookies()).set(SHOW_TEST_COOKIE, show ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  refresh();
}
