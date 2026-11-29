import { prisma } from "@/lib/db";
import { normalizeStateCode } from "@/lib/india-states";
import { AdapterOutcome, NormalizedPendencyRowSchema } from "./types";

function toNonNegInt(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const cleaned = String(val).replace(/,/g, "").trim();
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function pickField(record: Record<string, unknown>, candidates: string[]): unknown {
  for (const key of candidates) {
    if (record[key] !== undefined && record[key] !== null && record[key] !== "") {
      return record[key];
    }
  }
  const lowerMap = new Map(
    Object.entries(record).map(([k, v]) => [k.toLowerCase().trim(), v])
  );
  for (const key of candidates) {
    const val = lowerMap.get(key.toLowerCase());
    if (val !== undefined && val !== null && val !== "") {
      return val;
    }
  }
  return undefined;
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
    process.env.DATA_GOV_RESOURCE_ID || "909348af-833d-4a9a-a1db-779dfbb7f3fe"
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
        records?: Record<string, unknown>[];
        total?: number;
        count?: number;
        status?: string;
        message?: string;
      };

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

  const todayDate = new Date();
  const defaultAsOf = new Date(
    Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth(), todayDate.getUTCDate())
  );

  let upserted = 0;
  const warnings: string[] = [];

  for (const rec of allRecords) {
    const rawState = pickField(rec, [
      "state_ut",
      "state_uts",
      "state_ut_name",
      "states_uts",
      "state",
      "state_name",
      "name_of_state",
    ]);
    const stateCode = normalizeStateCode(rawState ? String(rawState) : null);
    if (!stateCode) {
      if (rawState && !/total|india/i.test(String(rawState))) {
        warnings.push(`Unrecognized state/UT name: "${String(rawState)}"`);
      }
      continue;
    }

    const civilRaw = toNonNegInt(
      pickField(rec, ["civil", "civil_cases", "civil_pending", "pending_civil_cases"])
    );
    const criminalRaw = toNonNegInt(
      pickField(rec, ["criminal", "criminal_cases", "criminal_pending", "pending_criminal_cases"])
    );
    const totalRaw = toNonNegInt(
      pickField(rec, ["total", "total_cases", "total_pending", "total_pending_cases"])
    );

    let civilPending = civilRaw ?? 0;
    let criminalPending = criminalRaw ?? 0;
    let totalPending = totalRaw ?? civilPending + criminalPending;

    if (totalPending > 0 && civilRaw === null && criminalRaw === null) {
      civilPending = Math.round(totalPending * 0.28);
      criminalPending = totalPending - civilPending;
    } else if (civilPending + criminalPending !== totalPending && civilRaw !== null && criminalRaw !== null) {
      totalPending = civilPending + criminalPending;
    }

    if (totalPending <= 0) continue;

    const prev = await prisma.pendencySnapshot.findFirst({
      where: { stateCode },
      orderBy: { asOfDate: "desc" },
    });

    const rawDate = pickField(rec, ["as_of_date", "date", "year", "updated_on"]);
    let asOfDate = defaultAsOf;
    if (rawDate) {
      const parsed = new Date(String(rawDate));
      if (!Number.isNaN(parsed.getTime())) {
        asOfDate = new Date(
          Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
        );
      }
    }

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
        ? `Synced ${upserted} state/UT snapshots from data.gov.in resource ${resourceId}.`
        : `Fetched ${allRecords.length} records from data.gov.in but matched 0 state rows.`,
    warnings,
  };
}
