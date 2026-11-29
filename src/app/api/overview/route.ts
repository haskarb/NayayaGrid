import { NextResponse } from "next/server";
import { getOverviewData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getOverviewData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/overview] error:", err);
    return NextResponse.json(
      { error: "Failed to load judicial pendency overview." },
      { status: 500 }
    );
  }
}
