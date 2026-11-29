"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowUpDown,
  Clock,
  Scale,
  Landmark,
  AlertTriangle,
  Users,
  ArrowUpRight,
  Database,
} from "lucide-react";
import type { OverviewResponse, StateOverviewItem } from "@/lib/queries";
import { formatDateShort } from "@/lib/format";
import { useNumberFormat } from "./NumberFormatContext";
import { IndiaMap, MAP_METRICS, MapMetric } from "./IndiaMap";
import { StateDetailPanel } from "./StateDetailPanel";

type SortKey =
  | "name"
  | "totalPending"
  | "civilPending"
  | "criminalPending"
  | "over5YrPct"
  | "casesPerMillion"
  | "casesPerJudge"
  | "vacancyPct"
  | "yoyChangePct";

const REGIONS = ["All", "North", "South", "East", "West", "Central", "Northeast"] as const;

export function DashboardClient({
  initialOverview,
}: {
  initialOverview: OverviewResponse;
}) {
  const { fmtCompact, fmtExact } = useNumberFormat();
  const [overview] = useState<OverviewResponse>(initialOverview);
  const [metric, setMetric] = useState<MapMetric>("totalPending");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("All");
  const [sortKey, setSortKey] = useState<SortKey>("totalPending");
  const [sortAsc, setSortAsc] = useState(false);

  const filteredStates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = overview.states.filter((st) => {
      if (regionFilter !== "All" && st.region !== regionFilter) return false;
      if (
        q &&
        !st.name.toLowerCase().includes(q) &&
        !st.code.toLowerCase().includes(q) &&
        !st.highCourtName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "string" && typeof bv === "string") {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });

    return list;
  }, [overview.states, search, regionFilter, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === "name");
    }
  };

  const s = overview.summary;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Editorial Hero Bar */}
      <section className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E4DFD3] pb-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
              <Clock className="h-3 w-3" />
              Snapshot as of {formatDateShort(s.asOfDate)}
            </span>
            <Link
              href="/pipeline"
              className="inline-flex items-center gap-1 rounded-full border border-[#E4DFD3] bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-amber-400 hover:text-[#14213D]"
            >
              <Database className="h-3 w-3 text-emerald-700" />
              <span>Source: {s.primarySource}</span>
              <span className="text-amber-700">· Manage Sync →</span>
            </Link>
          </div>
          <h1 className="font-serif-display text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
            Judicial Pendency Across Indian Courts
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Interactive state-wise tracking of District &amp; Subordinate Court
            backlogs, High Court dockets, case age distribution, and judicial
            capacity across all {s.statesCount} States and Union Territories.
          </p>
        </div>

        {/* Quick State Jump */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter state, UT, or High Court..."
              className="w-full rounded-xl border border-[#E4DFD3] bg-white py-2 pl-9 pr-3 text-sm text-[#14213D] placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 4 National KPI Cards */}
      <section className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              District &amp; Subordinate Courts
            </span>
            <Scale className="h-4 w-4 text-amber-700" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#14213D]">
            {fmtCompact(s.totalDistrictPending)}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono-num">
              {fmtExact(s.totalDistrictPending)} cases
            </span>
            <span className="font-semibold text-[#9B2226]">
              {((s.totalCriminalPending / Math.max(1, s.totalDistrictPending)) * 100).toFixed(0)}
              % criminal
            </span>
          </div>
        </div>

        <Link
          href="/high-courts"
          className="group rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs transition-colors hover:border-amber-400"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              25 High Courts + Supreme Court
            </span>
            <Landmark className="h-4 w-4 text-[#14213D] group-hover:text-amber-700" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#14213D]">
            {fmtCompact(s.totalHighCourtPending)}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>
              + {fmtCompact(s.supremeCourtPending)} SCI ·{" "}
              {s.hcVacancyPct.toFixed(1)}% HC vacancy
            </span>
            <span className="font-semibold text-amber-800 group-hover:underline">
              Explore →
            </span>
          </div>
        </Link>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Cases Pending &gt; 5 Years
            </span>
            <AlertTriangle className="h-4 w-4 text-[#9B2226]" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#9B2226]">
            {s.over5YrPct.toFixed(1)}%
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono-num">
              {fmtCompact(s.over5YrPending)} aged cases
            </span>
            <span className="font-mono-num">
              {s.over10YrPct.toFixed(1)}% &gt; 10 yrs
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              District Judge Load &amp; Vacancy
            </span>
            <Users className="h-4 w-4 text-amber-700" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#14213D]">
            {fmtExact(s.avgCasesPerJudge)}{" "}
            <span className="text-xs font-normal text-slate-500">
              cases/judge
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono-num">
              {fmtExact(s.totalWorkingJudges)} /{" "}
              {fmtExact(s.totalSanctionedJudges)} working
            </span>
            <span className="font-semibold text-amber-900">
              {s.nationalVacancyPct.toFixed(1)}% vacant
            </span>
          </div>
        </div>
      </section>

      {/* Metric Switcher Bar */}
      <section className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DFD3] bg-white p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-2 text-xs font-semibold text-slate-500">
            Map Metric:
          </span>
          {MAP_METRICS.map((m) => {
            const active = metric === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetric(m.key)}
                title={m.description}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#14213D] text-white shadow-xs"
                    : "bg-[#F7F5F0] text-slate-700 hover:bg-amber-50 hover:text-[#14213D]"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <div className="px-2 text-xs text-slate-500">
          {MAP_METRICS.find((m) => m.key === metric)?.description}
        </div>
      </section>

      {/* Main 2-Column Map + Drill-down Workspace */}
      <section className="mb-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <IndiaMap
            states={overview.states}
            metric={metric}
            selectedCode={selectedCode}
            onSelectState={setSelectedCode}
          />
        </div>
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <StateDetailPanel
            overview={overview}
            selectedCode={selectedCode}
            onSelectState={setSelectedCode}
          />
        </div>
      </section>

      {/* State & UT Rankings Table */}
      <section className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif-display text-xl font-bold text-[#14213D]">
              State &amp; Union Territory Rankings
            </h2>
            <p className="text-xs text-slate-500">
              Click any row to highlight on the India map, or open its full
              state report.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {REGIONS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  regionFilter === reg
                    ? "bg-[#14213D] text-white"
                    : "border border-[#E4DFD3] bg-[#F7F5F0] text-slate-600 hover:bg-amber-50"
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DFD3] bg-[#FAF9F5] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2.5">Rank</th>
                <SortableTh
                  label="State / UT"
                  sortKey="name"
                  activeKey={sortKey}
                  onSort={handleSort}
                />
                <SortableTh
                  label="Total Pending"
                  sortKey="totalPending"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="Civil"
                  sortKey="civilPending"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="Criminal"
                  sortKey="criminalPending"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="> 5 Yrs"
                  sortKey="over5YrPct"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="Per 1M Pop"
                  sortKey="casesPerMillion"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="Cases/Judge"
                  sortKey="casesPerJudge"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="Vacancy"
                  sortKey="vacancyPct"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTh
                  label="YoY"
                  sortKey="yoyChangePct"
                  activeKey={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <th className="px-3 py-2.5 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD3]/70">
              {filteredStates.map((st: StateOverviewItem) => {
                const isSelected = selectedCode === st.code;
                return (
                  <tr
                    key={st.code}
                    onClick={() => setSelectedCode(st.code)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-amber-50/90"
                        : "hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <td className="px-3 py-2.5 font-mono-num text-slate-500">
                      #{st.rankByTotal}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#14213D]">
                        {st.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {st.region} · {st.highCourtName.replace("High Court of ", "").replace("High Court at ", "")}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num font-bold text-[#14213D]">
                      {fmtCompact(st.totalPending)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                      {fmtCompact(st.civilPending)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                      {fmtCompact(st.criminalPending)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          st.over5YrPct >= 25
                            ? "bg-red-50 text-red-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {st.over5YrPct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                      {fmtExact(st.casesPerMillion)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num font-medium text-[#14213D]">
                      {fmtExact(st.casesPerJudge)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-amber-900">
                      {st.vacancyPct.toFixed(1)}%
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono-num font-semibold ${
                        st.yoyChangePct > 0
                          ? "text-red-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {st.yoyChangePct > 0 ? "+" : ""}
                      {st.yoyChangePct.toFixed(1)}%
                    </td>
                    <td
                      className="px-3 py-2.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        href={`/states/${st.code}`}
                        className="inline-flex items-center gap-0.5 rounded-lg border border-[#E4DFD3] bg-white px-2 py-1 text-[11px] font-semibold text-[#14213D] hover:border-amber-400 hover:bg-amber-50"
                      >
                        <span>View</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {filteredStates.length === 0 && (
                <tr>
                  <td
                    colSpan={11}
                    className="py-8 text-center text-sm text-slate-500"
                  >
                    No states or Union Territories match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SortableTh({
  label,
  sortKey,
  activeKey,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  onSort: (k: SortKey) => void;
  align?: "left" | "right";
}) {
  const active = activeKey === sortKey;
  return (
    <th className={`px-3 py-2.5 ${align === "right" ? "text-right" : "text-left"}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 hover:text-[#14213D] ${
          active ? "text-[#14213D] underline decoration-amber-500" : ""
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );
}
