import { NextResponse } from "next/server";

const PENDENCY_TEMPLATE_CSV = [
  "state,as_of_date,civil_pending,criminal_pending,total_pending,age_under_1_yr,age_1_to_3_yrs,age_3_to_5_yrs,age_5_to_10_yrs,age_over_10_yrs,instituted_last_month,disposed_last_month",
  "Sikkim,2026-01-31,1390,2490,3880,1746,1125,582,310,117,132,136",
  "Maharashtra,2026-01-31,1815000,4045000,5860000,1582200,1465000,1113400,1054800,644600,152000,147500",
].join("\n");

const STAGES_TEMPLATE_CSV = [
  "state,as_of_date,case_type,stage,count",
  "Sikkim,2026-01-31,CRIMINAL,SUMMONS_APPEARANCE,640",
  "Sikkim,2026-01-31,CRIMINAL,CHARGES_ISSUES,410",
  "Sikkim,2026-01-31,CRIMINAL,EVIDENCE,980",
  "Sikkim,2026-01-31,CRIMINAL,ARGUMENTS,270",
  "Sikkim,2026-01-31,CRIMINAL,JUDGMENT_EXECUTION,190",
  "Sikkim,2026-01-31,CIVIL,SUMMONS_APPEARANCE,330",
  "Sikkim,2026-01-31,CIVIL,CHARGES_ISSUES,190",
  "Sikkim,2026-01-31,CIVIL,EVIDENCE,510",
  "Sikkim,2026-01-31,CIVIL,ARGUMENTS,220",
  "Sikkim,2026-01-31,CIVIL,JUDGMENT_EXECUTION,140",
].join("\n");

const DELAY_REASONS_TEMPLATE_CSV = [
  "state,as_of_date,reason,count",
  "Sikkim,2026-01-31,COUNSEL_NOT_AVAILABLE,520",
  "Sikkim,2026-01-31,ACCUSED_ABSCONDING,260",
  "Sikkim,2026-01-31,WITNESS_MISSING,210",
  "Sikkim,2026-01-31,STAYED_BY_COURT,185",
  "Sikkim,2026-01-31,AWAITING_DOCUMENTS,120",
  "Sikkim,2026-01-31,PARTIES_NOT_INTERESTED,90",
  "Sikkim,2026-01-31,OTHER_PROCEDURAL,70",
].join("\n");

export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") || "pendency";

  if (type === "stages") {
    return new NextResponse(STAGES_TEMPLATE_CSV, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="njdg-stages-template.csv"',
      },
    });
  }

  if (type === "delay_reasons") {
    return new NextResponse(DELAY_REASONS_TEMPLATE_CSV, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="njdg-delay-reasons-template.csv"',
      },
    });
  }

  return new NextResponse(PENDENCY_TEMPLATE_CSV, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="njdg-pendency-template.csv"',
    },
  });
}
