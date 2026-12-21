import Link from "next/link";
import type { ChatCitation } from "@/types/chat";

export function Sources({ citations }: { citations: ChatCitation[] }) {
  if (!citations.length) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold muted">Sources</p>
      <div className="flex flex-wrap gap-2">
        {citations.map((item) =>
          item.href ? (
            <Link key={item.id} href={item.href} className="badge">
              {item.citation_label}
            </Link>
          ) : (
            <span key={item.id} className="badge">
              {item.citation_label}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
