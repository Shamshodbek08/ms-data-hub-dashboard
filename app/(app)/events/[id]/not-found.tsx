import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function EventNotFound() {
  return (
    <EmptyState title="Event not found">
      It may have been renamed or removed.{" "}
      <Link href="/events" className="font-medium text-brand-700 hover:underline">
        Back to all events
      </Link>
    </EmptyState>
  );
}
