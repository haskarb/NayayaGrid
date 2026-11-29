import { NextResponse } from "next/server";
import { z } from "zod";
import { runIngestion } from "@/lib/ingestion/runner";

const JsonUploadSchema = z.object({
  format: z.enum(["csv", "json"]).default("csv"),
  content: z.string().min(1),
  asOfDate: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const asOfDate = formData.get("asOfDate");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Missing file field in multipart form-data." },
          { status: 400 }
        );
      }

      const content = await file.text();
      const format = file.name.toLowerCase().endsWith(".json") ? "json" : "csv";

      const result = await runIngestion("csv_upload", {
        triggeredBy: "upload",
        upload: {
          format,
          content,
          defaultAsOfDate:
            typeof asOfDate === "string" && asOfDate ? asOfDate : undefined,
        },
      });

      return NextResponse.json(result);
    }

    const body = await req.json().catch(() => null);
    const parsed = JsonUploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload payload. Provide { format, content }." },
        { status: 400 }
      );
    }

    const result = await runIngestion("csv_upload", {
      triggeredBy: "upload",
      upload: {
        format: parsed.data.format,
        content: parsed.data.content,
        defaultAsOfDate: parsed.data.asOfDate,
      },
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[POST /api/pipeline/upload] error:", err);
    return NextResponse.json(
      { error: "Failed to process snapshot upload." },
      { status: 500 }
    );
  }
}
