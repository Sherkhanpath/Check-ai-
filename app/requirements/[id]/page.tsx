"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCallback } from "react";
import { useData } from "@/hooks/useData";
import { requirementService } from "@/services";
import { CodeSnippet } from "@/components/requirements";
import {
  Loading,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import { Button } from "@/components/ui/button";
export default function Detail() {
  const { id } = useParams<{ id: string }>(),
    load = useCallback(() => requirementService.get(id), [id]),
    { data: r, loading } = useData(load),
    listState = useData(requirementService.list);
  if (loading || listState.loading) return <Loading />;
  if (!r)
    return (
      <Link href="/requirements">
        Requirement unavailable. Return to requirements →
      </Link>
    );
  const list = listState.data || [];
  const index = list.findIndex((v) => v.id === r.id);
  return (
    <>
      <Link className="text-[var(--accent)]" href="/requirements">
        ← Requirements
      </Link>
      <PageHeader title={r.title} sub={r.key + " · " + r.module}>
        <div className="flex gap-2">
          <PriorityBadge value={r.priority} />
          <StatusBadge value={r.status} />
        </div>
      </PageHeader>
      <div className="grid sm:grid-cols-2 gap-5">
        {[
          ["BRD says", r.description],
          ["Code shows", r.aiReason],
        ].map(([title, text]) => (
          <section key={title} className="card">
            <h2 className="mb-3">{title}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
      <section className="card space-y-3">
        <h2>Acceptance criteria</h2>
        {r.acceptanceCriteria.length ? (
          <ul className="list-disc pl-5">
            {r.acceptanceCriteria.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p>No acceptance criteria were extracted.</p>
        )}
        <p className="muted">
          Source: {r.sourceReference.section || "section unavailable"}
          {r.sourceReference.page ? ` · page ${r.sourceReference.page}` : ""}
        </p>
      </section>
      <section className="card space-y-4">
        <h2>Evidence</h2>
        {r.evidence.length ? (
          r.evidence.map((e) => (
            <div key={e.filePath + e.lineStart}>
              <p className="mb-2">
                {e.filePath} · Lines {e.lineStart}–{e.lineEnd} ·{" "}
                {e.verificationStatus}
              </p>
              <CodeSnippet code={e.snippet} />
            </div>
          ))
        ) : (
          <p>No verified source evidence is available. {r.aiReason}</p>
        )}
      </section>
      <section className="card space-y-3">
        <h2>Runtime verification</h2>
        <p>
          Static source inspection is not runtime verification. Localhost checks
          are not performed by this analysis.
        </p>
        {r.limitations.map((item) => (
          <p key={item}>{item}</p>
        ))}
      </section>
      <div className="flex justify-between">
        {[-1, 1].map((d) => {
          const other = list[index + d],
            label = d < 0 ? "Previous" : "Next";
          return other ? (
            <Button key={d} variant="outline" asChild>
              <Link href={"/requirements/" + other.id}>
                {label} · {other.key}
              </Link>
            </Button>
          ) : (
            <Button key={d} disabled variant="outline">
              {label}
            </Button>
          );
        })}
      </div>
    </>
  );
}
