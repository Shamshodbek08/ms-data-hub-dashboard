/** Cache tag shared by every Sheet read. Writes and the Refresh button expire it. */
export const SHEET_CACHE_TAG = "sheet";

/** Sheet reads are cached for this many seconds (the Sheets API has rate limits). */
export const SHEET_CACHE_SECONDS = 60;
