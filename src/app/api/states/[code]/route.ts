import { NextResponse } from "next/server";
import { getStateDetailData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const data = await getStateDetailData(code);
    if (!data) {
      return NextResponse.json(
        { error: `State/UT "${code}" not found.` },
        { status: 404 }
      );
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/states/[code]] error:", err);
    return NextResponse.json(
      { error: "Failed to load state pendency detail." },
      { status: 500 }
    );
  }
}
