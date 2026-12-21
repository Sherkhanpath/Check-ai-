"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpDown } from "lucide-react";
import type { Requirement } from "@/types";
import { Button } from "../ui/button";
import { StatusBadge, PriorityBadge, EmptyState } from "../ui";
import { statuses } from "@/lib/utils";
const columns = ["id", "title", "module", "priority", "status"] as const;
type Column = (typeof columns)[number];
export function useFilters(items: Requirement[], report = false) {
  const [q, search] = useState(""),
    [module, m] = useState(""),
    [status, s] = useState(""),
    [priority, p] = useState("");
  const rows = items.filter(
    (r) =>
      (!module || module === r.module) &&
      (!status || status === r.status) &&
      (!priority || priority === r.priority) &&
      [r.key, r.title, r.description]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  function select(
    label: string,
    options: readonly string[],
    value: string,
    set: (v: string) => void,
  ) {
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">All {label}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  }
  const controls = (
    <div className="flex flex-wrap gap-3">
      <input
        className="flex-1 basis-52"
        type="search"
        aria-label="Search requirements"
        placeholder="Search requirements…"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {select("modules", [...new Set(items.map((r) => r.module))], module, m)}
      {!report && select("statuses", statuses, status, s)}
      {select("priorities", ["High", "Medium", "Low"], priority, p)}
    </div>
  );
  return { controls, rows, status, setStatus: s };
}
export function RequirementTable({ items }: { items: Requirement[] }) {
  const { controls, rows } = useFilters(items),
    [field, sort] = useState<Column>("id"),
    [asc, direction] = useState(true),
    [page, go] = useState(0),
    router = useRouter();
  rows.sort(
    (a, b) =>
      (asc ? 1 : -1) *
      (field === "priority"
        ? ["High", "Medium", "Low"].indexOf(a.priority) -
          ["High", "Medium", "Low"].indexOf(b.priority)
        : (field === "id" ? a.key : a[field]).localeCompare(
            field === "id" ? b.key : b[field],
          )),
  );
  return (
    <div className="card p-0 overflow-hidden">
      <div className="p-5" onChange={() => go(0)}>
        {controls}
      </div>
      {!rows.length ? (
        <EmptyState />
      ) : (
        <>
          <div className="overflow-auto">
            <table>
              <thead>
                <tr>
                  {columns.map((k) => (
                    <th
                      key={k}
                      aria-sort={
                        field === k
                          ? asc
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        className="capitalize"
                        onClick={() => {
                          direction(field !== k || !asc);
                          sort(k);
                          go(0);
                        }}
                      >
                        {k === "id" ? "ID" : k}{" "}
                        <ArrowUpDown size={14} className="inline" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(page * 10, page * 10 + 10).map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-indigo-500/5 cursor-pointer"
                    onClick={() => router.push("/requirements/" + r.id)}
                  >
                    <td>
                      <Link
                        onClick={(e) => e.stopPropagation()}
                        className="text-[var(--accent)] font-semibold"
                        href={"/requirements/" + r.id}
                      >
                        {r.key}
                      </Link>
                    </td>
                    <td>{r.title}</td>
                    <td>{r.module}</td>
                    <td>
                      <PriorityBadge value={r.priority} />
                    </td>
                    <td>
                      <StatusBadge value={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t flex items-center gap-2 flex-wrap">
            <p className="mr-auto">
              {page * 10 + 1}–{Math.min(page * 10 + 10, rows.length)} of{" "}
              {rows.length}
            </p>
            <Button
              variant="outline"
              disabled={!page}
              onClick={() => go(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={(page + 1) * 10 >= rows.length}
              onClick={() => go(page + 1)}
            >
              Next
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
export function CodeSnippet({ code }: { code: string }) {
  return (
    <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 overflow-auto text-sm">
      <code>
        {code
          .split(/(\b(?:def|return|if|or|raise|True)\b|"[^"]*"|\w+(?=\())/g)
          .map((v, i) => (
            <span
              key={i}
              className={
                i % 2 === 0
                  ? ""
                  : v.startsWith('"')
                    ? "text-emerald-300"
                    : code.includes(v + "(")
                      ? "text-sky-300"
                      : "text-violet-300"
              }
            >
              {v}
            </span>
          ))}
      </code>
    </pre>
  );
}
