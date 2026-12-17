import "server-only";
import { google, type sheets_v4 } from "googleapis";

/**
 * Low-level Google Sheets access. Only files inside lib/data/ may import this.
 * Pages and components call the plain functions exported from lib/data/index.ts.
 */

export class SheetNotConfiguredError extends Error {
  constructor() {
    super("The Google Sheet connection is not set up yet (SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY).");
    this.name = "SheetNotConfiguredError";
  }
}

export function isSheetConfigured(): boolean {
  return Boolean(
    process.env.SHEET_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY,
  );
}

let cachedClient: sheets_v4.Sheets | null = null;

function getClient(): sheets_v4.Sheets {
  if (!isSheetConfigured()) throw new SheetNotConfiguredError();
  if (!cachedClient) {
    // Vercel often stores the key with literal "\n" sequences; turn them back into line breaks.
    const key = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
    const auth = new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    cachedClient = google.sheets({ version: "v4", auth });
  }
  return cachedClient;
}

function sheetId(): string {
  return process.env.SHEET_ID!;
}

export type CellValue = string | number | boolean;

export type SheetRow = {
  /** 1-based row number in the Sheet (header is row 1). */
  rowNumber: number;
  /** Values keyed by header text. Missing cells are "". */
  values: Record<string, CellValue>;
};

export type SheetTable = {
  headers: string[];
  rows: SheetRow[];
};

/** Quote a tab name for A1 notation. */
function tabRange(tab: string, range?: string): string {
  const quoted = `'${tab.replace(/'/g, "''")}'`;
  return range ? `${quoted}!${range}` : quoted;
}

/** 0-based column index → letter(s): 0 → A, 26 → AA. */
export function columnLetter(index: number): string {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Titles of all tabs in the Sheet. */
export async function listTabs(): Promise<{ title: string; sheetId: number }[]> {
  const res = await getClient().spreadsheets.get({
    spreadsheetId: sheetId(),
    fields: "sheets.properties(title,sheetId)",
  });
  return (res.data.sheets ?? []).map((s) => ({
    title: s.properties?.title ?? "",
    sheetId: s.properties?.sheetId ?? 0,
  }));
}

/**
 * Read a whole tab. Columns are identified by their header text (row 1),
 * never by letter, so reordering columns in the Sheet doesn't break anything.
 */
export async function readTab(tab: string): Promise<SheetTable> {
  const res = await getClient().spreadsheets.values.get({
    spreadsheetId: sheetId(),
    range: tabRange(tab),
    valueRenderOption: "UNFORMATTED_VALUE",
    dateTimeRenderOption: "FORMATTED_STRING",
  });
  return toTable((res.data.values ?? []) as CellValue[][]);
}

/** Turn raw rows (header first) into a table keyed by header text. */
export function toTable(values: CellValue[][]): SheetTable {
  const [headerRow = [], ...rest] = values;
  const headers = headerRow.map((h) => String(h ?? "").trim());
  const rows: SheetRow[] = rest.map((cells, i) => {
    const row: Record<string, CellValue> = {};
    headers.forEach((h, c) => {
      if (h) row[h] = cells?.[c] ?? "";
    });
    return { rowNumber: i + 2, values: row };
  });
  return { headers, rows };
}

/** Read several whole tabs in ONE API call (saves Sheets API quota). */
export async function readTabsRaw(tabs: string[]): Promise<Record<string, CellValue[][]>> {
  const res = await getClient().spreadsheets.values.batchGet({
    spreadsheetId: sheetId(),
    ranges: tabs.map((t) => tabRange(t)),
    valueRenderOption: "UNFORMATTED_VALUE",
    dateTimeRenderOption: "FORMATTED_STRING",
  });
  const out: Record<string, CellValue[][]> = {};
  tabs.forEach((t, i) => {
    out[t] = (res.data.valueRanges?.[i]?.values ?? []) as CellValue[][];
  });
  return out;
}

/** Find a header's column letter, or throw a readable error. */
export function columnFor(headers: string[], header: string): string {
  const idx = headers.indexOf(header);
  if (idx === -1) throw new Error(`Column "${header}" was not found in the Sheet.`);
  return columnLetter(idx);
}

/**
 * Write individual cells, addressed by header text and row number.
 * Uses USER_ENTERED so dates and numbers are parsed the same way as typing them.
 */
export async function writeCells(
  tab: string,
  headers: string[],
  cells: { rowNumber: number; header: string; value: CellValue }[],
): Promise<void> {
  if (cells.length === 0) return;
  await getClient().spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId(),
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: cells.map((c) => ({
        range: tabRange(tab, `${columnFor(headers, c.header)}${c.rowNumber}`),
        values: [[c.value]],
      })),
    },
  });
}

/**
 * Append a row. ONLY for tabs without pre-filled formula rows (for example Users).
 * Never use this on the Events tab.
 */
export async function appendRow(tab: string, headers: string[], values: Record<string, CellValue>): Promise<void> {
  const row = headers.map((h) => values[h] ?? "");
  await getClient().spreadsheets.values.append({
    spreadsheetId: sheetId(),
    range: tabRange(tab, "A1"),
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });
}

/** Delete one row entirely (shifts the rows below up). */
export async function deleteRow(tab: string, rowNumber: number): Promise<void> {
  const tabs = await listTabs();
  const target = tabs.find((t) => t.title === tab);
  if (!target) throw new Error(`Tab "${tab}" was not found in the Sheet.`);
  await getClient().spreadsheets.batchUpdate({
    spreadsheetId: sheetId(),
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: target.sheetId,
              dimension: "ROWS",
              startIndex: rowNumber - 1,
              endIndex: rowNumber,
            },
          },
        },
      ],
    },
  });
}

/** Create a tab with a header row if it doesn't exist yet. */
export async function ensureTab(tab: string, headers: string[]): Promise<void> {
  const tabs = await listTabs();
  if (tabs.some((t) => t.title === tab)) return;
  await getClient().spreadsheets.batchUpdate({
    spreadsheetId: sheetId(),
    requestBody: {
      requests: [{ addSheet: { properties: { title: tab, gridProperties: { frozenRowCount: 1 } } } }],
    },
  });
  await getClient().spreadsheets.values.update({
    spreadsheetId: sheetId(),
    range: tabRange(tab, "A1"),
    valueInputOption: "RAW",
    requestBody: { values: [headers] },
  });
}
