"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Landmark,
  Users,
  TrendingUp,
  TrendingDown,
  X,
} from "lucide-react";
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
import type {
  OverviewResponse,
  StateDetailResponse,
  StateOverviewItem,
} from "@/lib/queries";
import { EstimatedBadge } from "./EstimatedNote";
import { useNumberFormat } from "./NumberFormatContext";

interface StateDetailPanelProps {
  overview: OverviewResponse;
  selectedCode: string | null;
  onSelectState: (code: string | null) => void;
}

export function StateDetailPanel({
  overview,
  selectedCode,
  onSelectState,
}: StateDetailPanelProps) {
  const { fmtCompact, fmtExact } = useNumberFormat();
  const [detail, setDetail] = useState<StateDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedQuickItem: StateOverviewItem | null = selectedCode
    ? overview.states.find((s) => s.code === selectedCode) ?? null
    : null;

  useEffect(() => {
    if (!selectedCode) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    fetch(`/api/states/${selectedCode}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StateDetailResponse | null) => {
        if (active) setDetail(data);
      })
      .catch(() => {
        if (active) setDetail(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCode]);

  // National Overview (default when no state is locked)
  if (!selectedCode || !selectedQuickItem) {
    const s = overview.summary;
    const civilPct =
      s.totalDistrictPending > 0
        ? (s.totalCivilPending / s.totalDistrictPending) * 100
        : 0;
    const criminalPct = 100 - civilPct;

    const nationalAges = [
      {
        bucket: "< 1 Yr",
        count: overview.states.reduce((acc, x) => acc + x.ageUnder1Yr, 0),
        isAged: false,
      },
      {
        bucket: "1–3 Yrs",
        count: overview.states.reduce((acc, x) => acc + x.age1To3Yrs, 0),
        isAged: false,
      },
      {
        bucket: "3–5 Yrs",
        count: overview.states.reduce((acc, x) => acc + x.age3To5Yrs, 0),
        isAged: false,
      },
      {
        bucket: "5–10 Yrs",
        count: overview.states.reduce((acc, x) => acc + x.age5To10Yrs, 0),
        isAged: true,
      },
      {
        bucket: "10+ Yrs",
        count: overview.states.reduce((acc, x) => acc + x.ageOver10Yrs, 0),
        isAged: true,
      },
    ];

    const top5 = overview.states.slice(0, 5);

    return (
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <div className="border-b border-[#E4DFD3] pb-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            All-India Judicial Snapshot
          </div>
          <h3 className="font-serif-display mt-0.5 text-xl font-bold text-[#14213D]">
            National District Judiciary Profile
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Click any State or Union Territory on the map (or in the rankings
            below) to inspect its docket composition, judge strength, and
            governing High Court.
          </p>
        </div>

        {/* Civil vs Criminal Split */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#14213D]">
              Civil vs. Criminal Split
            </span>
            <span className="font-mono-num text-slate-600">
              {civilPct.toFixed(1)}% Civil · {criminalPct.toFixed(1)}% Criminal
            </span>
          </div>
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="bg-[#1D4ED8] transition-all"
              style={{ width: `${civilPct}%` }}
              title={`Civil: ${fmtExact(s.totalCivilPending)}`}
            />
            <div
              className="bg-[#9B2226] transition-all"
              style={{ width: `${criminalPct}%` }}
              title={`Criminal: ${fmtExact(s.totalCriminalPending)}`}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-slate-500">
            <span>Civil: {fmtCompact(s.totalCivilPending)}</span>
            <span>Criminal: {fmtCompact(s.totalCriminalPending)}</span>
          </div>
        </div>

        {/* Age-wise National Chart */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14213D]">
              National Pendency by Case Age
            </span>
            <span className="rounded-full bg-red-50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-red-800">
              {s.over5YrPct.toFixed(1)}% &gt; 5 yrs
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={nationalAges}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="bucket"
                  width={56}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number) => [fmtExact(val), "Cases"]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E4DFD3",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={16}>
                  {nationalAges.map((entry) => (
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

        {/* National Trend Chart */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14213D]">
              District Courts Backlog Trajectory (2022–2025)
            </span>
            <span className="font-mono-num text-[11px] text-slate-500">
              All 36 States/UTs
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={overview.nationalTrend}
                margin={{ top: 6, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="natTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14213D" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#14213D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  hide
                  domain={["dataMin - 2000000", "dataMax + 1000000"]}
                />
                <Tooltip
                  formatter={(val: number) => [fmtCompact(val), "Total Pending"]}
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
                  strokeWidth={2}
                  fill="url(#natTrendFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 5 Quick Drill-down */}
        <div className="border-t border-[#E4DFD3] pt-3">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Highest Backlog States (Quick Inspect)
          </div>
          <div className="space-y-1.5">
            {top5.map((st) => (
              <button
                key={st.code}
                type="button"
                onClick={() => onSelectState(st.code)}
                className="flex w-full items-center justify-between rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] px-3 py-2 text-left text-xs transition-colors hover:border-amber-400 hover:bg-amber-50/70"
              >
                <span className="font-semibold text-[#14213D]">
                  #{st.rankByTotal} {st.name}
                </span>
                <span className="font-mono-num font-bold text-[#9B2226]">
                  {fmtCompact(st.totalPending)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Selected State Panel
  const st = detail?.state ?? selectedQuickItem;
  const civilPct =
    st.totalPending > 0 ? (st.civilPending / st.totalPending) * 100 : 0;
  const criminalPct = 100 - civilPct;
  const judgeFilledPct =
    st.sanctionedJudges > 0
      ? (st.workingJudges / st.sanctionedJudges) * 100
      : 0;

  const fallbackAgeBuckets = [
    { bucket: "< 1 Yr", count: st.ageUnder1Yr, isAged: false },
    { bucket: "1–3 Yrs", count: st.age1To3Yrs, isAged: false },
    { bucket: "3–5 Yrs", count: st.age3To5Yrs, isAged: false },
    { bucket: "5–10 Yrs", count: st.age5To10Yrs, isAged: true },
    { bucket: "10+ Yrs", count: st.ageOver10Yrs, isAged: true },
  ];
  const ageData =
    detail?.ageBuckets.map((b) => ({
      bucket: b.bucket.replace(" Year", " Yr").replace(" Years", " Yrs"),
      count: b.count,
      isAged: b.isAged,
    })) ?? fallbackAgeBuckets;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#E4DFD3] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#14213D] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-amber-300">
              Rank #{st.rankByTotal} / {overview.summary.statesCount}
            </span>
            <span className="rounded-full border border-[#E4DFD3] bg-[#F7F5F0] px-2 py-0.5 text-[10px] font-semibold text-slate-700">
              {st.type === "UT" ? "Union Territory" : "State"} · {st.region}
            </span>
          </div>
          <h3 className="font-serif-display mt-1.5 text-xl font-bold text-[#14213D]">
            {st.name}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/states/${st.code}`}
            className="flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950 border border-amber-200 hover:bg-amber-100"
          >
            <span>Full Report</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => onSelectState(null)}
            className="rounded-lg border border-[#E4DFD3] p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#14213D]"
            title="Clear state selection"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-3">
          <div className="text-[11px] font-medium text-slate-500">
            Total Pending
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-1">
            <span className="font-mono-num text-lg font-bold text-[#14213D]">
              {fmtCompact(st.totalPending)}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono-num text-[11px] font-semibold ${
                st.yoyChangePct > 0 ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {st.yoyChangePct > 0 ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {st.yoyChangePct > 0 ? "+" : ""}
              {st.yoyChangePct.toFixed(1)}% YoY
            </span>
          </div>
          <div className="font-mono-num text-[10px] text-slate-400">
            {fmtExact(st.totalPending)} cases
          </div>
        </div>

        <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-3">
          <div className="text-[11px] font-medium text-slate-500">
            Cases / Working Judge
          </div>
          <div className="mt-0.5 font-mono-num text-lg font-bold text-[#14213D]">
            {fmtExact(st.casesPerJudge)}
          </div>
          <div className="font-mono-num text-[10px] text-slate-500">
            {fmtExact(st.casesPerMillion)} per 1M residents
          </div>
        </div>
      </div>

      {/* Civil vs Criminal */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="font-semibold text-[#14213D]">
            Civil vs. Criminal Docket
          </span>
          <span className="font-mono-num text-slate-600">
            {civilPct.toFixed(1)}% / {criminalPct.toFixed(1)}%
          </span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-[#1D4ED8]"
            style={{ width: `${civilPct}%` }}
            title={`Civil: ${fmtExact(st.civilPending)}`}
          />
          <div
            className="bg-[#9B2226]"
            style={{ width: `${criminalPct}%` }}
            title={`Criminal: ${fmtExact(st.criminalPending)}`}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono-num text-[11px] text-slate-500">
          <span>Civil: {fmtCompact(st.civilPending)}</span>
          <span>Criminal: {fmtCompact(st.criminalPending)}</span>
        </div>
      </div>

      {/* Judicial Capacity */}
      <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-[#14213D]">
            <Users className="h-3.5 w-3.5 text-amber-700" />
            District Judge Strength
          </span>
          <span className="font-mono-num font-semibold text-amber-900">
            {st.vacancyPct.toFixed(1)}% Vacancy
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-[#14213D]"
            style={{ width: `${judgeFilledPct}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-slate-600">
          <span>
            Working: <strong>{fmtExact(st.workingJudges)}</strong> /{" "}
            {fmtExact(st.sanctionedJudges)}
          </span>
          <span>Clearance: {st.clearanceRatePct.toFixed(1)}%</span>
        </div>
      </div>

      {/* Age-wise Pendency */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#14213D]">
            Age-Wise Pendency Breakdown
          </span>
          <span className="rounded-full bg-red-50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-red-800">
            {st.over5YrPct.toFixed(1)}% &gt; 5 yrs
          </span>
        </div>
        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={ageData}
              layout="vertical"
              margin={{ top: 2, right: 16, left: 4, bottom: 0 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="bucket"
                width={56}
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(val: number) => [fmtExact(val), "Cases"]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #E4DFD3",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={15}>
                {ageData.map((entry) => (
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

      {/* State Historical Trend */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#14213D]">
            Historical Trend
          </span>
          {loading && (
            <span className="text-[10px] text-slate-400">Updating...</span>
          )}
        </div>
        <div className="h-32 w-full">
          {detail && detail.history.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={detail.history}
                margin={{ top: 6, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="stTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D97706" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#D97706" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide domain={["dataMin * 0.96", "dataMax * 1.02"]} />
                <Tooltip
                  formatter={(val: number) => [fmtExact(val), "Pending"]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E4DFD3",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="totalPending"
                  stroke="#B45309"
                  strokeWidth={2}
                  fill="url(#stTrendFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl bg-[#FAF9F5] text-xs text-slate-400">
              {loading ? "Loading trend..." : "Trend unavailable"}
            </div>
          )}
        </div>
      </div>

      {/* Where Cases Are Stuck */}
      <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#14213D]">
            Where Cases Are Stuck
          </span>
          {(detail?.stageEstimated || detail?.delayEstimated) && <EstimatedBadge />}
          <Link
            href={`/stages?state=${st.code}`}
            className="text-[11px] font-semibold text-amber-800 hover:underline"
          >
            Full Funnel →
          </Link>
        </div>

        {detail?.stageBreakdown && detail.stageBreakdown.length > 0 ? (
          <>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              {detail.stageBreakdown.map((sg) => (
                <div
                  key={sg.stage}
                  style={{ width: `${sg.pct}%`, backgroundColor: sg.color }}
                  title={`${sg.label}: ${sg.pct}% (${fmtCompact(sg.total)})`}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-600">
              {detail.stageBreakdown.map((sg) => (
                <span key={sg.stage} className="inline-flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: sg.color }}
                  />
                  <span>
                    {sg.shortLabel}{" "}
                    <strong className="font-mono-num text-[#14213D]">
                      {sg.pct}%
                    </strong>
                  </span>
                </span>
              ))}
            </div>
          </>
        ) : !st.topStage ? (
          <div className="text-[11px] text-slate-500">
            No stage data recorded for this State/UT.
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span>
              Evidence: <strong className="font-mono-num">{st.evidencePct}%</strong> ·
              Summons: <strong className="font-mono-num">{st.summonsPct}%</strong>
            </span>
            <span className="text-slate-400">Primary: {st.topStage}</span>
          </div>
        )}
        {detail?.delayReasons[0] && (
          <div className="mt-2 border-t border-[#E4DFD3]/80 pt-1.5 text-[11px] text-slate-600">
            Top delay reason:{" "}
            <strong className="text-[#9B2226]">
              {detail.delayReasons[0].label}
            </strong>{" "}
            <span className="font-mono-num">
              ({detail.delayReasons[0].pctOfTagged}% of tagged)
            </span>
          </div>
        )}
      </div>

      {/* Governing High Court */}
      {detail?.highCourt && (
        <div className="rounded-xl border border-[#E4DFD3] bg-[#14213D] p-3.5 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                <Landmark className="h-3 w-3" />
                <span>Governing High Court</span>
              </div>
              <div className="mt-0.5 text-xs font-semibold leading-snug">
                {detail.highCourt.name}
              </div>
              <div className="text-[11px] text-slate-300">
                Seat: {detail.highCourt.principalSeat}
              </div>
            </div>
            <Link
              href="/high-courts"
              className="rounded-lg bg-white/10 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-white/20"
            >
              All 25 HCs →
            </Link>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/15 pt-2 font-mono-num text-xs">
            <div>
              <div className="text-[10px] text-slate-300">HC Pending</div>
              <div className="font-bold">
                {fmtCompact(detail.highCourt.totalPending)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-300">Judges</div>
              <div className="font-bold">
                {detail.highCourt.workingJudges}/{detail.highCourt.sanctionedJudges}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-300">Vacancy</div>
              <div className="font-bold text-amber-300">
                {detail.highCourt.vacancyPct}%
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
