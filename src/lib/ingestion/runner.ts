import { prisma } from "@/lib/db";
import { runCsvOrJsonAdapter, CsvUploadInput } from "./csvAdapter";
import { runDataGovAdapter } from "./dataGovAdapter";
import { runNjdgPublicCheck } from "./njdgAdapter";
import {
  runStagesOrDelayAdapter,
  StagesOrDelayUploadInput,
} from "./stagesCsvAdapter";
import { AdapterOutcome, IngestionSource, IngestionTrigger } from "./types";

export interface RunIngestionOptions {
  triggeredBy?: IngestionTrigger;
  upload?: CsvUploadInput;
  stagesUpload?: StagesOrDelayUploadInput;
}

export async function runIngestion(
  source: Exclude<IngestionSource, "njdg_baseline">,
  options: RunIngestionOptions = {}
) {
  const isUpload =
    source === "csv_upload" ||
    source === "stages_upload" ||
    source === "delay_reasons_upload";

  const triggeredBy: IngestionTrigger =
    options.triggeredBy ?? (isUpload ? "upload" : "manual");

  const run = await prisma.ingestionRun.create({
    data: {
      source,
      status: "RUNNING",
      triggeredBy,
      recordsProcessed: 0,
      recordsUpserted: 0,
      message: `Started ${source} ingestion...`,
    },
  });

  let outcome: AdapterOutcome;
  try {
    if (source === "data_gov_in") {
      outcome = await runDataGovAdapter(run.id);
    } else if (source === "njdg_public") {
      outcome = await runNjdgPublicCheck();
    } else if (source === "csv_upload" && options.upload) {
      outcome = await runCsvOrJsonAdapter(run.id, options.upload);
    } else if (
      (source === "stages_upload" || source === "delay_reasons_upload") &&
      options.stagesUpload
    ) {
      outcome = await runStagesOrDelayAdapter(run.id, options.stagesUpload);
    } else {
      outcome = {
        status: "FAILED",
        recordsProcessed: 0,
        recordsUpserted: 0,
        message: `Missing upload payload for ${source} ingestion.`,
      };
    }
  } catch (err) {
    outcome = {
      status: "FAILED",
      recordsProcessed: 0,
      recordsUpserted: 0,
      message: `Unexpected error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const updated = await prisma.ingestionRun.update({
    where: { id: run.id },
    data: {
      status: outcome.status,
      recordsProcessed: outcome.recordsProcessed,
      recordsUpserted: outcome.recordsUpserted,
      message: outcome.message,
      finishedAt: new Date(),
    },
  });

  return {
    run: updated,
    warnings: outcome.warnings ?? [],
  };
}
