import { z } from "zod";

export type IngestionSource =
  | "data_gov_in"
  | "njdg_public"
  | "csv_upload"
  | "stages_upload"
  | "delay_reasons_upload"
  | "njdg_baseline";
export type IngestionTrigger = "seed" | "manual" | "cron" | "upload";
export type IngestionStatus = "RUNNING" | "SUCCESS" | "PARTIAL" | "FAILED" | "BLOCKED";

export const NormalizedPendencyRowSchema = z.object({
  stateCode: z.string().length(2),
  asOfDate: z.date(),
  totalPending: z.number().int().nonnegative(),
  civilPending: z.number().int().nonnegative(),
  criminalPending: z.number().int().nonnegative(),
  ageUnder1Yr: z.number().int().nonnegative(),
  age1To3Yrs: z.number().int().nonnegative(),
  age3To5Yrs: z.number().int().nonnegative(),
  age5To10Yrs: z.number().int().nonnegative(),
  ageOver10Yrs: z.number().int().nonnegative(),
  institutedLastMonth: z.number().int().nonnegative(),
  disposedLastMonth: z.number().int().nonnegative(),
});

export type NormalizedPendencyRow = z.infer<typeof NormalizedPendencyRowSchema>;

export interface AdapterOutcome {
  status: Exclude<IngestionStatus, "RUNNING">;
  recordsProcessed: number;
  recordsUpserted: number;
  message: string;
  warnings?: string[];
}
