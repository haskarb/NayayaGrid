import { NextResponse } from "next/server";
import { z } from "zod";
import { runIngestion } from "@/lib/ingestion/runner";

const SyncBodySchema = z.object({
  source: z.enum(["data_gov_in", "njdg_public"]),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SyncBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid source. Expected "data_gov_in" or "njdg_public".' },
        { status: 400 }
      );
    }

    const result = await runIngestion(parsed.data.source, {
      triggeredBy: "manual",
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[POST /api/pipeline/sync] error:", err);
    return NextResponse.json(
      { error: "Failed to execute pipeline sync." },
      { status: 500 }
    );
  }
}
