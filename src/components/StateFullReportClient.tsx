"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Landmark, Users, Scale, Clock } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
import type { StateDetailResponse } from "@/lib/queries";
import { formatDateShort } from "@/lib/format";
import { EstimatedBadge, EstimatedNote } from "./EstimatedNote";
import { sourceLabel } from "@/lib/stages";
import { useNumberFormat } from "./NumberFormatContext";

export function StateFullReportClient({
  detail,
}: {
  detail: StateDetailResponse;
}) {
  const { fmtCompact, fmtExact } = useNumberFormat();
  const {
    state: st,
    history,
    ageBuckets,
    highCourt,
    nationalAverages,
    stageBreakdown,
    delayReasons,
    taggedCoveragePct,
    stageEstimated,
    delayEstimated,
  } = detail;

  const civilPct =
    st.totalPending > 0 ? (st.civilPending / st.totalPending) * 100 : 0;
  const criminalPct = 100 - civilPct;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-amber-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to India Map</span>
        </Link>
        <span className="font-mono-num text-xs text-slate-500">
          Latest Snapshot: {formatDateShort(st.asOfDate)} ({sourceLabel(st.source)})
        </span>
      </div>

      {/* State Header */}
      <section className="mb-6 rounded-2xl border border-[#E4DFD3] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#14213D] px-2.5 py-0.5 font-mono-num text-xs font-semibold text-amber-300">
                National Rank #{st.rankByTotal} of 36
              </span>
              <span className="rounded-full border border-[#E4DFD3] bg-[#F7F5F0] px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {st.type === "UT" ? "Union Territory" : "State"} · {st.region} India
              </span>
              <span className="rounded-full border border-[#E4DFD3] bg-[#F7F5F0] px-2.5 py-0.5 font-mono-num text-xs text-slate-600">
                Est. Population: {fmtCompact(st.population2024)}
              </span>
            </div>
            <h1 className="font-serif-display mt-2 text-3xl font-bold text-[#14213D]">
              {st.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              District &amp; Subordinate Court docket analysis and comparative
              judicial capacity metrics.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-3 text-right">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-900">
              Total Pending Cases
            </div>
            <div className="font-mono-num mt-0.5 text-3xl font-bold text-[#14213D]">
              {fmtCompact(st.totalPending)}
            </div>
            <div className="font-mono-num text-xs text-slate-600">
              {fmtExact(st.totalPending)} exact ·{" "}
              <span
                className={
                  st.yoyChangePct > 0
                    ? "font-semibold text-red-700"
                    : "font-semibold text-emerald-700"
                }
              >
                {st.yoyChangePct > 0 ? "+" : ""}
                {st.yoyChangePct.toFixed(1)}% YoY
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Strip vs National Average */}
      <section className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <CompareCard
          icon={Scale}
          title="Cases per 1M Residents"
          value={fmtExact(st.casesPerMillion)}
          benchmark={`National avg: ${fmtExact(nationalAverages.casesPerMillion)}`}
        />
        <CompareCard
          icon={Users}
          title="Cases per Working Judge"
          value={fmtExact(st.casesPerJudge)}
          benchmark={`National avg: ${fmtExact(nationalAverages.casesPerJudge)}`}
        />
        <CompareCard
          icon={Clock}
          title="Aged > 5 Years Share"
          value={`${st.over5YrPct.toFixed(1)}%`}
          benchmark={`National avg: ${nationalAverages.over5YrPct.toFixed(1)}%`}
        />
        <CompareCard
          icon={Landmark}
          title="Judge Vacancy Rate"
          value={`${st.vacancyPct.toFixed(1)}%`}
          benchmark={`${st.workingJudges} working / ${st.sanctionedJudges} sanctioned (Nat avg: ${nationalAverages.vacancyPct.toFixed(1)}%)`}
        />
      </section>

      {/* Charts Row */}
      <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
                Case Age Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Years elapsed since filing in District &amp; Subordinate Courts
              </p>
            </div>
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-mono-num text-xs font-semibold text-red-800">
              {st.over10YrPct.toFixed(1)}% &gt; 10 yrs
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ageBuckets}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 10, bottom: 4 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="bucket"
                  width={76}
                  tick={{ fontSize: 12, fill: "#334155" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number) => [fmtExact(val), "Pending Cases"]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E4DFD3",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={24}>
                  {ageBuckets.map((entry) => (
                    <Cell
                      key={entry.bucket}
                      fill={entry.isAged ? "#B91C1C" : "#D97706"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
                Historical Backlog Trajectory
              </h2>
              <p className="text-xs text-slate-500">
                Total, Civil, and Criminal pending cases over snapshot dates
              </p>
            </div>
            <span className="font-mono-num text-xs text-slate-500">
              Clearance: {st.clearanceRatePct.toFixed(1)}%
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history}
                margin={{ top: 10, right: 16, left: 8, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="reportArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14213D" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#14213D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => fmtCompact(v)}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  width={68}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number, name: string) => [
                    fmtExact(val),
                    name === "totalPending"
                      ? "Total Pending"
                      : name === "criminalPending"
                        ? "Criminal"
                        : "Civil",
                  ]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E4DFD3",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="totalPending"
                  stroke="#14213D"
                  strokeWidth={2.5}
                  fill="url(#reportArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Civil/Criminal + Governing High Court */}
      <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
            Civil vs. Criminal Docket Composition
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Monthly institution: {fmtExact(st.institutedLastMonth)} · Monthly
            disposal: {fmtExact(st.disposedLastMonth)}
          </p>
          <div className="mt-4 flex h-5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="bg-[#1D4ED8]"
              style={{ width: `${civilPct}%` }}
            />
            <div
              className="bg-[#9B2226]"
              style={{ width: `${criminalPct}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
              <div className="text-xs font-semibold text-blue-900">
                Civil Cases ({civilPct.toFixed(1)}%)
              </div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[#14213D]">
                {fmtExact(st.civilPending)}
              </div>
            </div>
            <div className="rounded-xl border border-red-100 bg-red-50/50 p-3">
              <div className="text-xs font-semibold text-red-900">
                Criminal Cases ({criminalPct.toFixed(1)}%)
              </div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[#14213D]">
                {fmtExact(st.criminalPending)}
              </div>
            </div>
          </div>
        </div>

        {highCourt && (
          <div className="rounded-2xl border border-[#E4DFD3] bg-[#14213D] p-5 text-white shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Governing High Court
                </div>
                <h2 className="font-serif-display mt-1 text-xl font-bold">
                  {highCourt.name}
                </h2>
                <p className="text-xs text-slate-300">
                  Principal Seat: {highCourt.principalSeat} · Jurisdiction:{" "}
                  {highCourt.jurisdiction}
                </p>
              </div>
              <Link
                href="/high-courts"
                className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-white/20"
              >
                Compare HCs →
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 font-mono-num">
              <div>
                <div className="text-[11px] text-slate-300">Total Pending</div>
                <div className="text-lg font-bold">
                  {fmtCompact(highCourt.totalPending)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-300">Working Judges</div>
                <div className="text-lg font-bold">
                  {highCourt.workingJudges} / {highCourt.sanctionedJudges}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-300">Vacancy Rate</div>
                <div className="text-lg font-bold text-amber-300">
                  {highCourt.vacancyPct}%
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Trial Stage Bottlenecks & Delay Reasons */}
      <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
                Trial Stage Bottlenecks {stageEstimated && <EstimatedBadge />}
              </h2>
              <p className="text-xs text-slate-500">
                Where cases are currently stalled (Civil vs. Criminal)
              </p>
              {stageEstimated && <EstimatedNote className="mt-1" />}
            </div>
            <Link
              href={`/stages?state=${st.code}`}
              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              Stage Explorer →
            </Link>
          </div>
          {stageBreakdown.length === 0 && (
            <p className="mb-2 text-xs text-slate-500">
              No stage data recorded for this State/UT.
            </p>
          )}
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stageBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="shortLabel"
                  width={100}
                  tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number, name: string) => [
                    fmtExact(val),
                    name === "civil" ? "Civil" : "Criminal",
                  ]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E4DFD3",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="civil" stackId="a" fill="#1D4ED8" barSize={20} />
                <Bar
                  dataKey="criminal"
                  stackId="a"
                  fill="#B91C1C"
                  radius={[0, 6, 6, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
                Reasons for Delay {delayEstimated && <EstimatedBadge />}
              </h2>
              <p className="text-xs text-slate-500">
                Share across {taggedCoveragePct.toFixed(1)}% of docket with delay
                tags
              </p>
              {delayEstimated && <EstimatedNote className="mt-1" />}
            </div>
          </div>
          <div className="space-y-2.5">
            {delayReasons.length === 0 && (
              <p className="text-xs text-slate-500">
                No delay reasons recorded for this State/UT.
              </p>
            )}
            {delayReasons.map((dr) => (
              <div key={dr.reason}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#14213D]">{dr.label}</span>
                  <span className="font-mono-num text-slate-600">
                    {fmtCompact(dr.count)} ({dr.pctOfTagged.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, dr.pctOfTagged * 2.2)}%`,
                      backgroundColor: dr.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Historical Snapshots Table */}
      <section className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <h2 className="font-serif-display mb-3 text-lg font-bold text-[#14213D]">
          Recorded Pendency Snapshots
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DFD3] bg-[#FAF9F5] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2">As Of Date</th>
                <th className="px-3 py-2 text-right">Total Pending</th>
                <th className="px-3 py-2 text-right">Civil</th>
                <th className="px-3 py-2 text-right">Criminal</th>
                <th className="px-3 py-2 text-right">5–10 Yrs</th>
                <th className="px-3 py-2 text-right">10+ Yrs</th>
                <th className="px-3 py-2 text-right">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD3]/70 font-mono-num">
              {[...history].reverse().map((row) => (
                <tr key={row.asOfDate} className="hover:bg-[#FAF9F5]">
                  <td className="px-3 py-2 font-sans font-semibold text-[#14213D]">
                    {formatDateShort(row.asOfDate)}
                  </td>
                  <td className="px-3 py-2 text-right font-bold">
                    {fmtExact(row.totalPending)}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {fmtExact(row.civilPending)}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {fmtExact(row.criminalPending)}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {fmtExact(row.age5To10Yrs)}
                  </td>
                  <td className="px-3 py-2 text-right text-red-700">
                    {fmtExact(row.ageOver10Yrs)}
                  </td>
                  <td className="px-3 py-2 text-right font-sans text-slate-500">
                    {sourceLabel(row.source)}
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

function CompareCard({
  icon: Icon,
  title,
  value,
  benchmark,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  benchmark: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>{title}</span>
        <Icon className="h-4 w-4 text-amber-700" />
      </div>
      <div className="font-mono-num mt-2 text-2xl font-bold text-[#14213D]">
        {value}
      </div>
      <div className="mt-1 text-[11px] text-slate-500">{benchmark}</div>
    </div>
  );
}
