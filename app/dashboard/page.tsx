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
const load = () =>
  Promise.all([reportService.get("latest"), reportService.list()]);
export default function Dashboard() {
  const data = useData(load);
  if (!data) return <Loading />;
  const [{ items, modules, run }, runs] = data,
    counts = statuses.map((s) => items.filter((r) => r.status === s).length);
  return (
    <>
      <section className="hero relative overflow-hidden rounded-2xl text-white py-7 px-6 sm:px-8">
        <svg
          className="absolute right-0 top-0 h-full -z-10 opacity-20 sm:opacity-100"
          viewBox="0 0 650 190"
          fill="none"
        >
          {Array.from({ length: 29 }, (_, i) => (
            <path
              key={i}
              d={
                "M0 205 Q220 " +
                (180 - i * 7) +
                " 390 " +
                (126 + i * 4) +
                " T710 " +
                (-40 + i * 7)
              }
              stroke="white"
              opacity=".16"
            />
          ))}
          <g transform="translate(405 25) rotate(10 60 70)">
            <rect
              width="105"
              height="130"
              rx="15"
              fill="#b7aaff"
              transform="rotate(-22 52 65)"
            />
            <rect
              width="105"
              height="130"
              rx="15"
              fill="#ded7ff"
              transform="rotate(-11 52 65)"
            />
            <rect width="105" height="130" rx="15" fill="white" />
            <path
              d="M21 28h37M21 51h62M21 69h62M21 87h33"
              stroke="#aa99ff"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle
              cx="97"
              cy="105"
              r="30"
              fill="#4936d2"
              stroke="#c9beff"
              strokeWidth="4"
            />
            <path
              d="M84 105l9 9 17-20"
              stroke="white"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          {[
            [340, 65, 1],
            [560, 40, 0.8],
            [321, 125, 0.5],
            [587, 112, 0.45],
          ].map(([x, y, s]) => (
            <path
              key={x}
              transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
              fill="white"
              d="M0 -16 Q1 0 16 0 Q0 1 0 16 Q-1 0 -16 0 Q0 -1 0 -16"
            />
          ))}
        </svg>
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
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {["Total Requirements", ...statuses].map((label, i) => (
          <StatCard
            key={label}
            label={label}
            value={[items.length, ...counts][i]}
            color={["#6954ed", ...colors][i]}
            Icon={[ListChecks, CircleCheck, Clock3, CircleX][i]}
          />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-[.9fr_1.1fr]">
        <CoverageGauge value={run.coverage} />
        <Breakdown counts={counts} total={items.length} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <Modules data={modules} />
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
                {runs.map((r) => (
                  <tr key={r.id} className="[&>td]:px-3">
                    <td>{date(r.date)}</td>
                    <td className="max-w-44 truncate" title={r.brd}>
                      <FileText
                        size={15}
                        className="inline text-indigo-500 mr-1"
                      />
                      {r.brd}
                    </td>
                    <td>{r.coverage}%</td>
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
