"use server";

import { updateTag } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import {
  SHEET_CACHE_TAG,
  SUGGESTION_STATUSES,
  SuggestionWriteError,
  isSheetConfigured,
  updateSuggestionStatus,
  type SuggestionStatus,
} from "@/lib/data";

export type SuggestionResult = { ok: true } | { ok: false; error: string };

/** Writes only Status and Action taken for one suggestion. */
export async function updateSuggestionAction(fd: FormData): Promise<SuggestionResult> {
  const user = await requireUser();
  if (!can.editSuggestions(user.role)) return { ok: false, error: "Your role can't update suggestions." };
  if (!isSheetConfigured()) return { ok: false, error: "The Google Sheet isn't connected." };

  const rowNumber = Number(fd.get("rowNumber"));
  const key = String(fd.get("key") ?? "");
  const status = String(fd.get("status") ?? "") as SuggestionStatus;
  const actionTaken = String(fd.get("actionTaken") ?? "").trim();

  if (!Number.isInteger(rowNumber) || rowNumber < 2 || !/^[0-9a-f]{16}$/.test(key)) {
    return { ok: false, error: "Something went wrong with this suggestion. Refresh the page and try again." };
  }
  if (!SUGGESTION_STATUSES.includes(status)) return { ok: false, error: "Choose New, In progress or Done." };
  if (actionTaken.length > 1000) return { ok: false, error: "Action taken is too long (max 1000 characters)." };

  try {
    await updateSuggestionStatus({ rowNumber, key }, status, actionTaken);
  } catch (err) {
    if (err instanceof SuggestionWriteError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "Couldn't save to the Google Sheet. Nothing was changed. Try again in a minute." };
  }

  updateTag(SHEET_CACHE_TAG);
  return { ok: true };
}
