export type NumberFormatStyle = "indian" | "international";

export function formatIndianNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return Math.round(value).toLocaleString("en-IN");
}

export function formatExact(value: number, style: NumberFormatStyle = "indian"): string {
  if (!Number.isFinite(value)) return "0";
  return Math.round(value).toLocaleString(style === "indian" ? "en-IN" : "en-US");
}

export function formatCompact(
  value: number,
  style: NumberFormatStyle = "indian"
): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (style === "indian") {
    if (abs >= 1e7) {
      return `${sign}${(abs / 1e7).toFixed(2)} Cr`;
    }
    if (abs >= 1e5) {
      return `${sign}${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2)} L`;
    }
    if (abs >= 1e3) {
      return `${sign}${(abs / 1e3).toFixed(1)}K`;
    }
    return `${sign}${Math.round(abs).toLocaleString("en-IN")}`;
  }

  if (abs >= 1e6) {
    return `${sign}${(abs / 1e6).toFixed(2)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}${(abs / 1e3).toFixed(1)}K`;
  }
  return `${sign}${Math.round(abs).toLocaleString("en-US")}`;
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0.0%";
  return `${value.toFixed(decimals)}%`;
}

export function formatDelta(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0.0%";
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function formatDateShort(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
