import { NextResponse } from "next/server";

const TEMPLATE_CSV = [
  "state,as_of_date,civil_pending,criminal_pending,total_pending,age_under_1_yr,age_1_to_3_yrs,age_3_to_5_yrs,age_5_to_10_yrs,age_over_10_yrs,instituted_last_month,disposed_last_month",
  "Sikkim,2026-01-31,1390,2490,3880,1746,1125,582,310,117,132,136",
  "Maharashtra,2026-01-31,1815000,4045000,5860000,1582200,1465000,1113400,1054800,644600,152000,147500",
].join("\n");

export async function GET() {
  return new NextResponse(TEMPLATE_CSV, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="njdg-pendency-template.csv"',
    },
  });
}
