import { parse } from "csv-parse/sync";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { normalizeStateCode } from "@/lib/india-states";
import { normalizeDelayReasonKey, normalizeStageKey } from "@/lib/stages";
import { parseDateInput, todayUtc } from "./dates";
import { AdapterOutcome } from "./types";

export interface StagesOrDelayUploadInput {
  datasetType: "stages" | "delay_reasons";
  format: "csv" | "json";
  content: string;
  defaultAsOfDate?: string;
}

function toInt(val: unknown): number | null {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(String(val).replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function getCol(row: Record<string, unknown>, keys: string[]): unknown {
  const map = new Map(
    Object.entries(row).map(([k, v]) => [k.toLowerCase().trim(), v])
  );
  for (const key of keys) {
    const val = map.get(key.toLowerCase());
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return val;
    }
  }
  return undefined;
}

const StageRowSchema = z.object({
  stateCode: z.string().length(2),
  asOfDate: z.date(),
  caseType: z.enum(["CIVIL", "CRIMINAL"]),
  stage: z.string().min(1),
  count: z.number().int().nonnegative(),
});

const DelayRowSchema = z.object({
  stateCode: z.string().length(2),
  asOfDate: z.date(),
  reason: z.string().min(1),
  count: z.number().int().nonnegative(),
});

export async function runStagesOrDelayAdapter(
  ingestionRunId: number,
  input: StagesOrDelayUploadInput
): Promise<AdapterOutcome> {
  let rows: Record<string, unknown>[] = [];
  try {
    if (input.format === "json") {
      const parsed = JSON.parse(input.content);
      if (Array.isArray(parsed)) {
        rows = parsed;
      } else if (parsed && Array.isArray(parsed.records)) {
        rows = parsed.records;
      } else {
        return {
          status: "FAILED",
          recordsProcessed: 0,
          recordsUpserted: 0,
          message: "JSON payload must be an array or { records: [...] }.",
        };
      }
    } else {
      rows = parse(input.content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, unknown>[];
    }
  } catch (err) {
    return {
      status: "FAILED",
      recordsProcessed: 0,
      recordsUpserted: 0,
      message: `Failed to parse ${input.format.toUpperCase()} input: ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }

  if (rows.length === 0) {
    return {
      status: "FAILED",
      recordsProcessed: 0,
      recordsUpserted: 0,
      message: "Uploaded file contains 0 rows.",
    };
  }

  const normalizedFallback = parseDateInput(input.defaultAsOfDate) ?? todayUtc();

  let upserted = 0;
  const warnings: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rawState = getCol(row, [
      "state",
      "state_code",
      "state_name",
      "state_ut",
      "states_ut",
      "name",
    ]);
    const stateCode = normalizeStateCode(rawState ? String(rawState) : null);
    if (!stateCode) {
      warnings.push(`Row ${i + 1}: unrecognized state "${String(rawState ?? "")}"`);
      continue;
    }

    const rawDate = getCol(row, ["as_of_date", "date", "asofdate"]);
    const asOfDate = rawDate ? parseDateInput(rawDate) : normalizedFallback;
    if (!asOfDate) {
      warnings.push(`Row ${i + 1} (${stateCode}): invalid as_of_date`);
      continue;
    }

    const count = toInt(getCol(row, ["count", "cases", "pending", "total"]));
    if (count === null) {
      warnings.push(`Row ${i + 1} (${stateCode}): missing numeric count`);
      continue;
    }

    if (input.datasetType === "stages") {
      const rawType = String(
        getCol(row, ["case_type", "casetype", "type", "category"]) ?? ""
      ).trim();
      const caseType = /^civ(il)?\b/i.test(rawType)
        ? "CIVIL"
        : /^crim(inal)?\b/i.test(rawType)
          ? "CRIMINAL"
          : null;
      if (!caseType) {
        warnings.push(
          `Row ${i + 1} (${stateCode}): case_type must be CIVIL or CRIMINAL, got "${rawType}"`
        );
        continue;
      }
      const rawStage = getCol(row, ["stage", "stage_name", "court_stage"]);
      const stage = normalizeStageKey(rawStage ? String(rawStage) : null);
      if (!stage) {
        warnings.push(
          `Row ${i + 1} (${stateCode}): unrecognized stage "${String(rawStage ?? "")}"`
        );
        continue;
      }

      const validated = StageRowSchema.safeParse({
        stateCode,
        asOfDate,
        caseType,
        stage,
        count,
      });
      if (!validated.success) {
        warnings.push(`Row ${i + 1} (${stateCode}): invalid stage row`);
        continue;
      }

      await prisma.stagePendencySnapshot.upsert({
        where: {
          stateCode_asOfDate_caseType_stage_source: {
            stateCode: validated.data.stateCode,
            asOfDate: validated.data.asOfDate,
            caseType: validated.data.caseType,
            stage: validated.data.stage,
            source: "stages_upload",
          },
        },
        update: {
          count: validated.data.count,
          ingestionRunId,
        },
        create: {
          ...validated.data,
          source: "stages_upload",
          ingestionRunId,
        },
      });
      upserted++;
    } else {
      const rawReason = getCol(row, [
        "reason",
        "delay_reason",
        "cause_of_delay",
        "cause",
      ]);
      const reason = normalizeDelayReasonKey(rawReason ? String(rawReason) : null);
      if (!reason) {
        warnings.push(
          `Row ${i + 1} (${stateCode}): unrecognized delay reason "${String(rawReason ?? "")}"`
        );
        continue;
      }

      const validated = DelayRowSchema.safeParse({
        stateCode,
        asOfDate,
        reason,
        count,
      });
      if (!validated.success) {
        warnings.push(`Row ${i + 1} (${stateCode}): invalid delay reason row`);
        continue;
      }

      await prisma.delayReasonSnapshot.upsert({
        where: {
          stateCode_asOfDate_reason_source: {
            stateCode: validated.data.stateCode,
            asOfDate: validated.data.asOfDate,
            reason: validated.data.reason,
            source: "delay_reasons_upload",
          },
        },
        update: {
          count: validated.data.count,
          ingestionRunId,
        },
        create: {
          ...validated.data,
          source: "delay_reasons_upload",
          ingestionRunId,
        },
      });
      upserted++;
    }
  }

  return {
    status:
      upserted === 0
        ? "FAILED"
        : warnings.length > 0
          ? "PARTIAL"
          : "SUCCESS",
    recordsProcessed: rows.length,
    recordsUpserted: upserted,
    message: `Processed ${rows.length} ${input.datasetType === "stages" ? "stage" : "delay-reason"} rows and upserted ${upserted} record(s).${
      warnings.length > 0 ? ` Warnings: ${warnings.slice(0, 3).join("; ")}` : ""
    }`,
    warnings,
  };
}
