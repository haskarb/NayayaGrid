export type StageKey =
  | "SUMMONS_APPEARANCE"
  | "CHARGES_ISSUES"
  | "EVIDENCE"
  | "ARGUMENTS"
  | "JUDGMENT_EXECUTION";

export type DelayReasonKey =
  | "COUNSEL_NOT_AVAILABLE"
  | "ACCUSED_ABSCONDING"
  | "WITNESS_MISSING"
  | "STAYED_BY_COURT"
  | "AWAITING_DOCUMENTS"
  | "PARTIES_NOT_INTERESTED"
  | "OTHER_PROCEDURAL";

export interface StageDefinition {
  key: StageKey;
  order: number;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
}

export interface DelayReasonDefinition {
  key: DelayReasonKey;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
}

export const STAGE_DEFS: StageDefinition[] = [
  {
    key: "SUMMONS_APPEARANCE",
    order: 1,
    label: "Summons / Notice & Appearance",
    shortLabel: "Summons",
    description:
      "Issuance & service of summons, warrants, bail appearance, and initial written statements.",
    color: "#F59E0B",
  },
  {
    key: "CHARGES_ISSUES",
    order: 2,
    label: "Framing of Charges / Issues",
    shortLabel: "Charges / Issues",
    description:
      "Pre-charge inquiries, discharge applications, and framing of triable issues or charges.",
    color: "#EA580C",
  },
  {
    key: "EVIDENCE",
    order: 3,
    label: "Evidence & Witness Examination",
    shortLabel: "Evidence",
    description:
      "Prosecution/plaintiff & defence witness testimony, cross-examination, and exhibit marking.",
    color: "#B91C1C",
  },
  {
    key: "ARGUMENTS",
    order: 4,
    label: "Final Arguments",
    shortLabel: "Arguments",
    description:
      "Oral and written final submissions after evidence closes.",
    color: "#1D4ED8",
  },
  {
    key: "JUDGMENT_EXECUTION",
    order: 5,
    label: "Judgment, Orders & Execution",
    shortLabel: "Judgment / Exec",
    description:
      "Reserved judgments, final orders, post-decree execution, and stayed proceedings.",
    color: "#14213D",
  },
];

export const DELAY_REASON_DEFS: DelayReasonDefinition[] = [
  {
    key: "COUNSEL_NOT_AVAILABLE",
    label: "Counsel Not Available",
    shortLabel: "Counsel Unavailable",
    description:
      "Adjournments requested due to advocate unavailability, overlapping dockets, or bar strikes.",
    color: "#9B2226",
  },
  {
    key: "ACCUSED_ABSCONDING",
    label: "Accused Absconding / Unexecuted NBWs",
    shortLabel: "Accused Absconding",
    description:
      "Trials stalled awaiting arrest or execution of non-bailable warrants.",
    color: "#B91C1C",
  },
  {
    key: "WITNESS_MISSING",
    label: "Missing / Unserved Witnesses",
    shortLabel: "Witness Missing",
    description:
      "Failure of summoned private, police, or medical witnesses to appear for deposition.",
    color: "#D97706",
  },
  {
    key: "STAYED_BY_COURT",
    label: "Stayed by Higher Court",
    shortLabel: "Higher Court Stay",
    description:
      "Proceedings legally frozen by stay orders from a High Court or the Supreme Court.",
    color: "#14213D",
  },
  {
    key: "AWAITING_DOCUMENTS",
    label: "Awaiting Documents / Records",
    shortLabel: "Awaiting Docs",
    description:
      "Delays receiving forensic/FSL reports, case diaries, or lower-court records.",
    color: "#1D4ED8",
  },
  {
    key: "PARTIES_NOT_INTERESTED",
    label: "Parties Not Interested / Compromise",
    shortLabel: "Parties / Settlement",
    description:
      "Litigant inaction or prolonged out-of-court settlement/ADR negotiations.",
    color: "#64748B",
  },
  {
    key: "OTHER_PROCEDURAL",
    label: "Misc. Applications & Other",
    shortLabel: "Misc. / Other",
    description:
      "Interlocutory petitions, transfer applications, and administrative adjournments.",
    color: "#94A3B8",
  },
];

export const STAGE_DEF_MAP = new Map(STAGE_DEFS.map((s) => [s.key, s]));
export const DELAY_DEF_MAP = new Map(DELAY_REASON_DEFS.map((d) => [d.key, d]));

export function normalizeStageKey(raw: string | null | undefined): StageKey | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (STAGE_DEF_MAP.has(upper as StageKey)) return upper as StageKey;

  const lower = raw.toLowerCase();
  if (/summon|notice|appearance|pleading|service|written statement/.test(lower)) {
    return "SUMMONS_APPEARANCE";
  }
  if (/charge|issue|discharge/.test(lower)) {
    return "CHARGES_ISSUES";
  }
  if (/evidence|witness|cross|prosecution evidence|defence evidence/.test(lower)) {
    return "EVIDENCE";
  }
  if (/argument|hearing|submission/.test(lower)) {
    return "ARGUMENTS";
  }
  if (/judgment|judgement|order|execut|decree|disposal/.test(lower)) {
    return "JUDGMENT_EXECUTION";
  }
  return null;
}

export function normalizeDelayReasonKey(
  raw: string | null | undefined
): DelayReasonKey | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (DELAY_DEF_MAP.has(upper as DelayReasonKey)) return upper as DelayReasonKey;

  const lower = raw.toLowerCase();
  if (/counsel|advocate|lawyer/.test(lower)) return "COUNSEL_NOT_AVAILABLE";
  if (/abscond|warrant|nbw|accused/.test(lower)) return "ACCUSED_ABSCONDING";
  if (/witness|deposition|unserved/.test(lower)) return "WITNESS_MISSING";
  if (/stay|high court|supreme court/.test(lower)) return "STAYED_BY_COURT";
  if (/document|record|forensic|diary|fsl/.test(lower)) return "AWAITING_DOCUMENTS";
  if (/not interested|compromise|settlement|party|parties/.test(lower)) {
    return "PARTIES_NOT_INTERESTED";
  }
  if (/other|misc|interlocutory|application|procedural/.test(lower)) {
    return "OTHER_PROCEDURAL";
  }
  return null;
}

/** Sources whose stage and delay-reason figures are modelled by the seed script. */
export const ESTIMATED_SOURCES: ReadonlySet<string> = new Set(["njdg_baseline"]);

const SOURCE_LABELS: Record<string, string> = {
  njdg_baseline: "Built-in baseline",
  data_gov_in: "data.gov.in",
  csv_upload: "Uploaded file",
  stages_upload: "Uploaded file",
  delay_reasons_upload: "Uploaded file",
};

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}
