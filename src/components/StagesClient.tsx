"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Layers,
  AlertTriangle,
  Scale,
  Clock,
  Search,
  ArrowUpDown,
  ArrowUpRight,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from "recharts";
import type { BottlenecksResponse, StateBottleneckRow } from "@/lib/queries";
import { formatDateShort } from "@/lib/format";
import { EstimatedBadge, EstimatedNote } from "./EstimatedNote";
import { useNumberFormat } from "./NumberFormatContext";

type CaseTypeFilter = "ALL" | "CRIMINAL" | "CIVIL";
type MatrixSortKey =
  | "name"
  | "totalPending"
  | "summonsPct"
  | "chargesPct"
  | "evidencePct"
  | "argumentsPct"
  | "judgmentPct"
  | "stayedCount";

const REGIONS = ["All", "North", "South", "East", "West", "Central", "Northeast"] as const;

export function StagesClient({
  initialData,
}: {
  initialData: BottlenecksResponse;
}) {
  const { fmtCompact, fmtExact } = useNumberFormat();
  const [data, setData] = useState<BottlenecksResponse>(initialData);
  const [loading, setLoading] = useState(false);
  const [caseType, setCaseType] = useState<CaseTypeFilter>("ALL");
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("All");
  const [sortKey, setSortKey] = useState<MatrixSortKey>("totalPending");
  const [sortAsc, setSortAsc] = useState(false);

  const selectState = async (code: string) => {
    setLoading(true);
    try {
      const url = code ? `/api/stages?state=${encodeURIComponent(code)}` : "/api/stages";
      const res = await fetch(url);
      if (res.ok) {
        const next: BottlenecksResponse = await res.json();
        setData(next);
        if (typeof window !== "undefined") {
          const nextHref = code ? `/stages?state=${code}` : "/stages";
          window.history.replaceState(null, "", nextHref);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const displayStages = useMemo(() => {
    const denom = data.stages.reduce((acc, s) => {
      if (caseType === "CIVIL") return acc + s.civil;
      if (caseType === "CRIMINAL") return acc + s.criminal;
      return acc + s.total;
    }, 0);

    return data.stages.map((s) => {
      const value =
        caseType === "CIVIL"
          ? s.civil
          : caseType === "CRIMINAL"
            ? s.criminal
            : s.total;
      return {
        ...s,
        displayValue: value,
        displayPct: denom > 0 ? Number(((value / denom) * 100).toFixed(1)) : 0,
      };
    });
  }, [data.stages, caseType]);

  const activePrimaryStage = useMemo(() => {
    return [...displayStages].sort((a, b) => b.displayValue - a.displayValue)[0];
  }, [displayStages]);

  const filteredMatrix = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.stateMatrix.filter((row) => {
      if (regionFilter !== "All" && row.region !== regionFilter) return false;
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.code.toLowerCase().includes(q) &&
        !(row.topDelayReasonLabel ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      if (typeof av === "string" && typeof bv === "string") {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return list;
  }, [data.stateMatrix, search, regionFilter, sortKey, sortAsc]);

  const handleSort = (key: MatrixSortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(key === "name");
    }
  };

  const scopeLabel = data.selectedState ? data.selectedState.name : "All India";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Header & Controls */}
      <section className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E4DFD3] pb-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
              <Layers className="h-3 w-3" />
              Procedural Bottlenecks · {scopeLabel}
            </span>
            <span className="font-mono-num text-xs text-slate-500">
              Pendency as of {formatDateShort(data.summary.asOfDate)}
              {data.summary.stageAsOfDate &&
                ` · Stage data ${data.selectedState ? "as of" : "up to"} ${formatDateShort(data.summary.stageAsOfDate)}`}
            </span>
            {loading && (
              <span className="text-xs font-medium text-amber-800">
                Refreshing...
              </span>
            )}
          </div>
          <h1 className="font-serif-display text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
            Where Pending Cases Are Stuck
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Analyze trial lifecycle bottlenecks from Summons &amp; Appearance to
            Evidence and Final Arguments, alongside reasons for
            delay across States &amp; UTs.
          </p>
          {(data.summary.stageEstimated || data.summary.delayEstimated) && (
            <EstimatedNote className="mt-2" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={data.selectedState?.code ?? ""}
            onChange={(e) => selectState(e.target.value)}
            aria-label="Filter by State or Union Territory"
            className="rounded-xl border border-[#E4DFD3] bg-white px-3 py-2 text-xs font-semibold text-[#14213D] focus:border-amber-500 focus:outline-none sm:text-sm"
          >
            <option value="">All India (36 States &amp; UTs)</option>
            {data.statesList.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-xl border border-[#E4DFD3] bg-white p-1">
            {(
              [
                ["ALL", "All Cases"],
                ["CRIMINAL", "Criminal"],
                ["CIVIL", "Civil"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCaseType(k)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  caseType === k
                    ? "bg-[#14213D] text-white"
                    : "text-slate-600 hover:text-[#14213D]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Bottleneck KPIs */}
      <section className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              Biggest Stage Bottleneck
              {data.summary.stageEstimated && <EstimatedBadge />}
            </span>
            <Layers className="h-4 w-4 text-[#B91C1C]" />
          </div>
          <div className="mt-2 font-serif-display text-lg font-bold text-[#14213D]">
            {activePrimaryStage?.displayValue
              ? activePrimaryStage.shortLabel
              : "—"}
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-600">
            {activePrimaryStage?.displayValue ? (
              <>
                <strong className="text-[#9B2226]">
                  {activePrimaryStage.displayPct.toFixed(1)}%
                </strong>{" "}
                ({fmtCompact(activePrimaryStage.displayValue)} cases)
              </>
            ) : (
              "No stage data"
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              #1 Delay Reason
              {data.summary.delayEstimated && <EstimatedBadge />}
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-700" />
          </div>
          <div className="mt-2 font-serif-display text-lg font-bold text-[#14213D]">
            {data.delayReasons[0]?.shortLabel ?? "—"}
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-600">
            {data.delayReasons[0] ? (
              <>
                <strong className="text-amber-900">
                  {data.summary.topDelayReasonPct.toFixed(1)}%
                </strong>{" "}
                of tagged cases ({fmtCompact(data.delayReasons[0].count)})
              </>
            ) : (
              "No delay-reason data"
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Stayed by Higher Courts</span>
            <Scale className="h-4 w-4 text-[#14213D]" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#14213D]">
            {fmtCompact(data.summary.totalStayedCases)}
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-500">
            {fmtExact(data.summary.totalStayedCases)} frozen by stay orders
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Delay-Reason Tag Coverage</span>
            <Clock className="h-4 w-4 text-amber-700" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#14213D]">
            {data.summary.taggedCoveragePct.toFixed(1)}%
          </div>
          <div className="mt-1 font-mono-num text-xs text-slate-500">
            {fmtCompact(data.summary.taggedTotal)} of{" "}
            {fmtCompact(data.summary.totalPending)} tagged
          </div>
        </div>
      </section>

      {/* 2-Column Trial Funnel & Delay Reasons */}
      <section className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Trial Lifecycle Funnel */}
        <div className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
                Trial Lifecycle Funnel ({scopeLabel}){" "}
                {data.summary.stageEstimated && <EstimatedBadge />}
              </h2>
              <p className="text-xs text-slate-500">
                Sequential stages from initial summons to final judgment &amp;
                execution
              </p>
            </div>
            {caseType === "ALL" && (
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#1D4ED8]" /> Civil
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#B91C1C]" /> Criminal
                </span>
              </div>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={displayStages}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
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
                  dataKey="shortLabel"
                  width={108}
                  tick={{ fontSize: 11, fill: "#14213D", fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number, name: string) => [
                    fmtExact(val),
                    name === "civil"
                      ? "Civil"
                      : name === "criminal"
                        ? "Criminal"
                        : "Cases",
                  ]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E4DFD3",
                    fontSize: 12,
                  }}
                />
                {caseType === "ALL" ? (
                  <>
                    <Bar
                      dataKey="civil"
                      stackId="a"
                      fill="#1D4ED8"
                      barSize={22}
                    />
                    <Bar
                      dataKey="criminal"
                      stackId="a"
                      fill="#B91C1C"
                      radius={[0, 6, 6, 0]}
                      barSize={22}
                    />
                  </>
                ) : (
                  <Bar
                    dataKey="displayValue"
                    radius={[0, 6, 6, 0]}
                    barSize={22}
                  >
                    {displayStages.map((s) => (
                      <Cell key={s.stage} fill={s.color} />
                    ))}
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {displayStages.map((s, idx) => (
              <div
                key={s.stage}
                className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#14213D]">
                    {idx + 1}. {s.label}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 font-mono-num text-[11px] font-bold text-white"
                    style={{ backgroundColor: s.color }}
                  >
                    {s.displayPct.toFixed(1)}%
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {s.description}
                </p>
                <div className="mt-1.5 font-mono-num text-[11px] font-semibold text-slate-700">
                  {fmtCompact(s.displayValue)} cases
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recorded Delay Reasons */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs lg:col-span-5">
          <div>
            <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
              Reasons for Delay ({scopeLabel}){" "}
              {data.summary.delayEstimated && <EstimatedBadge />}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Primary administrative &amp; litigant causes logged for older
              cases
            </p>

            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.delayReasons}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    width={120}
                    tick={{ fontSize: 11, fill: "#14213D", fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => [fmtExact(val), "Tagged Cases"]}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #E4DFD3",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                    {data.delayReasons.map((d) => (
                      <Cell key={d.reason} fill={d.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 space-y-2">
              {data.delayReasons.slice(0, 4).map((dr) => (
                <div
                  key={dr.reason}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#E4DFD3]/80 bg-[#FAF9F5] px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#14213D]">
                      {dr.label}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {dr.description}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-num font-bold text-[#9B2226]">
                    {dr.pctOfTagged.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-950">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {data.summary.delayEstimated
                ? "These delay-reason figures include estimates modelled from state totals; they are not NJDG-recorded."
                : `Delay reasons are tagged for ${data.summary.taggedCoveragePct.toFixed(1)}% of pending matters; the rest carry no delay tag.`}
            </span>
          </div>
        </div>
      </section>

      {/* State-by-State Bottleneck Matrix */}
      <section className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-serif-display text-xl font-bold text-[#14213D]">
              State-by-State Procedural Bottleneck Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Click any State or UT row to focus the funnel and delay charts
              above.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter state or reason..."
                className="w-full rounded-lg border border-[#E4DFD3] bg-[#FAF9F5] py-1.5 pl-8 pr-2.5 text-xs focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {REGIONS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DFD3] bg-[#FAF9F5] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <SortTh
                  label="State / UT"
                  k="name"
                  active={sortKey}
                  onSort={handleSort}
                />
                <SortTh
                  label="Docket"
                  k="totalPending"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortTh
                  label="Summons"
                  k="summonsPct"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortTh
                  label="Charges"
                  k="chargesPct"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortTh
                  label="Evidence"
                  k="evidencePct"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortTh
                  label="Arguments"
                  k="argumentsPct"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortTh
                  label="Judgment"
                  k="judgmentPct"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <SortTh
                  label="Stayed"
                  k="stayedCount"
                  active={sortKey}
                  onSort={handleSort}
                  align="right"
                />
                <th className="px-3 py-2.5">Top Delay Reason</th>
                <th className="px-3 py-2.5 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD3]/70">
              {filteredMatrix.map((row: StateBottleneckRow) => {
                const isSelected = data.selectedState?.code === row.code;
                return (
                  <tr
                    key={row.code}
                    onClick={() => {
                      selectState(row.code);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-amber-50/90" : "hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#14213D]">
                        {row.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.region} · Peak: {row.primaryStageLabel ?? "—"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num font-bold text-[#14213D]">
                      {fmtCompact(row.totalPending)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-amber-900">
                      {row.primaryStageLabel ? `${row.summonsPct.toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                      {row.primaryStageLabel ? `${row.chargesPct.toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num">
                      <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-800">
                        {row.primaryStageLabel ? `${row.evidencePct.toFixed(1)}%` : "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                      {row.primaryStageLabel ? `${row.argumentsPct.toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                      {row.primaryStageLabel ? `${row.judgmentPct.toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                      {fmtCompact(row.stayedCount)}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-[#9B2226]">
                      {row.topDelayReasonLabel ?? "—"}
                    </td>
                    <td
                      className="px-3 py-2.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        href={`/states/${row.code}`}
                        className="inline-flex items-center gap-0.5 rounded-lg border border-[#E4DFD3] bg-white px-2 py-1 text-[11px] font-semibold text-[#14213D] hover:border-amber-400 hover:bg-amber-50"
                      >
                        <span>Report</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SortTh({
  label,
  k,
  active,
  onSort,
  align = "left",
}: {
  label: string;
  k: MatrixSortKey;
  active: MatrixSortKey;
  onSort: (key: MatrixSortKey) => void;
  align?: "left" | "right";
}) {
  return (
    <th className={`px-3 py-2.5 ${align === "right" ? "text-right" : "text-left"}`}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1 hover:text-[#14213D] ${
          active === k ? "text-[#14213D] underline decoration-amber-500" : ""
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );
}
