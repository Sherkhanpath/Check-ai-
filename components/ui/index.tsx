import type { Priority, Status } from "@/types";
import { SearchX } from "lucide-react";
export function PageHeader({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div>
        <h1>{title}</h1>
        <p className="mt-1">{sub}</p>
      </div>
      {children}
    </div>
  );
}
export function StatusBadge({
  value,
}: {
  value: Status | "Completed" | string;
}) {
  return (
    <span className={"badge " + value}>
      <i />
      {value}
    </span>
  );
}
export function PriorityBadge({ value }: { value: Priority }) {
  return <span className={"badge " + value}>{value}</span>;
}
export function EmptyState() {
  return (
    <div className="text-center py-12">
      <SearchX className="mx-auto mb-3" />
      <h2>No requirements found</h2>
      <p>Try another search or filter.</p>
    </div>
  );
}
export function Loading() {
  return (
    <div
      aria-label="Loading"
      role="status"
      className="grid gap-6 animate-pulse"
    >
      <div className="card h-36" />
      <div className="card h-80" />
    </div>
  );
}
