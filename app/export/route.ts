import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { isExportTab, isSheetConfigured, readExportTables } from "@/lib/data";
import { buildCsv, buildXlsx } from "@/lib/export/files";

/**
 * Downloads: /export → every data tab as one Excel file; /export?tab=Signups&format=csv
 * → one tab as CSV. Admins only. Read live from the Sheet, values only.
 */
export const dynamic = "force-dynamic";

function hkDate(): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong" }).format(new Date());
}

function plain(status: number, message: string): Response {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return plain(401, "Please sign in first.");
  if (!can.exportData(user.role)) return plain(403, "Only admins can export data.");
  if (!isSheetConfigured()) return plain(503, "The Google Sheet isn't connected.");

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const tabParam = url.searchParams.get("tab");
  if (format === "csv" && (!tabParam || !isExportTab(tabParam))) return plain(400, "Choose which tab to export as CSV.");
  const tab = tabParam && isExportTab(tabParam) ? tabParam : undefined;

  let tables;
  try {
    tables = await readExportTables(format === "csv" ? tab : undefined);
  } catch (err) {
    console.error(err);
    return plain(502, "Couldn't read the Google Sheet. Try again in a minute.");
  }
  if (tables.length === 0) return plain(404, "That tab isn't in the Sheet.");

  // A record of who downloaded what (server logs only; never personal data from the Sheet).
  console.info(`[export] ${user.email} downloaded ${format === "csv" ? `${tab} (CSV)` : "all tabs (Excel)"}`);

  const date = hkDate();
  const common = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (format === "csv") {
    const body = buildCsv(tables[0].rows);
    return new Response(body, {
      headers: {
        ...common,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ms-data-hub-${tables[0].name.toLowerCase()}-${date}.csv"`,
      },
    });
  }

  const xlsx = buildXlsx(tables);
  return new Response(new Blob([xlsx as BlobPart]), {
    headers: {
      ...common,
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="ms-data-hub-${date}.xlsx"`,
    },
  });
}
