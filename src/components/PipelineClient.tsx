"use client";

import React, { useState } from "react";
import {
  Database,
  RefreshCw,
  ShieldAlert,
  Upload,
  Download,
  Clock,
  CheckCircle2,
  AlertCircle,
  Terminal,
} from "lucide-react";

interface RunRecord {
  id: number;
  source: string;
  status: string;
  triggeredBy: string;
  recordsProcessed: number;
  recordsUpserted: number;
  message: string | null;
  startedAt: string;
  finishedAt: string | null;
}

interface PipelineClientProps {
  initialRuns: RunRecord[];
  config: {
    dataGovConfigured: boolean;
    resourceId: string;
    cronSchedule: string;
  };
}

export function PipelineClient({ initialRuns, config }: PipelineClientProps) {
  const [runs, setRuns] = useState<RunRecord[]>(initialRuns);
  const [busySource, setBusySource] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [datasetType, setDatasetType] = useState<
    "pendency" | "stages" | "delay_reasons"
  >("pendency");
  const [asOfDate, setAsOfDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const refreshRuns = async () => {
    const res = await fetch("/api/pipeline/runs");
    if (res.ok) {
      const data = await res.json();
      setRuns(data.runs);
    }
  };

  const triggerSync = async (source: "data_gov_in" | "njdg_public") => {
    setBusySource(source);
    setFeedback(null);
    try {
      const res = await fetch("/api/pipeline/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source }),
      });
      const data = await res.json();
      await refreshRuns();
      const status = data.run?.status;
      setFeedback({
        type:
          status === "SUCCESS"
            ? "success"
            : status === "BLOCKED" || status === "PARTIAL"
              ? "warning"
              : "error",
        text: data.run?.message || data.error || "Sync completed.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setBusySource(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !pasteText.trim()) {
      setFeedback({
        type: "error",
        text: "Select a CSV/JSON file or paste CSV/JSON rows first.",
      });
      return;
    }
    setBusySource("csv_upload");
    setFeedback(null);
    try {
      const endpoint =
        datasetType === "pendency"
          ? "/api/pipeline/upload"
          : "/api/pipeline/upload-stages";
      let res: Response;
      if (selectedFile) {
        const fd = new FormData();
        fd.append("file", selectedFile);
        if (datasetType !== "pendency") {
          fd.append("datasetType", datasetType);
        }
        if (asOfDate) fd.append("asOfDate", asOfDate);
        res = await fetch(endpoint, {
          method: "POST",
          body: fd,
        });
      } else {
        const trimmed = pasteText.trim();
        const format =
          trimmed.startsWith("[") || trimmed.startsWith("{") ? "json" : "csv";
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(datasetType !== "pendency" ? { datasetType } : {}),
            format,
            content: trimmed,
            asOfDate: asOfDate || undefined,
          }),
        });
      }
      const data = await res.json();
      await refreshRuns();
      const status = data.run?.status;
      setFeedback({
        type:
          status === "SUCCESS"
            ? "success"
            : status === "PARTIAL"
              ? "warning"
              : "error",
        text: data.run?.message || data.error || "Import finished.",
      });
      if (status === "SUCCESS") {
        setSelectedFile(null);
        setPasteText("");
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setBusySource(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 border-b border-[#E4DFD3] pb-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
          <Database className="h-3 w-3" />
          Ingestion &amp; Scheduling Hub
        </span>
        <h1 className="font-serif-display mt-2 text-2xl font-bold text-[#14213D] sm:text-3xl">
          Data Pipeline &amp; Ingestion Audit Log
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Sync state-wise court pendency from Open Government Data (data.gov.in),
          monitor NJDG public portal status, or import exported CSV/JSON
          snapshots directly into SQLite.
        </p>
      </div>

      {feedback && (
        <div
          className={`mb-6 flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : feedback.type === "warning"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-red-200 bg-red-50 text-red-950"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>{feedback.text}</div>
        </div>
      )}

      {/* 3 Connector Cards */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 1. data.gov.in OGD API */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-900">
                OGD India API
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  config.dataGovConfigured
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {config.dataGovConfigured ? "API Key Configured" : "Key Not Set"}
              </span>
            </div>
            <h2 className="font-serif-display mt-3 text-lg font-bold text-[#14213D]">
              data.gov.in Court Pendency Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Pulls official Ministry of Law &amp; Justice state/UT pendency
              records from the Open Government Data platform.
            </p>
            <div className="mt-3 rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-2.5 font-mono-num text-[11px] text-slate-600">
              <div>Resource: {config.resourceId}</div>
              <div>Env: DATA_GOV_API_KEY</div>
            </div>
          </div>

          <button
            type="button"
            disabled={busySource !== null}
            onClick={() => triggerSync("data_gov_in")}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14213D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1e3058] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                busySource === "data_gov_in" ? "animate-spin" : ""
              }`}
            />
            <span>
              {busySource === "data_gov_in"
                ? "Syncing data.gov.in..."
                : "Run OGD Sync Now"}
            </span>
          </button>
        </div>

        {/* 2. NJDG Public Monitor */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
                eCourts NJDG v3
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                <ShieldAlert className="h-3 w-3" />
                CAPTCHA-Safe
              </span>
            </div>
            <h2 className="font-serif-display mt-3 text-lg font-bold text-[#14213D]">
              NJDG Public Portal Monitor
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Checks reachability of{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                njdg.ecourts.gov.in
              </code>
              . If interactive CAPTCHA / session gates are present, the adapter
              reports <code className="font-semibold">BLOCKED</code> without
              bypassing security controls.
            </p>
          </div>

          <button
            type="button"
            disabled={busySource !== null}
            onClick={() => triggerSync("njdg_public")}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#14213D] bg-white px-4 py-2.5 text-xs font-semibold text-[#14213D] hover:bg-[#F7F5F0] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                busySource === "njdg_public" ? "animate-spin" : ""
              }`}
            />
            <span>
              {busySource === "njdg_public"
                ? "Checking NJDG..."
                : "Check NJDG Status"}
            </span>
          </button>
        </div>

        {/* 3. CSV / JSON Snapshot Import */}
        <form
          onSubmit={handleUpload}
          className="flex flex-col justify-between rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                Direct Snapshot Import
              </span>
              <a
                href={`/api/pipeline/template?type=${datasetType}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:underline"
              >
                <Download className="h-3 w-3" />
                <span>CSV Template</span>
              </a>
            </div>
            <h2 className="font-serif-display mt-3 text-lg font-bold text-[#14213D]">
              Upload CSV / JSON Snapshot
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {(
                [
                  ["pendency", "Pendency Totals"],
                  ["stages", "Case Stages"],
                  ["delay_reasons", "Delay Reasons"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDatasetType(key)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    datasetType === key
                      ? "bg-[#14213D] text-white"
                      : "border border-[#E4DFD3] bg-[#F7F5F0] text-slate-600 hover:bg-amber-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-semibold text-slate-600">
                  Default Date:
                </label>
                <input
                  type="date"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                  className="rounded-lg border border-[#E4DFD3] bg-[#FAF9F5] px-2 py-1 font-mono-num text-xs"
                />
              </div>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border file:border-[#E4DFD3] file:bg-[#F7F5F0] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#14213D] hover:file:bg-amber-50"
              />
              <textarea
                rows={2}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={
                  datasetType === "stages"
                    ? "Or paste CSV/JSON (state,as_of_date,case_type,stage,count)..."
                    : datasetType === "delay_reasons"
                      ? "Or paste CSV/JSON (state,as_of_date,reason,count)..."
                      : "Or paste CSV/JSON rows (state,as_of_date,civil_pending,criminal_pending)..."
                }
                className="w-full rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-2 font-mono-num text-[11px] text-[#14213D] placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busySource !== null}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>
              {busySource === "csv_upload"
                ? "Importing..."
                : "Import Snapshot"}
            </span>
          </button>
        </form>
      </div>

      {/* Scheduled Automation Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#E4DFD3] bg-[#14213D] p-5 text-white sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Clock className="h-3.5 w-3.5" />
            <span>Automated Daily Scheduling</span>
          </div>
          <p className="mt-1 text-xs text-slate-200">
            Configured cron schedule:{" "}
            <code className="rounded bg-white/15 px-1.5 py-0.5 font-mono-num">
              {config.cronSchedule}
            </code>{" "}
            (IST) via <code className="font-mono-num">node-cron</code> daemon or{" "}
            <code className="font-mono-num">GET /api/cron/sync</code> (Vercel
            Cron).
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 font-mono-num text-xs text-amber-200">
          <Terminal className="h-4 w-4 shrink-0" />
          <span>npm run scheduler · npm run sync</span>
        </div>
      </div>

      {/* Audit Log */}
      <section className="rounded-2xl border border-[#E4DFD3] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif-display text-lg font-bold text-[#14213D]">
            Ingestion Audit Log
          </h2>
          <button
            type="button"
            onClick={refreshRuns}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD3] bg-[#F7F5F0] px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-amber-50"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DFD3] bg-[#FAF9F5] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2.5">Run ID</th>
                <th className="px-3 py-2.5">Source</th>
                <th className="px-3 py-2.5">Trigger</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Processed</th>
                <th className="px-3 py-2.5 text-right">Upserted</th>
                <th className="px-3 py-2.5">Message</th>
                <th className="px-3 py-2.5 text-right">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD3]/70">
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-[#FAF9F5]">
                  <td className="px-3 py-2.5 font-mono-num text-slate-500">
                    #{run.id}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-[#14213D]">
                    {run.source}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {run.triggeredBy}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusPill status={run.status} />
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-num">
                    {run.recordsProcessed}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-[#14213D]">
                    {run.recordsUpserted}
                  </td>
                  <td className="max-w-md px-3 py-2.5 text-slate-600">
                    {run.message || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-num text-slate-500">
                    {new Date(run.startedAt).toLocaleString("en-IN", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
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

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    SUCCESS: "bg-emerald-50 text-emerald-800 border-emerald-200",
    PARTIAL: "bg-amber-50 text-amber-800 border-amber-200",
    BLOCKED: "bg-orange-50 text-orange-900 border-orange-200",
    FAILED: "bg-red-50 text-red-800 border-red-200",
    RUNNING: "bg-blue-50 text-blue-800 border-blue-200",
  };
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide ${
        styles[status] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}
