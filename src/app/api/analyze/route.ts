import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";

export const runtime = "nodejs";
// G03 has no authorization for live processing (B05).
export const POST = createAnalyzeHandler({ controlledAnalysisAuthorized: false });
