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
    r = useData(load),
    list = useData(requirementService.list);
  if (r === undefined || !list) return <Loading />;
  if (!r)
    return (
      <Link href="/requirements">
        Requirement unavailable. Return to requirements →
      </Link>
    );
  const index = list.findIndex((v) => v.id === id),
    check = r.localhostCheck;
  return (
    <>
      <Link className="text-[var(--accent)]" href="/requirements">
        ← Requirements
      </Link>
      <PageHeader title={r.title} sub={id + " · " + r.module}>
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
      <section className="card space-y-4">
        <h2>Evidence</h2>
        {r.evidence.length ? (
          r.evidence.map((e) => (
            <div key={e.filePath}>
              <p className="mb-2">
                {e.filePath} · Lines {e.lineStart}–{e.lineEnd}
              </p>
              <CodeSnippet code={e.snippet} />
            </div>
          ))
        ) : (
          <p>No matching route or source file was found. {r.aiReason}</p>
        )}
      </section>
      <section className="card grid sm:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2>Localhost Check</h2>
          <p>{check.url}</p>
          <strong>Page found · {check.found ? "Yes" : "No"}</strong>
          <p>{check.note}</p>
        </div>
        <div className="border rounded-xl overflow-hidden">
          <div className="bg-indigo-500/10 px-4 py-2 muted">
            ● ● ●　 Screenshot preview
          </div>
          <div className="flex h-28 gap-3 p-3">
            {check.found ? (
              <>
                <div className="bg-indigo-500/15 w-1/4 rounded" />
                <div className="grow space-y-2">
                  <div className="h-4 bg-indigo-500/20 w-1/2 rounded" />
                  <div className="h-14 rounded bg-indigo-500/10" />
                </div>
              </>
            ) : (
              <p className="m-auto">404 · Page unavailable</p>
            )}
          </div>
        </div>
      </section>
      <div className="flex justify-between">
        {[-1, 1].map((d) => {
          const other = list[index + d],
            label = d < 0 ? "Previous" : "Next";
          return other ? (
            <Button key={d} variant="outline" asChild>
              <Link href={"/requirements/" + other.id}>
                {label} · {other.id}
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
