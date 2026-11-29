import "dotenv/config";
import { prisma } from "../lib/db";
import { runIngestion } from "../lib/ingestion/runner";

async function main() {
  const args = process.argv.slice(2);
  const sourceArg =
    args.find((a) => a.startsWith("--source="))?.split("=")[1] ?? "all";

  const sources: ("data_gov_in" | "njdg_public")[] =
    sourceArg === "all"
      ? ["data_gov_in", "njdg_public"]
      : sourceArg === "njdg_public"
        ? ["njdg_public"]
        : ["data_gov_in"];

  for (const source of sources) {
    console.log(`[sync] Running ${source} ingestion...`);
    const { run } = await runIngestion(source, { triggeredBy: "manual" });
    console.log(
      `[sync] ${source} -> ${run.status} (processed=${run.recordsProcessed}, upserted=${run.recordsUpserted}): ${run.message}`
    );
  }
}

main()
  .catch((err) => {
    console.error("[sync] Fatal error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
