import { NextResponse } from "next/server";
import { getPipelineData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPipelineData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/pipeline/runs] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch ingestion runs." },
      { status: 500 }
    );
  }
}
