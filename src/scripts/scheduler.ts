import "dotenv/config";
import cron from "node-cron";
import { runIngestion } from "../lib/ingestion/runner";

const schedule = process.env.SYNC_CRON_SCHEDULE || "0 6 * * *";

if (!cron.validate(schedule)) {
  console.error(`[scheduler] Invalid cron expression: "${schedule}"`);
  process.exit(1);
}

console.log(
  `[scheduler] NyayaGrid ingestion daemon started. Schedule="${schedule}" (Asia/Kolkata).`
);

cron.schedule(
  schedule,
  async () => {
    const timestamp = new Date().toISOString();
    console.log(`[scheduler] Triggering scheduled sync at ${timestamp}`);
    try {
      const ogd = await runIngestion("data_gov_in", { triggeredBy: "cron" });
      console.log(
        `[scheduler] data_gov_in -> ${ogd.run.status}: ${ogd.run.message}`
      );
    } catch (err) {
      console.error("[scheduler] Sync error:", err);
    }
  },
  {
    timezone: "Asia/Kolkata",
  }
);
