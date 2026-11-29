import { prisma } from "./db";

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

export async function getOverviewData(): Promise<OverviewResponse> {
  const [stateRows, hcRows, latestRun] = await Promise.all([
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
  ]);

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

  return {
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
}

export async function getStateDetailData(
  rawCode: string
): Promise<StateDetailResponse | null> {
  const code = rawCode.trim().toUpperCase();
  const overview = await getOverviewData();
  const stateItem = overview.states.find((s) => s.code === code);
  if (!stateItem) return null;

  const stateRecord = await prisma.stateUT.findUnique({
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
  });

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
        "909348af-833d-4a9a-a1db-779dfbb7f3fe",
      cronSchedule: process.env.SYNC_CRON_SCHEDULE || "0 6 * * *",
    },
  };
}
