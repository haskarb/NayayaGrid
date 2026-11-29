"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Landmark, Search, Scale, Users, AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import type { HighCourtItem } from "@/lib/queries";
import { formatDateShort } from "@/lib/format";
import { useNumberFormat } from "./NumberFormatContext";

interface HighCourtsClientProps {
  summary: {
    totalPending: number;
    totalCivil: number;
    totalCriminal: number;
    over5YrPct: number;
    sanctionedJudges: number;
    workingJudges: number;
    vacancyPct: number;
    avgCasesPerJudge: number;
  };
  highCourts: HighCourtItem[];
  supremeCourtReference: {
    totalPending: number;
    asOf: string;
    note: string;
  };
}

export function HighCourtsClient({
  summary,
  highCourts,
  supremeCourtReference,
}: HighCourtsClientProps) {
  const { fmtCompact, fmtExact } = useNumberFormat();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<
    "totalPending" | "casesPerJudge" | "vacancyPct" | "over5YrPct"
  >("totalPending");

  const top12 = useMemo(
    () =>
      highCourts.slice(0, 12).map((hc) => ({
        shortName: hc.name
          .replace("High Court of Judicature at ", "")
          .replace("High Court for the State of ", "")
          .replace("High Court of ", "")
          .replace("High Court at ", ""),
        totalPending: hc.totalPending,
        civilPending: hc.civilPending,
        criminalPending: hc.criminalPending,
      })),
    [highCourts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...highCourts]
      .filter(
        (hc) =>
          !q ||
          hc.name.toLowerCase().includes(q) ||
          hc.principalSeat.toLowerCase().includes(q) ||
          hc.jurisdiction.toLowerCase().includes(q)
      )
      .sort((a, b) => b[sortBy] - a[sortBy]);
  }, [highCourts, search, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E4DFD3] pb-5 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
            <Landmark className="h-3 w-3" />
            Higher Judiciary · All 25 High Courts + SCI Benchmark
          </span>
          <h1 className="font-serif-display mt-2 text-2xl font-bold text-[#14213D] sm:text-3xl">
            High Courts of India — Backlog &amp; Judge Capacity
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare case volume, civil/criminal mix, multi-year arrears, and
            sanctioned vs. working judge strength across India&apos;s 25 High
            Courts.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search High Court or state..."
            className="w-full rounded-xl border border-[#E4DFD3] bg-white py-2 pl-9 pr-3 text-sm text-[#14213D] focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Summary KPIs + Supreme Court card */}
      <div className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>25 High Courts Total</span>
            <Landmark className="h-4 w-4 text-amber-700" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#14213D]">
            {fmtCompact(summary.totalPending)}
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-500">
            {fmtExact(summary.totalPending)} pending cases
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>HC Judge Vacancy</span>
            <Users className="h-4 w-4 text-amber-700" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-amber-900">
            {summary.vacancyPct.toFixed(1)}%
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-500">
            {summary.workingJudges} working / {summary.sanctionedJudges}{" "}
            sanctioned
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>HC Aged &gt; 5 Years</span>
            <AlertTriangle className="h-4 w-4 text-[#9B2226]" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#9B2226]">
            {summary.over5YrPct.toFixed(1)}%
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-500">
            Avg {fmtExact(summary.avgCasesPerJudge)} cases / judge
          </div>
        </div>

        <div className="rounded-2xl border border-[#14213D] bg-[#14213D] p-4 text-white shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
            <span>Supreme Court of India</span>
            <Scale className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold">
            {fmtCompact(supremeCourtReference.totalPending)}
          </div>
          <div className="mt-1 text-[11px] text-slate-300">
            As of {formatDateShort(supremeCourtReference.asOf)} · NJDG Public
          </div>
        </div>
      </div>

      {/* Top 12 High Courts Chart */}
      <section className="mb-6 rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
              Top 12 High Courts by Pending Docket
            </h2>
            <p className="text-xs text-slate-500">
              Stacked civil (navy) and criminal (crimson) pending volume
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#14213D]" /> Civil
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#B91C1C]" /> Criminal
            </span>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={top12}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E4DFD3"
                horizontal={false}
              />
              <XAxis
                type="number"
                tickFormatter={(v: number) => fmtCompact(v)}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                width={140}
                tick={{ fontSize: 11, fill: "#14213D", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(val: number, name: string) => [
                  fmtExact(val),
                  name === "civilPending" ? "Civil" : "Criminal",
                ]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #E4DFD3",
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="civilPending"
                stackId="a"
                fill="#14213D"
                barSize={16}
              />
              <Bar
                dataKey="criminalPending"
                stackId="a"
                fill="#B91C1C"
                radius={[0, 4, 4, 0]}
                barSize={16}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Full 25 High Courts Table */}
      <section className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
            All 25 High Courts Directory
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500">Sort by:</span>
            {(
              [
                ["totalPending", "Total Pending"],
                ["casesPerJudge", "Cases / Judge"],
                ["vacancyPct", "Vacancy %"],
                ["over5YrPct", "> 5 Yrs %"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSortBy(k)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                  sortBy === k
                    ? "bg-[#14213D] text-white"
                    : "border border-[#E4DFD3] bg-[#F7F5F0] text-slate-600 hover:bg-amber-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DFD3] bg-[#FAF9F5] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2.5">High Court</th>
                <th className="px-3 py-2.5">Seat &amp; Jurisdiction</th>
                <th className="px-3 py-2.5 text-right">Total Pending</th>
                <th className="px-3 py-2.5 text-right">Civil / Criminal</th>
                <th className="px-3 py-2.5 text-right">&gt; 5 Yrs</th>
                <th className="px-3 py-2.5 text-right">Judges</th>
                <th className="px-3 py-2.5 text-right">Vacancy</th>
                <th className="px-3 py-2.5 text-right">Cases / Judge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD3]/70">
              {filtered.map((hc) => (
                <tr key={hc.code} className="hover:bg-[#FAF9F5]">
                  <td className="px-3 py-3 font-semibold text-[#14213D]">
                    {hc.name}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-700">
                      {hc.principalSeat}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {hc.coveredStates.map((st) => (
                        <Link
                          key={st.code}
                          href={`/states/${st.code}`}
                          className="rounded bg-[#F7F5F0] px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-amber-100 hover:text-[#14213D]"
                        >
                          {st.name}
                        </Link>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-bold text-[#14213D]">
                    {fmtCompact(hc.totalPending)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num text-slate-600">
                    {hc.civilPct.toFixed(0)}% / {(100 - hc.civilPct).toFixed(0)}%
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        hc.over5YrPct >= 38
                          ? "bg-red-50 text-red-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {hc.over5YrPct.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num text-slate-600">
                    {hc.workingJudges} / {hc.sanctionedJudges}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-semibold text-amber-900">
                    {hc.vacancyPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-bold text-[#14213D]">
                    {fmtExact(hc.casesPerJudge)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
