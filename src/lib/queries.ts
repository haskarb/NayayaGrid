import { prisma } from "./db";
import {
  DELAY_DEF_MAP,
  DELAY_REASON_DEFS,
  DelayReasonKey,
  ESTIMATED_SOURCES,
  STAGE_DEF_MAP,
  STAGE_DEFS,
  StageKey,
} from "./stages";

export interface StateOverviewItem {
  code: string;
  name: string;
  geoName: string;
  type: "STATE" | "UT";
  region: string;
  highCourtCode: string;
  highCourtName: string;
  population2024: number;
  sanctionedJudges: number;
  workingJudges: number;
  asOfDate: string;
  source: string;
  totalPending: number;
  civilPending: number;
  criminalPending: number;
  ageUnder1Yr: number;
  age1To3Yrs: number;
  age3To5Yrs: number;
  age5To10Yrs: number;
  ageOver10Yrs: number;
  institutedLastMonth: number;
  disposedLastMonth: number;
  casesPerMillion: number;
  casesPerJudge: number;
  vacancyPct: number;
  criminalPct: number;
  over5YrPct: number;
  over10YrPct: number;
  clearanceRatePct: number;
  yoyChangePct: number;
  evidencePct: number;
  summonsPct: number;
  topStage: string | null;
  stageEstimated: boolean;
  rankByTotal: number;
}

export interface NationalTrendPoint {
  date: string;
  label: string;
  totalPending: number;
  civilPending: number;
  criminalPending: number;
}

export interface OverviewResponse {
  summary: {
    totalDistrictPending: number;
    totalCivilPending: number;
    totalCriminalPending: number;
    totalHighCourtPending: number;
    supremeCourtPending: number;
    combinedNationalPending: number;
    over5YrPending: number;
    over5YrPct: number;
    over10YrPct: number;
    totalSanctionedJudges: number;
    totalWorkingJudges: number;
    nationalVacancyPct: number;
    avgCasesPerJudge: number;
    hcSanctionedJudges: number;
    hcWorkingJudges: number;
    hcVacancyPct: number;
    asOfDate: string;
    primarySource: string;
    statesCount: number;
    highCourtsCount: number;
  };
  states: StateOverviewItem[];
  nationalTrend: NationalTrendPoint[];
  latestRun: {
    id: number;
    source: string;
    status: string;
    triggeredBy: string;
    recordsProcessed: number;
    recordsUpserted: number;
    message: string | null;
    startedAt: string;
    finishedAt: string | null;
  } | null;
  supremeCourtReference: {
    totalPending: number;
    asOf: string;
    note: string;
  };
}

export const SUPREME_COURT_REFERENCE = {
  totalPending: 90240,
  asOf: "2025-12-31",
  note: "NJDG / Supreme Court of India public monthly pendency benchmark",
};

function dedupeSnapshotsByDate<
  T extends { asOfDate: Date; id: number }
>(snapshots: T[]): T[] {
  const byDay = new Map<string, T>();
  for (const snap of snapshots) {
    const key = snap.asOfDate.toISOString().slice(0, 10);
    const existing = byDay.get(key);
    if (!existing || snap.id > existing.id) {
      byDay.set(key, snap);
    }
  }
  return Array.from(byDay.values()).sort(
    (a, b) => b.asOfDate.getTime() - a.asOfDate.getTime()
  );
}

/**
 * Keeps one complete snapshot per state: the rows on its latest asOfDate, from the
 * most recently added source on that date. Rows must be ordered by id descending.
 */
export function onePerStateSource<T extends { stateCode: string; source: string }>(
  rows: T[]
): T[] {
  const sourceByState = new Map<string, string>();
  return rows.filter((row) => {
    const source = sourceByState.get(row.stateCode);
    if (source === undefined) sourceByState.set(row.stateCode, row.source);
    return source === undefined || source === row.source;
  });
}

async function getLatestStageRows() {
  const latest = await prisma.stagePendencySnapshot.groupBy({
    by: ["stateCode"],
    _max: { asOfDate: true },
  });
  const pairs = latest.flatMap((g) =>
    g._max.asOfDate ? [{ stateCode: g.stateCode, asOfDate: g._max.asOfDate }] : []
  );
  if (pairs.length === 0) return [];
  return onePerStateSource(
    await prisma.stagePendencySnapshot.findMany({
      where: { OR: pairs },
      orderBy: { id: "desc" },
    })
  );
}

async function getLatestDelayRows(stateCode?: string) {
  const latest = await prisma.delayReasonSnapshot.groupBy({
    by: ["stateCode"],
    where: stateCode ? { stateCode } : undefined,
    _max: { asOfDate: true },
  });
  const pairs = latest.flatMap((g) =>
    g._max.asOfDate ? [{ stateCode: g.stateCode, asOfDate: g._max.asOfDate }] : []
  );
  if (pairs.length === 0) return [];
  return onePerStateSource(
    await prisma.delayReasonSnapshot.findMany({
      where: { OR: pairs },
      orderBy: { id: "desc" },
    })
  );
}

export async function getOverviewData(): Promise<OverviewResponse> {
  return (await loadOverview()).overview;
}

async function loadOverview() {
  const [stateRows, hcRows, latestRun, stageRows] = await Promise.all([
    prisma.stateUT.findMany({
      include: {
        highCourt: true,
        snapshots: {
          orderBy: [{ asOfDate: "desc" }, { id: "desc" }],
        },
      },
    }),
    prisma.highCourt.findMany({
      include: {
        snapshots: {
          orderBy: [{ asOfDate: "desc" }, { id: "desc" }],
          take: 1,
        },
      },
    }),
    prisma.ingestionRun.findFirst({
      orderBy: { id: "desc" },
    }),
    getLatestStageRows(),
  ]);

  const stageByState = new Map<string, Map<string, number>>();
  const estimatedStageStates = new Set<string>();
  for (const row of stageRows) {
    if (ESTIMATED_SOURCES.has(row.source)) estimatedStageStates.add(row.stateCode);
    const map = stageByState.get(row.stateCode) ?? new Map<string, number>();
    map.set(row.stage, (map.get(row.stage) ?? 0) + row.count);
    stageByState.set(row.stateCode, map);
  }

  const trendAccumulator = new Map<
    string,
    { date: string; totalPending: number; civilPending: number; criminalPending: number }
  >();

  const rawItems: Omit<StateOverviewItem, "rankByTotal">[] = [];

  for (const st of stateRows) {
    const deduped = dedupeSnapshotsByDate(st.snapshots);
    if (deduped.length === 0) continue;

    for (const snap of deduped) {
      const dateStr = snap.asOfDate.toISOString().slice(0, 10);
      const bucket = trendAccumulator.get(dateStr) ?? {
        date: dateStr,
        totalPending: 0,
        civilPending: 0,
        criminalPending: 0,
      };
      bucket.totalPending += snap.totalPending;
      bucket.civilPending += snap.civilPending;
      bucket.criminalPending += snap.criminalPending;
      trendAccumulator.set(dateStr, bucket);
    }

    const latest = deduped[0];
    // Find comparison snapshot ~1 year earlier (or second-most-recent)
    const targetMs = latest.asOfDate.getTime() - 270 * 86400 * 1000;
    const prev =
      deduped.find((s) => s.asOfDate.getTime() <= targetMs) ??
      deduped[1] ??
      null;

    const yoyChangePct =
      prev && prev.totalPending > 0
        ? ((latest.totalPending - prev.totalPending) / prev.totalPending) * 100
        : 0;

    const casesPerMillion =
      st.population2024 > 0
        ? Math.round((latest.totalPending / st.population2024) * 1_000_000)
        : 0;
    const casesPerJudge =
      st.workingJudges > 0
        ? Math.round(latest.totalPending / st.workingJudges)
        : 0;
    const vacancyPct =
      st.sanctionedJudges > 0
        ? ((st.sanctionedJudges - st.workingJudges) / st.sanctionedJudges) * 100
        : 0;
    const criminalPct =
      latest.totalPending > 0
        ? (latest.criminalPending / latest.totalPending) * 100
        : 0;
    const over5YrPct =
      latest.totalPending > 0
        ? ((latest.age5To10Yrs + latest.ageOver10Yrs) / latest.totalPending) * 100
        : 0;
    const over10YrPct =
      latest.totalPending > 0
        ? (latest.ageOver10Yrs / latest.totalPending) * 100
        : 0;
    const clearanceRatePct =
      latest.institutedLastMonth > 0
        ? (latest.disposedLastMonth / latest.institutedLastMonth) * 100
        : 100;

    const stStages = stageByState.get(st.code);
    let stageSum = 0;
    let maxStageKey: StageKey = "EVIDENCE";
    let maxStageCount = -1;
    if (stStages) {
      for (const def of STAGE_DEFS) {
        const cnt = stStages.get(def.key) ?? 0;
        stageSum += cnt;
        if (cnt > maxStageCount) {
          maxStageCount = cnt;
          maxStageKey = def.key;
        }
      }
    }
    const evidenceCount = stStages?.get("EVIDENCE") ?? 0;
    const summonsCount = stStages?.get("SUMMONS_APPEARANCE") ?? 0;
    const evidencePct = stageSum > 0 ? (evidenceCount / stageSum) * 100 : 0;
    const summonsPct = stageSum > 0 ? (summonsCount / stageSum) * 100 : 0;

    rawItems.push({
      code: st.code,
      name: st.name,
      geoName: st.geoName,
      type: st.type === "UT" ? "UT" : "STATE",
      region: st.region,
      highCourtCode: st.highCourtCode,
      highCourtName: st.highCourt.name,
      population2024: st.population2024,
      sanctionedJudges: st.sanctionedJudges,
      workingJudges: st.workingJudges,
      asOfDate: latest.asOfDate.toISOString().slice(0, 10),
      source: latest.source,
      totalPending: latest.totalPending,
      civilPending: latest.civilPending,
      criminalPending: latest.criminalPending,
      ageUnder1Yr: latest.ageUnder1Yr,
      age1To3Yrs: latest.age1To3Yrs,
      age3To5Yrs: latest.age3To5Yrs,
      age5To10Yrs: latest.age5To10Yrs,
      ageOver10Yrs: latest.ageOver10Yrs,
      institutedLastMonth: latest.institutedLastMonth,
      disposedLastMonth: latest.disposedLastMonth,
      casesPerMillion,
      casesPerJudge,
      vacancyPct: Number(vacancyPct.toFixed(1)),
      criminalPct: Number(criminalPct.toFixed(1)),
      over5YrPct: Number(over5YrPct.toFixed(1)),
      over10YrPct: Number(over10YrPct.toFixed(1)),
      clearanceRatePct: Number(clearanceRatePct.toFixed(1)),
      yoyChangePct: Number(yoyChangePct.toFixed(1)),
      evidencePct: Number(evidencePct.toFixed(1)),
      summonsPct: Number(summonsPct.toFixed(1)),
      stageEstimated: estimatedStageStates.has(st.code),
      topStage:
        stageSum > 0 ? STAGE_DEF_MAP.get(maxStageKey)?.shortLabel ?? null : null,
    });
  }

  rawItems.sort((a, b) => b.totalPending - a.totalPending);
  const states: StateOverviewItem[] = rawItems.map((item, idx) => ({
    ...item,
    rankByTotal: idx + 1,
  }));

  const totalDistrictPending = states.reduce((s, x) => s + x.totalPending, 0);
  const totalCivilPending = states.reduce((s, x) => s + x.civilPending, 0);
  const totalCriminalPending = states.reduce((s, x) => s + x.criminalPending, 0);
  const over5YrPending = states.reduce(
    (s, x) => s + x.age5To10Yrs + x.ageOver10Yrs,
    0
  );
  const over10YrPending = states.reduce((s, x) => s + x.ageOver10Yrs, 0);
  const totalSanctionedJudges = states.reduce((s, x) => s + x.sanctionedJudges, 0);
  const totalWorkingJudges = states.reduce((s, x) => s + x.workingJudges, 0);

  const totalHighCourtPending = hcRows.reduce(
    (s, hc) => s + (hc.snapshots[0]?.totalPending ?? 0),
    0
  );
  const hcSanctionedJudges = hcRows.reduce((s, hc) => s + hc.sanctionedJudges, 0);
  const hcWorkingJudges = hcRows.reduce((s, hc) => s + hc.workingJudges, 0);

  const latestAsOfDate =
    states.reduce(
      (max, st) => (st.asOfDate > max ? st.asOfDate : max),
      "2025-12-31"
    ) || "2025-12-31";

  const nationalTrend: NationalTrendPoint[] = Array.from(
    trendAccumulator.values()
  )
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((pt) => pt.totalPending > totalDistrictPending * 0.5)
    .map((pt) => {
      const d = new Date(`${pt.date}T00:00:00Z`);
      const label = d.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      });
      return {
        ...pt,
        label,
      };
    });

  const overview: OverviewResponse = {
    summary: {
      totalDistrictPending,
      totalCivilPending,
      totalCriminalPending,
      totalHighCourtPending,
      supremeCourtPending: SUPREME_COURT_REFERENCE.totalPending,
      combinedNationalPending:
        totalDistrictPending +
        totalHighCourtPending +
        SUPREME_COURT_REFERENCE.totalPending,
      over5YrPending,
      over5YrPct:
        totalDistrictPending > 0
          ? Number(((over5YrPending / totalDistrictPending) * 100).toFixed(1))
          : 0,
      over10YrPct:
        totalDistrictPending > 0
          ? Number(((over10YrPending / totalDistrictPending) * 100).toFixed(1))
          : 0,
      totalSanctionedJudges,
      totalWorkingJudges,
      nationalVacancyPct:
        totalSanctionedJudges > 0
          ? Number(
              (
                ((totalSanctionedJudges - totalWorkingJudges) /
                  totalSanctionedJudges) *
                100
              ).toFixed(1)
            )
          : 0,
      avgCasesPerJudge:
        totalWorkingJudges > 0
          ? Math.round(totalDistrictPending / totalWorkingJudges)
          : 0,
      hcSanctionedJudges,
      hcWorkingJudges,
      hcVacancyPct:
        hcSanctionedJudges > 0
          ? Number(
              (
                ((hcSanctionedJudges - hcWorkingJudges) / hcSanctionedJudges) *
                100
              ).toFixed(1)
            )
          : 0,
      asOfDate: latestAsOfDate,
      primarySource: states[0]?.source ?? "njdg_baseline",
      statesCount: states.length,
      highCourtsCount: hcRows.length,
    },
    states,
    nationalTrend,
    latestRun: latestRun
      ? {
          id: latestRun.id,
          source: latestRun.source,
          status: latestRun.status,
          triggeredBy: latestRun.triggeredBy,
          recordsProcessed: latestRun.recordsProcessed,
          recordsUpserted: latestRun.recordsUpserted,
          message: latestRun.message,
          startedAt: latestRun.startedAt.toISOString(),
          finishedAt: latestRun.finishedAt
            ? latestRun.finishedAt.toISOString()
            : null,
        }
      : null,
    supremeCourtReference: SUPREME_COURT_REFERENCE,
  };
  return { overview, stageRows };
}

export interface StateDetailResponse {
  state: StateOverviewItem;
  history: {
    asOfDate: string;
    label: string;
    totalPending: number;
    civilPending: number;
    criminalPending: number;
    ageUnder1Yr: number;
    age1To3Yrs: number;
    age3To5Yrs: number;
    age5To10Yrs: number;
    ageOver10Yrs: number;
    institutedLastMonth: number;
    disposedLastMonth: number;
    source: string;
  }[];
  ageBuckets: {
    bucket: string;
    count: number;
    pct: number;
    isAged: boolean;
  }[];
  highCourt: {
    code: string;
    name: string;
    principalSeat: string;
    jurisdiction: string;
    sanctionedJudges: number;
    workingJudges: number;
    vacancyPct: number;
    totalPending: number;
    civilPending: number;
    criminalPending: number;
    ageOver5Yrs: number;
    ageOver10Yrs: number;
    casesPerJudge: number;
    asOfDate: string;
  } | null;
  nationalAverages: {
    casesPerMillion: number;
    casesPerJudge: number;
    vacancyPct: number;
    criminalPct: number;
    over5YrPct: number;
    clearanceRatePct: number;
  };
  stageBreakdown: {
    stage: StageKey;
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    civil: number;
    criminal: number;
    total: number;
    pct: number;
  }[];
  delayReasons: {
    reason: DelayReasonKey;
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    count: number;
    pctOfTagged: number;
  }[];
  taggedTotal: number;
  taggedCoveragePct: number;
  stageEstimated: boolean;
  delayEstimated: boolean;
}

export async function getStateDetailData(
  rawCode: string
): Promise<StateDetailResponse | null> {
  const code = rawCode.trim().toUpperCase();
  const { overview, stageRows: allStageRows } = await loadOverview();
  const stateItem = overview.states.find((s) => s.code === code);
  if (!stateItem) return null;

  const stageRows = allStageRows.filter((row) => row.stateCode === code);
  const [stateRecord, delayRows] = await Promise.all([
    prisma.stateUT.findUnique({
      where: { code },
      include: {
        snapshots: {
          orderBy: [{ asOfDate: "asc" }, { id: "asc" }],
        },
        highCourt: {
          include: {
            snapshots: {
              orderBy: [{ asOfDate: "desc" }, { id: "desc" }],
              take: 1,
            },
          },
        },
      },
    }),
    getLatestDelayRows(code),
  ]);

  if (!stateRecord) return null;

  const dedupedAsc = dedupeSnapshotsByDate(stateRecord.snapshots).sort(
    (a, b) => a.asOfDate.getTime() - b.asOfDate.getTime()
  );

  const history = dedupedAsc.map((snap) => {
    const dateStr = snap.asOfDate.toISOString().slice(0, 10);
    return {
      asOfDate: dateStr,
      label: snap.asOfDate.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }),
      totalPending: snap.totalPending,
      civilPending: snap.civilPending,
      criminalPending: snap.criminalPending,
      ageUnder1Yr: snap.ageUnder1Yr,
      age1To3Yrs: snap.age1To3Yrs,
      age3To5Yrs: snap.age3To5Yrs,
      age5To10Yrs: snap.age5To10Yrs,
      ageOver10Yrs: snap.ageOver10Yrs,
      institutedLastMonth: snap.institutedLastMonth,
      disposedLastMonth: snap.disposedLastMonth,
      source: snap.source,
    };
  });

  const denom = Math.max(1, stateItem.totalPending);
  const ageBuckets = [
    {
      bucket: "< 1 Year",
      count: stateItem.ageUnder1Yr,
      pct: Number(((stateItem.ageUnder1Yr / denom) * 100).toFixed(1)),
      isAged: false,
    },
    {
      bucket: "1–3 Years",
      count: stateItem.age1To3Yrs,
      pct: Number(((stateItem.age1To3Yrs / denom) * 100).toFixed(1)),
      isAged: false,
    },
    {
      bucket: "3–5 Years",
      count: stateItem.age3To5Yrs,
      pct: Number(((stateItem.age3To5Yrs / denom) * 100).toFixed(1)),
      isAged: false,
    },
    {
      bucket: "5–10 Years",
      count: stateItem.age5To10Yrs,
      pct: Number(((stateItem.age5To10Yrs / denom) * 100).toFixed(1)),
      isAged: true,
    },
    {
      bucket: "10+ Years",
      count: stateItem.ageOver10Yrs,
      pct: Number(((stateItem.ageOver10Yrs / denom) * 100).toFixed(1)),
      isAged: true,
    },
  ];

  const hc = stateRecord.highCourt;
  const hcSnap = hc.snapshots[0];

  const totalPop = overview.states.reduce((s, x) => s + x.population2024, 0);
  const totalInst = overview.states.reduce((s, x) => s + x.institutedLastMonth, 0);
  const totalDisp = overview.states.reduce((s, x) => s + x.disposedLastMonth, 0);

  const stageSlotMap = new Map<string, { civil: number; criminal: number }>();
  for (const row of stageRows) {
    const cur = stageSlotMap.get(row.stage) ?? { civil: 0, criminal: 0 };
    if (row.caseType === "CIVIL") cur.civil = row.count;
    else cur.criminal = row.count;
    stageSlotMap.set(row.stage, cur);
  }
  const stageGrandTotal = Array.from(stageSlotMap.values()).reduce(
    (s, x) => s + x.civil + x.criminal,
    0
  );
  const stageBreakdown = STAGE_DEFS.map((def) => {
    const c = stageSlotMap.get(def.key) ?? { civil: 0, criminal: 0 };
    const total = c.civil + c.criminal;
    return {
      stage: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      description: def.description,
      color: def.color,
      civil: c.civil,
      criminal: c.criminal,
      total,
      pct:
        stageGrandTotal > 0
          ? Number(((total / stageGrandTotal) * 100).toFixed(1))
          : 0,
    };
  });

  const delayMap = new Map<string, number>(
    delayRows.map((row) => [row.reason, row.count])
  );
  const taggedTotal = Array.from(delayMap.values()).reduce((s, x) => s + x, 0);
  const delayReasons = DELAY_REASON_DEFS.map((def) => {
    const count = delayMap.get(def.key) ?? 0;
    return {
      reason: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      description: def.description,
      color: def.color,
      count,
      pctOfTagged:
        taggedTotal > 0 ? Number(((count / taggedTotal) * 100).toFixed(1)) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const taggedCoveragePct =
    stateItem.totalPending > 0
      ? Number(((taggedTotal / stateItem.totalPending) * 100).toFixed(1))
      : 0;

  return {
    state: stateItem,
    history,
    ageBuckets,
    highCourt: hcSnap
      ? {
          code: hc.code,
          name: hc.name,
          principalSeat: hc.principalSeat,
          jurisdiction: hc.jurisdiction,
          sanctionedJudges: hc.sanctionedJudges,
          workingJudges: hc.workingJudges,
          vacancyPct:
            hc.sanctionedJudges > 0
              ? Number(
                  (
                    ((hc.sanctionedJudges - hc.workingJudges) /
                      hc.sanctionedJudges) *
                    100
                  ).toFixed(1)
                )
              : 0,
          totalPending: hcSnap.totalPending,
          civilPending: hcSnap.civilPending,
          criminalPending: hcSnap.criminalPending,
          ageOver5Yrs: hcSnap.ageOver5Yrs,
          ageOver10Yrs: hcSnap.ageOver10Yrs,
          casesPerJudge:
            hc.workingJudges > 0
              ? Math.round(hcSnap.totalPending / hc.workingJudges)
              : 0,
          asOfDate: hcSnap.asOfDate.toISOString().slice(0, 10),
        }
      : null,
    nationalAverages: {
      casesPerMillion:
        totalPop > 0
          ? Math.round(
              (overview.summary.totalDistrictPending / totalPop) * 1_000_000
            )
          : 0,
      casesPerJudge: overview.summary.avgCasesPerJudge,
      vacancyPct: overview.summary.nationalVacancyPct,
      criminalPct:
        overview.summary.totalDistrictPending > 0
          ? Number(
              (
                (overview.summary.totalCriminalPending /
                  overview.summary.totalDistrictPending) *
                100
              ).toFixed(1)
            )
          : 0,
      over5YrPct: overview.summary.over5YrPct,
      clearanceRatePct:
        totalInst > 0 ? Number(((totalDisp / totalInst) * 100).toFixed(1)) : 100,
    },
    stageBreakdown: stageGrandTotal > 0 ? stageBreakdown : [],
    delayReasons: taggedTotal > 0 ? delayReasons : [],
    taggedTotal,
    taggedCoveragePct,
    stageEstimated: stateItem.stageEstimated,
    delayEstimated: delayRows.some((row) => ESTIMATED_SOURCES.has(row.source)),
  };
}

export interface HighCourtItem {
  code: string;
  name: string;
  principalSeat: string;
  jurisdiction: string;
  sanctionedJudges: number;
  workingJudges: number;
  vacancyPct: number;
  totalPending: number;
  civilPending: number;
  criminalPending: number;
  ageOver5Yrs: number;
  ageOver10Yrs: number;
  over5YrPct: number;
  civilPct: number;
  casesPerJudge: number;
  asOfDate: string;
  coveredStates: { code: string; name: string }[];
}

export async function getHighCourtsData() {
  const hcs = await prisma.highCourt.findMany({
    include: {
      states: {
        select: { code: true, name: true },
        orderBy: { name: "asc" },
      },
      snapshots: {
        orderBy: [{ asOfDate: "desc" }, { id: "desc" }],
        take: 1,
      },
    },
  });

  const items: HighCourtItem[] = hcs
    .map((hc) => {
      const snap = hc.snapshots[0];
      const total = snap?.totalPending ?? 0;
      const civil = snap?.civilPending ?? 0;
      const criminal = snap?.criminalPending ?? 0;
      const over5 = snap?.ageOver5Yrs ?? 0;
      const over10 = snap?.ageOver10Yrs ?? 0;
      const vacancyPct =
        hc.sanctionedJudges > 0
          ? ((hc.sanctionedJudges - hc.workingJudges) / hc.sanctionedJudges) *
            100
          : 0;

      return {
        code: hc.code,
        name: hc.name,
        principalSeat: hc.principalSeat,
        jurisdiction: hc.jurisdiction,
        sanctionedJudges: hc.sanctionedJudges,
        workingJudges: hc.workingJudges,
        vacancyPct: Number(vacancyPct.toFixed(1)),
        totalPending: total,
        civilPending: civil,
        criminalPending: criminal,
        ageOver5Yrs: over5,
        ageOver10Yrs: over10,
        over5YrPct: total > 0 ? Number(((over5 / total) * 100).toFixed(1)) : 0,
        civilPct: total > 0 ? Number(((civil / total) * 100).toFixed(1)) : 0,
        casesPerJudge:
          hc.workingJudges > 0 ? Math.round(total / hc.workingJudges) : 0,
        asOfDate: snap ? snap.asOfDate.toISOString().slice(0, 10) : "2025-12-31",
        coveredStates: hc.states,
      };
    })
    .sort((a, b) => b.totalPending - a.totalPending);

  const totalPending = items.reduce((s, x) => s + x.totalPending, 0);
  const totalCivil = items.reduce((s, x) => s + x.civilPending, 0);
  const totalOver5 = items.reduce((s, x) => s + x.ageOver5Yrs, 0);
  const sanctioned = items.reduce((s, x) => s + x.sanctionedJudges, 0);
  const working = items.reduce((s, x) => s + x.workingJudges, 0);

  return {
    summary: {
      totalPending,
      totalCivil,
      totalCriminal: totalPending - totalCivil,
      over5YrPct:
        totalPending > 0
          ? Number(((totalOver5 / totalPending) * 100).toFixed(1))
          : 0,
      sanctionedJudges: sanctioned,
      workingJudges: working,
      vacancyPct:
        sanctioned > 0
          ? Number((((sanctioned - working) / sanctioned) * 100).toFixed(1))
          : 0,
      avgCasesPerJudge: working > 0 ? Math.round(totalPending / working) : 0,
    },
    highCourts: items,
    supremeCourtReference: SUPREME_COURT_REFERENCE,
  };
}

export async function getPipelineData() {
  const runs = await prisma.ingestionRun.findMany({
    orderBy: { id: "desc" },
    take: 30,
  });

  return {
    runs: runs.map((r) => ({
      id: r.id,
      source: r.source,
      status: r.status,
      triggeredBy: r.triggeredBy,
      recordsProcessed: r.recordsProcessed,
      recordsUpserted: r.recordsUpserted,
      message: r.message,
      startedAt: r.startedAt.toISOString(),
      finishedAt: r.finishedAt ? r.finishedAt.toISOString() : null,
    })),
    config: {
      dataGovConfigured: Boolean((process.env.DATA_GOV_API_KEY || "").trim()),
      resourceId:
        process.env.DATA_GOV_RESOURCE_ID ||
        "a1e98ec9-d564-4895-b074-e2ff293c8b70",
      cronSchedule: process.env.SYNC_CRON_SCHEDULE || "0 6 * * *",
    },
  };
}

export interface BottleneckStageItem {
  stage: StageKey;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  civil: number;
  criminal: number;
  total: number;
  pct: number;
  civilPctOfStage: number;
  criminalPctOfStage: number;
}

export interface BottleneckDelayItem {
  reason: DelayReasonKey;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  count: number;
  pctOfTagged: number;
}

export interface StateBottleneckRow {
  code: string;
  name: string;
  region: string;
  totalPending: number;
  summonsPct: number;
  chargesPct: number;
  evidencePct: number;
  argumentsPct: number;
  judgmentPct: number;
  primaryStageLabel: string | null;
  topDelayReasonLabel: string | null;
  stayedCount: number;
}

export interface BottlenecksResponse {
  selectedState: StateOverviewItem | null;
  statesList: { code: string; name: string; region: string }[];
  summary: {
    totalPending: number;
    civilPending: number;
    criminalPending: number;
    primaryStageLabel: string | null;
    primaryStagePct: number;
    topDelayReasonLabel: string | null;
    topDelayReasonPct: number;
    totalStayedCases: number;
    taggedTotal: number;
    taggedCoveragePct: number;
    asOfDate: string;
    stageAsOfDate: string | null;
    stageEstimated: boolean;
    delayEstimated: boolean;
  };
  stages: BottleneckStageItem[];
  delayReasons: BottleneckDelayItem[];
  stateMatrix: StateBottleneckRow[];
}

export async function getBottlenecksData(
  rawStateCode?: string
): Promise<BottlenecksResponse> {
  const filterCode = rawStateCode ? rawStateCode.trim().toUpperCase() : undefined;

  const [{ overview, stageRows }, delayRows] = await Promise.all([
    loadOverview(),
    getLatestDelayRows(),
  ]);

  const selectedState = filterCode
    ? overview.states.find((s) => s.code === filterCode) ?? null
    : null;

  const perStateStages = new Map<
    string,
    Map<StageKey, { civil: number; criminal: number }>
  >();
  let stageAsOfDate: string | null = null;

  for (const row of stageRows) {
    if (!filterCode || row.stateCode === filterCode) {
      const dStr = row.asOfDate.toISOString().slice(0, 10);
      if (!stageAsOfDate || dStr > stageAsOfDate) stageAsOfDate = dStr;
    }

    const stMap =
      perStateStages.get(row.stateCode) ??
      new Map<StageKey, { civil: number; criminal: number }>();
    const cur = stMap.get(row.stage as StageKey) ?? { civil: 0, criminal: 0 };
    if (row.caseType === "CIVIL") cur.civil = row.count;
    else cur.criminal = row.count;
    stMap.set(row.stage as StageKey, cur);
    perStateStages.set(row.stateCode, stMap);
  }

  const perStateDelays = new Map<string, Map<DelayReasonKey, number>>();
  for (const row of delayRows) {
    const dMap = perStateDelays.get(row.stateCode) ?? new Map<DelayReasonKey, number>();
    dMap.set(row.reason as DelayReasonKey, row.count);
    perStateDelays.set(row.stateCode, dMap);
  }

  const targetCodes = selectedState
    ? [selectedState.code]
    : overview.states.map((s) => s.code);

  const stageTotals = new Map<StageKey, { civil: number; criminal: number }>();
  for (const def of STAGE_DEFS) {
    stageTotals.set(def.key, { civil: 0, criminal: 0 });
  }
  const delayTotals = new Map<DelayReasonKey, number>();
  for (const def of DELAY_REASON_DEFS) {
    delayTotals.set(def.key, 0);
  }

  for (const code of targetCodes) {
    const stMap = perStateStages.get(code);
    if (stMap) {
      for (const def of STAGE_DEFS) {
        const c = stMap.get(def.key);
        if (c) {
          const agg = stageTotals.get(def.key)!;
          agg.civil += c.civil;
          agg.criminal += c.criminal;
        }
      }
    }
    const dMap = perStateDelays.get(code);
    if (dMap) {
      for (const def of DELAY_REASON_DEFS) {
        const cnt = dMap.get(def.key) ?? 0;
        delayTotals.set(def.key, (delayTotals.get(def.key) ?? 0) + cnt);
      }
    }
  }

  const grandStageTotal = Array.from(stageTotals.values()).reduce(
    (s, x) => s + x.civil + x.criminal,
    0
  );
  const totalCivil = Array.from(stageTotals.values()).reduce(
    (s, x) => s + x.civil,
    0
  );
  const totalCriminal = Array.from(stageTotals.values()).reduce(
    (s, x) => s + x.criminal,
    0
  );

  const stages: BottleneckStageItem[] = STAGE_DEFS.map((def) => {
    const agg = stageTotals.get(def.key) ?? { civil: 0, criminal: 0 };
    const total = agg.civil + agg.criminal;
    return {
      stage: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      description: def.description,
      color: def.color,
      civil: agg.civil,
      criminal: agg.criminal,
      total,
      pct:
        grandStageTotal > 0
          ? Number(((total / grandStageTotal) * 100).toFixed(1))
          : 0,
      civilPctOfStage:
        total > 0 ? Number(((agg.civil / total) * 100).toFixed(1)) : 0,
      criminalPctOfStage:
        total > 0 ? Number(((agg.criminal / total) * 100).toFixed(1)) : 0,
    };
  });

  const taggedTotal = Array.from(delayTotals.values()).reduce((s, x) => s + x, 0);
  const delayReasons: BottleneckDelayItem[] = DELAY_REASON_DEFS.map((def) => {
    const count = delayTotals.get(def.key) ?? 0;
    return {
      reason: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      description: def.description,
      color: def.color,
      count,
      pctOfTagged:
        taggedTotal > 0 ? Number(((count / taggedTotal) * 100).toFixed(1)) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const primaryStage = [...stages].sort((a, b) => b.total - a.total)[0];
  const topDelay = delayReasons[0];
  const totalPendingRef = selectedState
    ? selectedState.totalPending
    : overview.summary.totalDistrictPending;
  const totalStayedCases = delayTotals.get("STAYED_BY_COURT") ?? 0;

  const stateMatrix: StateBottleneckRow[] = overview.states.map((st) => {
    const stMap = perStateStages.get(st.code);
    const getTotal = (k: StageKey) => {
      const c = stMap?.get(k);
      return c ? c.civil + c.criminal : 0;
    };
    const sum = STAGE_DEFS.reduce((acc, d) => acc + getTotal(d.key), 0);
    const pct = (k: StageKey) =>
      sum > 0 ? Number(((getTotal(k) / sum) * 100).toFixed(1)) : 0;

    let bestStage: string | null = null;
    let bestStageVal = 0;
    for (const d of STAGE_DEFS) {
      const v = getTotal(d.key);
      if (v > bestStageVal) {
        bestStageVal = v;
        bestStage = d.shortLabel;
      }
    }

    const dMap = perStateDelays.get(st.code);
    let bestReason: string | null = null;
    let bestReasonVal = 0;
    for (const d of DELAY_REASON_DEFS) {
      const v = dMap?.get(d.key) ?? 0;
      if (v > bestReasonVal) {
        bestReasonVal = v;
        bestReason = d.shortLabel;
      }
    }

    return {
      code: st.code,
      name: st.name,
      region: st.region,
      totalPending: sum > 0 ? sum : st.totalPending,
      summonsPct: pct("SUMMONS_APPEARANCE"),
      chargesPct: pct("CHARGES_ISSUES"),
      evidencePct: pct("EVIDENCE"),
      argumentsPct: pct("ARGUMENTS"),
      judgmentPct: pct("JUDGMENT_EXECUTION"),
      primaryStageLabel: bestStage,
      topDelayReasonLabel: bestReason,
      stayedCount: dMap?.get("STAYED_BY_COURT") ?? 0,
    };
  });

  return {
    selectedState,
    statesList: overview.states
      .map((s) => ({ code: s.code, name: s.name, region: s.region }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    summary: {
      totalPending: totalPendingRef,
      civilPending: totalCivil,
      criminalPending: totalCriminal,
      primaryStageLabel: grandStageTotal > 0 ? primaryStage.label : null,
      primaryStagePct: primaryStage?.pct ?? 0,
      topDelayReasonLabel: taggedTotal > 0 ? topDelay.label : null,
      topDelayReasonPct: topDelay?.pctOfTagged ?? 0,
      totalStayedCases,
      taggedTotal,
      taggedCoveragePct:
        totalPendingRef > 0
          ? Number(((taggedTotal / totalPendingRef) * 100).toFixed(1))
          : 0,
      asOfDate: selectedState?.asOfDate ?? overview.summary.asOfDate,
      stageAsOfDate,
      stageEstimated: stageRows.some(
        (row) =>
          targetCodes.includes(row.stateCode) && ESTIMATED_SOURCES.has(row.source)
      ),
      delayEstimated: delayRows.some(
        (row) =>
          targetCodes.includes(row.stateCode) && ESTIMATED_SOURCES.has(row.source)
      ),
    },
    stages,
    delayReasons: taggedTotal > 0 ? delayReasons : [],
    stateMatrix,
  };
}
