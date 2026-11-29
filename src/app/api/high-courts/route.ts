import { NextResponse } from "next/server";
import { getHighCourtsData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getHighCourtsData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/high-courts] error:", err);
    return NextResponse.json(
      { error: "Failed to load High Court pendency data." },
      { status: 500 }
    );
  }
}
