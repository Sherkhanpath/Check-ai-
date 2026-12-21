"use client";
import Link from "next/link";
import {
  ListChecks,
  CircleCheck,
  Clock3,
  CircleX,
  Plus,
  FileText,
} from "lucide-react";
import {
  CoverageGauge,
  StatCard,
  Breakdown,
  Modules,
} from "@/components/charts";
import { reportService } from "@/services";
import { useData } from "@/hooks/useData";
import { Loading, StatusBadge } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { statuses, colors, date } from "@/lib/utils";

const load = () => reportService.dashboard();

export default function Dashboard() {
  const { data, loading, error } = useData(load);
  if (loading) return <Loading />;
  if (error || !data)
    return (
      <section className="card">
        <h1>Dashboard unavailable</h1>
        <p>{error || "Unable to load workspace data."}</p>
      </section>
    );
  const counts = statuses.map((label) => {
    const key =
      label === "Needs review"
        ? "NEEDS_REVIEW"
        : label.toUpperCase().replace(" ", "_");
    return data.status_counts[key] || 0;
  });
  const total = counts.reduce((sum, value) => sum + value, 0);
  return (
    <>
      <section className="hero relative overflow-hidden rounded-2xl text-white py-7 px-6 sm:px-8">
        <h1>Dashboard</h1>
        <p className="text-indigo-100 mt-1.5 mb-5">
          Track how closely your project matches the BRD.
        </p>
        <Button asChild variant="white">
          <Link href="/project-connect">
            <Plus size={18} />
            Run New Analysis
          </Link>
        </Button>
      </section>
      {!data.analysis_runs && !data.total_projects ? (
        <section className="card">
          <h2>No workspace data yet</h2>
          <p>Create a project, upload a BRD, and run an analysis to populate this dashboard.</p>
        </section>
      ) : null}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          ["Projects", data.total_projects],
          ["BRDs", data.total_documents],
          ["Requirements", data.total_requirements],
          ["Analyses", data.analysis_runs],
        ].map(([label, value], i) => (
          <StatCard
            key={String(label)}
            label={String(label)}
            value={Number(value)}
            color={["#6954ed", "#10b981", "#f6ad24", "#f45372"][i]}
            Icon={[ListChecks, CircleCheck, Clock3, CircleX][i]}
          />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-[.9fr_1.1fr]">
        <CoverageGauge value={data.latest_coverage ?? 0} />
        <Breakdown counts={counts} total={total} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <Modules data={data.modules} />
        <section className="card p-0 overflow-hidden">
          <h2 className="p-5">Recent Analysis Runs</h2>
          <div className="overflow-auto">
            <table>
              <thead>
                <tr>
                  {["Date", "BRD name", "Coverage", "Status"].map((t) => (
                    <th className="px-3" key={t}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.recent_runs.map((r) => (
                  <tr key={r.id} className="[&>td]:px-3">
                    <td>{date(r.created_at)}</td>
                    <td className="max-w-44 truncate" title={r.brd_name || ""}>
                      <FileText
                        size={15}
                        className="inline text-indigo-500 mr-1"
                      />
                      {r.brd_name || "Untitled BRD"}
                    </td>
                    <td>{r.coverage ?? 0}%</td>
                    <td>
                      <StatusBadge value={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
