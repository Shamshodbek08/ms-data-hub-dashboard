import { Notice } from "./ui";

/** Shown when the Google Sheet can't be reached or isn't connected. */
export function SheetError({ notConfigured = false }: { notConfigured?: boolean }) {
  return notConfigured ? (
    <Notice tone="info" title="The Google Sheet isn't connected yet">
      Add SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY to the environment settings.
    </Notice>
  ) : (
    <Notice tone="error" title="Couldn't reach the Google Sheet">
      Google didn&apos;t answer just now. Wait a minute and press Refresh. If it keeps happening, check that the Sheet is
      still shared with the dashboard&apos;s service account.
    </Notice>
  );
}
