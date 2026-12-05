import { NextResponse } from "next/server";
import { getBottlenecksData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const state = url.searchParams.get("state") || undefined;
    const data = await getBottlenecksData(state);
    if (state && !data.selectedState) {
      return NextResponse.json(
        { error: `State/UT "${state}" not found.` },
        { status: 404 }
      );
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/stages] error:", err);
    return NextResponse.json(
      { error: "Failed to load stage and delay-reason analytics." },
      { status: 500 }
    );
  }
}
