import { AdapterOutcome } from "./types";

const NJDG_PORTAL_URL = "https://njdg.ecourts.gov.in/njdg_v3/";

export async function runNjdgPublicCheck(): Promise<AdapterOutcome> {
  try {
    const res = await fetch(NJDG_PORTAL_URL, {
      method: "GET",
      headers: {
        "User-Agent": "NyayaGrid-PublicResearchMonitor/1.0 (+https://njdg.ecourts.gov.in)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(12000),
    });

    const html = await res.text().catch(() => "");
    const lower = html.toLowerCase();

    const hasCaptchaOrGate =
      res.status === 403 ||
      res.status === 429 ||
      lower.includes("captcha") ||
      lower.includes("securimage") ||
      lower.includes("verify you are human") ||
      lower.includes("cloudflare") ||
      lower.includes("enter code");

    if (hasCaptchaOrGate) {
      return {
        status: "BLOCKED",
        recordsProcessed: 1,
        recordsUpserted: 0,
        message:
          "NJDG live portal (njdg.ecourts.gov.in) is protected by interactive session/CAPTCHA verification. Per ethical scraping guardrails, NyayaGrid does not bypass CAPTCHAs—please use the data.gov.in OGD API sync or import an exported NJDG CSV/JSON snapshot.",
      };
    }

    if (!res.ok) {
      return {
        status: "FAILED",
        recordsProcessed: 1,
        recordsUpserted: 0,
        message: `NJDG portal returned HTTP ${res.status}. Use data.gov.in OGD sync or CSV/JSON snapshot import.`,
      };
    }

    return {
      status: "BLOCKED",
      recordsProcessed: 1,
      recordsUpserted: 0,
      message:
        "NJDG v3 portal responded (HTTP 200), but state-wise drill-down tables require an interactive browser session and CAPTCHA-gated AJAX token. Use data.gov.in OGD API sync or upload an exported NJDG CSV/JSON snapshot.",
    };
  } catch (err) {
    return {
      status: "FAILED",
      recordsProcessed: 0,
      recordsUpserted: 0,
      message: `Unable to reach njdg.ecourts.gov.in (${err instanceof Error ? err.message : String(err)}). Use CSV/JSON snapshot import or configure DATA_GOV_API_KEY.`,
    };
  }
}
