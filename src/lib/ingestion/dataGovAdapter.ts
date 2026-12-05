import { prisma } from "@/lib/db";
import { normalizeStateCode } from "@/lib/india-states";
import { buildUtcDate, parseDateInput, todayUtc } from "./dates";
import { AdapterOutcome, NormalizedPendencyRowSchema } from "./types";

function toNonNegInt(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const cleaned = String(val).replace(/,/g, "").trim();
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function pickField(
  record: Record<string, unknown>,
  candidates: string[],
  pattern?: RegExp,
  exclude?: RegExp
): unknown {
  for (const key of candidates) {
    if (record[key] !== undefined && record[key] !== null && record[key] !== "") {
      return record[key];
    }
  }
  const entries = Object.entries(record);
  const lowerMap = new Map(
    entries.map(([k, v]) => [k.toLowerCase().trim(), v])
  );
  for (const key of candidates) {
    const val = lowerMap.get(key.toLowerCase());
    if (val !== undefined && val !== null && val !== "") {
      return val;
    }
  }
  if (pattern) {
    for (const [k, v] of entries) {
      if (exclude?.test(k)) continue;
      if (pattern.test(k) && v !== undefined && v !== null && v !== "") {
        return v;
      }
    }
  }
  return undefined;
}

function parseDatasetDate(title?: string, updatedDate?: string): Date {
  // Match DD-MM-YYYY or DD/MM/YYYY in OGD dataset titles like "as on 21-03-2025"
  const m = title?.match(/(\d{2})[-/](\d{2})[-/](\d{4})/);
  const fromTitle = m ? buildUtcDate(Number(m[3]), Number(m[2]), Number(m[1])) : null;
  return fromTitle ?? parseDateInput(updatedDate) ?? todayUtc();
}

function distributeAgesFromShares(
  total: number,
  prev?: {
    totalPending: number;
    ageUnder1Yr: number;
    age1To3Yrs: number;
    age3To5Yrs: number;
    age5To10Yrs: number;
    ageOver10Yrs: number;
  } | null
) {
  const weights =
    prev && prev.totalPending > 0
      ? [
          prev.ageUnder1Yr / prev.totalPending,
          prev.age1To3Yrs / prev.totalPending,
          prev.age3To5Yrs / prev.totalPending,
          prev.age5To10Yrs / prev.totalPending,
          prev.ageOver10Yrs / prev.totalPending,
        ]
      : [0.31, 0.25, 0.18, 0.16, 0.10];

  const buckets = weights.map((w) => Math.floor(total * w));
  const diff = total - buckets.reduce((a, b) => a + b, 0);
  buckets[0] += diff;
  return {
    ageUnder1Yr: buckets[0],
    age1To3Yrs: buckets[1],
    age3To5Yrs: buckets[2],
    age5To10Yrs: buckets[3],
    ageOver10Yrs: buckets[4],
  };
}

export async function runDataGovAdapter(
  ingestionRunId: number
): Promise<AdapterOutcome> {
  const apiKey = (process.env.DATA_GOV_API_KEY || "").trim();
  const resourceId = (
    process.env.DATA_GOV_RESOURCE_ID || "a1e98ec9-d564-4895-b074-e2ff293c8b70"
  ).trim();

  if (!apiKey) {
    return {
      status: "FAILED",
      recordsProcessed: 0,
      recordsUpserted: 0,
      message:
        "DATA_GOV_API_KEY is not configured. Register for a free API key at https://data.gov.in and set DATA_GOV_API_KEY in your .env file to enable automated OGD sync.",
    };
  }

  const allRecords: Record<string, unknown>[] = [];
  let offset = 0;
  const limit = 100;
  let totalAvailable = Infinity;
  let datasetTitle: string | undefined;
  let datasetUpdated: string | undefined;

  try {
    while (offset < totalAvailable && offset < 1000) {
      const url = new URL(`https://api.data.gov.in/resource/${resourceId}`);
      url.searchParams.set("api-key", apiKey);
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("offset", String(offset));

      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        return {
          status: "FAILED",
          recordsProcessed: allRecords.length,
          recordsUpserted: 0,
          message: `data.gov.in API returned HTTP ${res.status}: ${body.slice(0, 200)}`,
        };
      }

      const json = (await res.json()) as {
        title?: string;
        updated_date?: string;
        records?: Record<string, unknown>[];
        total?: number;
        count?: number;
        status?: string;
        message?: string;
        error?: string;
      };

      if (json.error) {
        return {
          status: "FAILED",
          recordsProcessed: 0,
          recordsUpserted: 0,
          message: `data.gov.in API error: ${json.error}`,
        };
      }

      if (!Array.isArray(json.records)) {
        return {
          status: "FAILED",
          recordsProcessed: 0,
          recordsUpserted: 0,
          message:
            json.message ||
            "Unexpected response structure from data.gov.in API (missing records array).",
        };
      }

      datasetTitle = datasetTitle ?? json.title;
      datasetUpdated = datasetUpdated ?? json.updated_date;
      allRecords.push(...json.records);
      totalAvailable = typeof json.total === "number" ? json.total : json.records.length;
      if (json.records.length < limit) break;
      offset += limit;
    }
  } catch (err) {
    return {
      status: "FAILED",
      recordsProcessed: allRecords.length,
      recordsUpserted: 0,
      message: `Network error reaching data.gov.in: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (allRecords.length === 0) {
    return {
      status: "PARTIAL",
      recordsProcessed: 0,
      recordsUpserted: 0,
      message: `OGD resource ${resourceId} returned 0 records.`,
    };
  }

  const defaultAsOf = parseDatasetDate(datasetTitle, datasetUpdated);
  let upserted = 0;
  const warnings: string[] = [];

  for (const rec of allRecords) {
    const rawState = pickField(
      rec,
      [
        "states_ut",
        "state_ut",
        "state_uts",
        "states_uts",
        "state_ut_name",
        "state",
        "state_name",
        "name_of_state",
      ],
      /state/i
    );
    const stateCode = normalizeStateCode(rawState ? String(rawState) : null);
    if (!stateCode) {
      if (rawState && !/total|india/i.test(String(rawState))) {
        warnings.push(`Unrecognized state/UT name: "${String(rawState)}"`);
      }
      continue;
    }

    const civilRaw = toNonNegInt(
      pickField(
        rec,
        ["civil", "civil_cases", "civil_pending", "pending_civil_cases"],
        /civil/i
      )
    );
    const criminalRaw = toNonNegInt(
      pickField(
        rec,
        ["criminal", "criminal_cases", "criminal_pending", "pending_criminal_cases"],
        /criminal/i
      )
    );
    const totalRaw = toNonNegInt(
      pickField(
        rec,
        [
          "number_of_pending_cases",
          "total",
          "total_cases",
          "total_pending",
          "total_pending_cases",
        ],
        /(___both|total.*pending|pending.*total|pending_cases)/i,
        /civil|criminal/i
      )
    );

    const prev = await prisma.pendencySnapshot.findFirst({
      where: { stateCode },
      orderBy: { asOfDate: "desc" },
    });

    let civilPending = civilRaw ?? 0;
    let criminalPending = criminalRaw ?? 0;
    let totalPending = totalRaw ?? civilPending + criminalPending;

    // With a total and only one of civil/criminal, the other is the remainder.
    if (totalRaw !== null && (civilRaw === null) !== (criminalRaw === null)) {
      const remainder = totalRaw - (civilRaw ?? criminalRaw ?? 0);
      if (remainder < 0) {
        warnings.push(`${stateCode}: civil/criminal count exceeds total`);
        continue;
      }
      if (civilRaw === null) civilPending = remainder;
      else criminalPending = remainder;
    }

    if (totalPending > 0 && civilRaw === null && criminalRaw === null) {
      const prevCivilShare =
        prev && prev.totalPending > 0
          ? prev.civilPending / prev.totalPending
          : 0.28;
      civilPending = Math.round(totalPending * prevCivilShare);
      criminalPending = totalPending - civilPending;
    } else if (
      civilRaw !== null &&
      criminalRaw !== null &&
      civilPending + criminalPending !== totalPending
    ) {
      totalPending = civilPending + criminalPending;
    }

    if (totalPending <= 0) continue;

    const rawDate = pickField(rec, ["as_of_date", "date", "year", "updated_on"]);
    const asOfDate = parseDateInput(rawDate) ?? defaultAsOf;

    const ages = distributeAgesFromShares(totalPending, prev);
    const parsed = NormalizedPendencyRowSchema.safeParse({
      stateCode,
      asOfDate,
      totalPending,
      civilPending,
      criminalPending,
      ...ages,
      institutedLastMonth:
        prev?.institutedLastMonth ?? Math.round(totalPending * 0.025),
      disposedLastMonth:
        prev?.disposedLastMonth ?? Math.round(totalPending * 0.024),
    });

    if (!parsed.success) {
      warnings.push(`Validation failed for ${stateCode}`);
      continue;
    }

    await prisma.pendencySnapshot.upsert({
      where: {
        stateCode_asOfDate_source: {
          stateCode: parsed.data.stateCode,
          asOfDate: parsed.data.asOfDate,
          source: "data_gov_in",
        },
      },
      update: {
        ...parsed.data,
        ingestionRunId,
      },
      create: {
        ...parsed.data,
        source: "data_gov_in",
        ingestionRunId,
      },
    });
    upserted += 1;
  }

  return {
    status: upserted > 0 ? (warnings.length > 0 ? "PARTIAL" : "SUCCESS") : "PARTIAL",
    recordsProcessed: allRecords.length,
    recordsUpserted: upserted,
    message:
      upserted > 0
        ? `Synced ${upserted} state/UT snapshots (${defaultAsOf.toISOString().slice(0, 10)}) from data.gov.in${datasetTitle ? `: "${datasetTitle}"` : ` resource ${resourceId}`}.`
        : `Fetched ${allRecords.length} records from data.gov.in but matched 0 state rows.`,
    warnings,
  };
}
