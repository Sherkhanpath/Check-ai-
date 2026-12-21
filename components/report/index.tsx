import type { Requirement } from "@/types";
import { statuses, colors } from "@/lib/utils";
import { StatusBadge } from "../ui";
import Link from "next/link";
export function RequirementCard({ item: r }: { item: Requirement }) {
  return (
    <details
      className="card border-l-4"
      style={{ borderLeftColor: colors[statuses.indexOf(r.status)] }}
    >
      <summary>
        <span className="muted mr-3">{r.key}</span>
        <strong className="mr-4">{r.title}</strong>
        <StatusBadge value={r.status} />
      </summary>
      <p className="mt-4">{r.description}</p>
      <div className="my-3">
        <strong>AI assessment</strong> · {r.aiReason}
      </div>
      <Link
        className="font-semibold text-[var(--accent)]"
        href={"/requirements/" + r.id}
      >
        View requirement →
      </Link>
    </details>
  );
}
