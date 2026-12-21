"use client";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useState, useEffect } from "react";
import { animate, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { statuses, colors } from "@/lib/utils";
import type { Report } from "@/types";
function Count({ n }: { n: number }) {
  const [value, set] = useState(0),
    reduce = useReducedMotion();
  useEffect(() => {
    const a = animate(0, n, {
      duration: reduce ? 0 : 0.7,
      onUpdate: (v) => set(Math.round(v)),
    });
    return () => a.stop();
  }, [n, reduce]);
  return value;
}
export function StatCard({
  label,
  value,
  Icon,
  color,
}: {
  label: string;
  value: number;
  Icon: LucideIcon;
  color: string;
}) {
  return (
    <div className="card flex flex-col sm:flex-row sm:items-center gap-3 xl:gap-4">
      <span
        className="size-12 rounded-2xl grid place-items-center shrink-0"
        style={{ color, background: color + "18" }}
      >
        <Icon size={24} />
      </span>
      <div>
        <p className="font-medium text-[13px]">{label}</p>
        <strong className="text-3xl tracking-tight">
          <Count n={value} />
        </strong>
      </div>
    </div>
  );
}
export function CoverageGauge({ value }: { value: number }) {
  return (
    <section className="card">
      <h2>BRD Coverage</h2>
      <div className="mx-auto max-w-64 text-center mt-5">
        <svg viewBox="0 0 240 148" aria-label={value + "% coverage"}>
          <defs>
            <linearGradient id="g">
              <stop stopColor="#5146e5" />
              <stop offset="1" stopColor="#a375ff" />
            </linearGradient>
          </defs>
          {["var(--edge)", "url(#g)"].map((s, i) => (
            <path
              key={s}
              d="M20 119 A100 100 0 0 1 220 119"
              fill="none"
              stroke={s}
              strokeWidth="19"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray={(i ? value : 100) + " 100"}
            />
          ))}
          <text
            x="120"
            y="108"
            textAnchor="middle"
            fontSize="39"
            fontWeight="730"
            fill="currentColor"
          >
            {value}%
          </text>
          <text x="11" y="145" fill="var(--mute)" fontSize="12">
            0%
          </text>
          <text x="201" y="145" fill="var(--mute)" fontSize="12">
            100%
          </text>
        </svg>
        <p className="text-xs mt-2">Partial matches count for half credit</p>
      </div>
    </section>
  );
}
export function Breakdown({
  counts,
  total,
}: {
  counts: number[];
  total: number;
}) {
  let offset = 0;
  return (
    <section className="card">
      <h2>Requirement Status</h2>
      <div className="flex items-center justify-evenly gap-4 min-h-48 flex-wrap pt-4">
        <div className="relative w-[45%] min-w-28 max-w-44">
          <svg viewBox="0 0 120 120">
            {counts.map((n, i) => {
              const start = offset;
              offset += total ? (100 * n) / total : 0;
              return (
                <circle
                  key={i}
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  stroke={colors[i]}
                  strokeWidth="15"
                  transform="rotate(-90 60 60)"
                  pathLength="100"
                  strokeDasharray={
                    Math.max(0, (total ? (100 * n) / total : 0) - 0.8) + " 100"
                  }
                  strokeDashoffset={-start}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <strong className="text-3xl">{total}</strong>
            <p className="text-xs">Total</p>
          </div>
        </div>
        <div className="space-y-4">
          {statuses.map((s, i) => (
            <div key={s} className="flex gap-2 items-center text-[13px]">
              <span
                className="size-2.5 rounded-full"
                style={{ background: colors[i] }}
              />
              {s}
              <b className="ml-auto pl-3">{counts[i]}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Modules({ data }: { data: Report["modules"] }) {
  return (
    <section className="card">
      <h2>Coverage by Module</h2>
      <div className="mt-6 h-60">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={1}
          initialDimension={{ width: 300, height: 240 }}
        >
          <BarChart data={data} layout="vertical" margin={{ right: 16 }}>
            <CartesianGrid
              horizontal={false}
              strokeDasharray="4 4"
              stroke="var(--edge)"
            />
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={(n) => n + "%"}
              tick={{ fill: "var(--mute)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={119}
              tick={{ fill: "var(--mute)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "#7868ff12" }}
              contentStyle={{ background: "var(--surface)", borderRadius: 12 }}
            />
            <Bar
              dataKey="coverage"
              name="Coverage"
              unit="%"
              radius={5}
              fill="#7362ef"
              barSize={15}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
