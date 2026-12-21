"use client";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { useFilters } from "@/components/requirements";
import { RequirementCard } from "@/components/report";
import { EmptyState, Loading, PageHeader } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { statuses, date } from "@/lib/utils";
import { reportService } from "@/services";
import { useData } from "@/hooks/useData";
const load = () => reportService.get("latest");
export default function ReportPage() {
  const data = useData(load),
    { controls, rows, status, setStatus } = useFilters(data?.items ?? [], true);
  if (!data) return <Loading />;
  const { run, items, modules, gaps, summary } = data;
  return (
    <>
      <PageHeader
        title="Comparison Report"
        sub={[run.project.name, run.brd, date(run.date)].join(" · ")}
      >
        <Button
          onClick={() =>
            toast.info("Export preview only. No file was generated.")
          }
        >
          <Download size={16} />
          Export Report
        </Button>
      </PageHeader>
      <section className="card space-y-4">
        <div className="flex items-center gap-5 flex-wrap">
          <strong className="text-3xl text-[var(--accent)]">
            {run.coverage}% coverage
          </strong>
          <h2>BRD Analysis Summary</h2>
        </div>
        <p>{summary}</p>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <h3>Key gaps</h3>
            <ul className="list-disc pl-5 mt-2 space-y-2 marker:text-rose-500">
              {gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <div className="overflow-auto">
            <table className="[&_td]:py-1 [&_th]:py-2">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Coverage</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((m) => (
                  <tr key={m.name}>
                    <td>{m.name}</td>
                    <td>{m.coverage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        {["", ...statuses].map((s) => (
          <Button
            key={s}
            variant={s === status ? "default" : "outline"}
            aria-pressed={s === status}
            onClick={() => setStatus(s)}
          >
            {s || "All"} ({items.filter((r) => !s || r.status === s).length})
          </Button>
        ))}
      </div>
      {controls}
      <div className="space-y-3">
        {rows.length ? (
          rows.map((r) => <RequirementCard key={r.id} item={r} />)
        ) : (
          <EmptyState />
        )}
      </div>
    </>
  );
}
