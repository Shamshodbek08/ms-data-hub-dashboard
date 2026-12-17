import { InboxIcon } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Suggestions · MS Data Hub" };

export default function SuggestionsPage() {
  return (
    <>
      <PageHeader title="Suggestions" description="Anonymous suggestions from members, newest first." />
      <EmptyState icon={<InboxIcon className="h-8 w-8" />} title="No suggestions yet">
        New suggestions will appear here so you can mark them In progress or Done.
      </EmptyState>
    </>
  );
}
