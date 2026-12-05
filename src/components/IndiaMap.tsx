"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { scaleQuantile } from "d3-scale";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { ZoomIn, ZoomOut, RotateCcw, MapPin } from "lucide-react";
import {
  normalizeStateCode,
  SMALL_UT_STRIP_CODES,
} from "@/lib/india-states";
import type { StateOverviewItem } from "@/lib/queries";
import { EstimatedNote } from "./EstimatedNote";
import { useNumberFormat } from "./NumberFormatContext";

export type MapMetric =
  | "totalPending"
  | "casesPerMillion"
  | "casesPerJudge"
  | "over5YrPct"
  | "criminalPct"
  | "evidencePct"
  | "summonsPct";

export const MAP_METRICS: {
  key: MapMetric;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    key: "totalPending",
    label: "Total Pending",
    shortLabel: "Total Pending",
    description: "Absolute volume of pending civil & criminal cases",
  },
  {
    key: "casesPerMillion",
    label: "Per Million People",
    shortLabel: "Per 1M Pop.",
    description: "Pending cases normalized per million residents",
  },
  {
    key: "casesPerJudge",
    label: "Cases / Judge",
    shortLabel: "Cases / Judge",
    description: "Average docket load per working district judge",
  },
  {
    key: "over5YrPct",
    label: "Aged > 5 Yrs %",
    shortLabel: "> 5 Yrs %",
    description: "Share of docket pending for more than 5 years",
  },
  {
    key: "criminalPct",
    label: "Criminal Share %",
    shortLabel: "Criminal %",
    description: "Percentage of total backlog that is criminal",
  },
  {
    key: "evidencePct",
    label: "Stuck in Evidence %",
    shortLabel: "Evidence %",
    description: "Share of docket stalled at witness examination & evidence",
  },
  {
    key: "summonsPct",
    label: "Stuck at Summons %",
    shortLabel: "Summons %",
    description: "Share of docket waiting on summons, notice, or appearance",
  },
];

const CHOROPLETH_COLORS = [
  "#FEF3C7",
  "#FCD34D",
  "#F59E0B",
  "#EA580C",
  "#B91C1C",
  "#7F1D1D",
];

const SVG_WIDTH = 680;
const SVG_HEIGHT = 720;

interface MapFeatureProps {
  st_nm?: string;
  ST_NM?: string;
  NAME_1?: string;
  name?: string;
}

interface IndiaMapProps {
  states: StateOverviewItem[];
  metric: MapMetric;
  selectedCode: string | null;
  onSelectState: (code: string | null) => void;
}

export function IndiaMap({
  states,
  metric,
  selectedCode,
  onSelectState,
}: IndiaMapProps) {
  const { fmtCompact, fmtExact } = useNumberFormat();
  const containerRef = useRef<HTMLDivElement>(null);

  const [geoFeatures, setGeoFeatures] = useState<
    Feature<Geometry, MapFeatureProps>[]
  >([]);
  const [mapError, setMapError] = useState<string | null>(null);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [zoom, setZoom] = useState<number>(1);

  useEffect(() => {
    let active = true;
    fetch("/data/india-states.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((raw) => {
        if (!active) return;
        let fc: FeatureCollection<Geometry, MapFeatureProps>;
        if (raw.type === "Topology") {
          const topo = raw as Topology<{
            states?: GeometryCollection<MapFeatureProps>;
          }>;
          const objKey = topo.objects.states
            ? "states"
            : Object.keys(topo.objects)[0];
          const obj = (topo.objects as Record<string, GeometryCollection<MapFeatureProps>>)[
            objKey
          ];
          fc = feature(topo, obj) as unknown as FeatureCollection<
            Geometry,
            MapFeatureProps
          >;
        } else {
          fc = raw as FeatureCollection<Geometry, MapFeatureProps>;
        }
        setGeoFeatures(fc.features);
      })
      .catch((err) => {
        if (!active) return;
        setMapError(
          `Failed to load India map geometry: ${err instanceof Error ? err.message : String(err)}`
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const stateByCode = useMemo(() => {
    return new Map(states.map((s) => [s.code, s]));
  }, [states]);

  const { paths, colorScale, thresholds } = useMemo(() => {
    if (geoFeatures.length === 0) {
      return {
        paths: [] as {
          id: string;
          d: string;
          code: string | null;
          rawName: string;
        }[],
        colorScale: null as ((v: number) => string) | null,
        thresholds: [] as number[],
      };
    }

    const fc: FeatureCollection<Geometry, MapFeatureProps> = {
      type: "FeatureCollection",
      features: geoFeatures,
    };

    const projection = geoMercator().fitExtent(
      [
        [18, 18],
        [SVG_WIDTH - 18, SVG_HEIGHT - 18],
      ],
      fc
    );
    const pathGenerator = geoPath().projection(projection);

    const computedPaths = geoFeatures.map((feat, idx) => {
      const p = feat.properties || {};
      const rawName = p.st_nm || p.ST_NM || p.NAME_1 || p.name || `Region ${idx}`;
      const code = normalizeStateCode(rawName);
      return {
        id: `${code ?? "unknown"}-${idx}`,
        d: pathGenerator(feat) || "",
        code,
        rawName,
      };
    });

    const isStageMetric = metric === "evidencePct" || metric === "summonsPct";
    const values = states
      .filter((s) => !isStageMetric || s.topStage)
      .map((s) => s[metric])
      .filter((v) => Number.isFinite(v) && v >= 0);

    const scale = scaleQuantile<string>()
      .domain(values.length > 0 ? values : [0, 1])
      .range(CHOROPLETH_COLORS);

    return {
      paths: computedPaths,
      colorScale: scale,
      thresholds: scale.quantiles(),
    };
  }, [geoFeatures, states, metric]);

  const formatMetricValue = (item: StateOverviewItem, m: MapMetric): string => {
    switch (m) {
      case "totalPending":
        return fmtCompact(item.totalPending);
      case "casesPerMillion":
        return fmtExact(item.casesPerMillion);
      case "casesPerJudge":
        return fmtExact(item.casesPerJudge);
      case "over5YrPct":
        return `${item.over5YrPct.toFixed(1)}%`;
      case "criminalPct":
        return `${item.criminalPct.toFixed(1)}%`;
      case "evidencePct":
        return item.topStage ? `${item.evidencePct.toFixed(1)}%` : "No data";
      case "summonsPct":
        return item.topStage ? `${item.summonsPct.toFixed(1)}%` : "No data";
    }
  };

  const formatBreakValue = (val: number, m: MapMetric): string => {
    if (m === "totalPending") return fmtCompact(val);
    if (
      m === "over5YrPct" ||
      m === "criminalPct" ||
      m === "evidencePct" ||
      m === "summonsPct"
    ) {
      return `${val.toFixed(0)}%`;
    }
    return fmtCompact(val);
  };

  const hoveredState = hoveredCode ? stateByCode.get(hoveredCode) ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<SVGPathElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltipPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const vbWidth = SVG_WIDTH / zoom;
  const vbHeight = SVG_HEIGHT / zoom;
  const vbX = (SVG_WIDTH - vbWidth) / 2;
  const vbY = (SVG_HEIGHT - vbHeight) / 2;

  return (
    <div className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#14213D]">
            State &amp; UT Pendency Choropleth
          </h2>
          <p className="text-xs text-slate-500">
            Hover any region for live figures; click to lock state drill-down
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
            className="rounded-lg border border-[#E4DFD3] bg-[#F7F5F0] p-1.5 text-slate-700 hover:bg-amber-50 hover:text-[#14213D]"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            className="rounded-lg border border-[#E4DFD3] bg-[#F7F5F0] p-1.5 text-slate-700 hover:bg-amber-50 hover:text-[#14213D]"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              onSelectState(null);
            }}
            className="flex items-center gap-1 rounded-lg border border-[#E4DFD3] bg-[#F7F5F0] px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-amber-50 hover:text-[#14213D]"
            title="Reset map and selection"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {(metric === "evidencePct" || metric === "summonsPct") &&
        states.some((s) => s.stageEstimated) && <EstimatedNote className="mb-2" />}

      {/* Choropleth Canvas */}
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-xl border border-[#E4DFD3]/70 bg-[#FAF9F5]"
      >
        {mapError ? (
          <div className="flex h-[480px] items-center justify-center p-6 text-center text-sm text-red-700">
            {mapError}
          </div>
        ) : paths.length === 0 ? (
          <div className="flex h-[520px] items-center justify-center text-sm text-slate-500">
            Loading India states &amp; UTs geometry...
          </div>
        ) : (
          <svg
            viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
            className="h-auto max-h-[580px] w-full select-none"
            role="img"
            aria-label="Interactive choropleth map of India court case pendency by State and Union Territory"
          >
            <g>
              {paths.map((item) => {
                const st = item.code ? stateByCode.get(item.code) : undefined;
                const fill =
                  st &&
                  colorScale &&
                  (st.topStage || (metric !== "evidencePct" && metric !== "summonsPct"))
                    ? colorScale(st[metric])
                    : "#E2E8F0";
                const isSelected = Boolean(item.code && selectedCode === item.code);
                const isHovered = Boolean(item.code && hoveredCode === item.code);

                return (
                  <path
                    key={item.id}
                    d={item.d}
                    fill={fill}
                    stroke={
                      isSelected
                        ? "#14213D"
                        : isHovered
                          ? "#14213D"
                          : "#FFFFFF"
                    }
                    strokeWidth={
                      isSelected
                        ? 2.2 / zoom
                        : isHovered
                          ? 1.5 / zoom
                          : 0.75 / zoom
                    }
                    className="cursor-pointer transition-opacity duration-150"
                    style={{
                      opacity:
                        hoveredCode && hoveredCode !== item.code && !isSelected
                          ? 0.82
                          : 1,
                    }}
                    onMouseEnter={(e) => {
                      if (item.code) {
                        setHoveredCode(item.code);
                        handleMouseMove(e);
                      }
                    }}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={() => setHoveredCode(null)}
                    onClick={() => {
                      if (!item.code) return;
                      onSelectState(
                        selectedCode === item.code ? null : item.code
                      );
                    }}
                  />
                );
              })}
            </g>
          </svg>
        )}

        {/* Floating Tooltip */}
        {hoveredState && (
          <div
            className="pointer-events-none absolute z-30 w-60 rounded-xl border border-[#E4DFD3] bg-[#14213D] p-3 text-white shadow-xl"
            style={{
              left: Math.min(
                Math.max(12, tooltipPos.x + 14),
                (containerRef.current?.clientWidth ?? 500) - 252
              ),
              top: Math.max(12, tooltipPos.y - 110),
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-amber-300">
                  {hoveredState.type === "UT" ? "Union Territory" : "State"} · #
                  {hoveredState.rankByTotal}
                </div>
                <div className="font-serif-display text-sm font-bold leading-snug">
                  {hoveredState.name}
                </div>
              </div>
              <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono-num text-[10px]">
                {hoveredState.code}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/15 pt-2 text-xs">
              <div>
                <div className="text-[10px] text-slate-300">Total Pending</div>
                <div className="font-mono-num font-bold text-white">
                  {fmtCompact(hoveredState.totalPending)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-300">
                  {MAP_METRICS.find((m) => m.key === metric)?.shortLabel}
                </div>
                <div className="font-mono-num font-bold text-amber-300">
                  {formatMetricValue(hoveredState, metric)}
                </div>
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
              <span>
                Criminal {hoveredState.criminalPct.toFixed(0)}% · &gt;5y{" "}
                {hoveredState.over5YrPct.toFixed(0)}%
              </span>
              <span className="text-amber-300">Click →</span>
            </div>
          </div>
        )}
      </div>

      {/* Color Legend */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-[#14213D]">
            {MAP_METRICS.find((m) => m.key === metric)?.label}:
          </span>
          <div className="flex items-center overflow-hidden rounded-md border border-[#E4DFD3]">
            {CHOROPLETH_COLORS.map((c, idx) => (
              <span
                key={c}
                className="h-3.5 w-7 sm:w-9"
                style={{ backgroundColor: c }}
                title={
                  idx === 0
                    ? "Lowest quantile"
                    : idx === CHOROPLETH_COLORS.length - 1
                      ? "Highest quantile"
                      : `Quantile ${idx + 1}`
                }
              />
            ))}
          </div>
          {thresholds.length >= 2 && (
            <span className="font-mono-num text-[11px] text-slate-500">
              Low ({formatBreakValue(thresholds[0], metric)}) → High (
              {formatBreakValue(thresholds[thresholds.length - 1], metric)}+)
            </span>
          )}
        </div>
      </div>

      {/* Quick-select strip for small States & Union Territories */}
      <div className="mt-3 border-t border-[#E4DFD3] pt-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <MapPin className="h-3 w-3 text-amber-700" />
          <span>Small States &amp; Union Territories Quick Select</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SMALL_UT_STRIP_CODES.map((code) => {
            const st = stateByCode.get(code);
            if (!st) return null;
            const active = selectedCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onSelectState(active ? null : code)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#14213D] bg-[#14213D] text-white"
                    : "border-[#E4DFD3] bg-[#F7F5F0] text-slate-700 hover:border-amber-400 hover:bg-amber-50"
                }`}
              >
                {st.name === "Dadra & Nagar Haveli and Daman & Diu"
                  ? "DNH & DD"
                  : st.name === "Andaman & Nicobar Islands"
                    ? "A&N Islands"
                    : st.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
