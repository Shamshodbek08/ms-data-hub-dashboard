import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { getLastUpdated, getSuggestions, isSheetConfigured } from "@/lib/data";
import { InboxIcon } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";
import { DataToolbar } from "@/components/data-toolbar";
import { SheetError } from "@/components/sheet-error";
import { SuggestionsInbox } from "@/components/suggestions-inbox";

export const metadata = { title: "Suggestions · MS Data Hub" };

export default async function SuggestionsPage() {
  const user = await requireUser();
  const canEdit = can.editSuggestions(user.role);
  const header = (actions?: React.ReactNode) => (
    <PageHeader
      title="Suggestions"
      description={canEdit ? "Anonymous suggestions from members, newest first. Mark each one In progress or Done." : "Anonymous suggestions from members, newest first."}
      actions={actions}
    />
  );

  if (!isSheetConfigured()) return (<>{header()}<SheetError notConfigured /></>);

  let suggestions, updatedAt;
  try {
    [suggestions, updatedAt] = await Promise.all([getSuggestions(), getLastUpdated()]);
  } catch (err) {
    console.error(err);
    return (<>{header()}<SheetError /></>);
  }

  return (
    <>
      {header(<DataToolbar updatedAt={updatedAt} />)}
      {suggestions.length === 0 ? (
        <EmptyState icon={<InboxIcon className="h-8 w-8" />} title="No suggestions yet">
          When someone fills in the Suggestions survey, it shows up here so you can mark it In progress or Done.
        </EmptyState>
      ) : (
        <SuggestionsInbox suggestions={suggestions} canEdit={canEdit} />
      )}
    </>
  );
}
