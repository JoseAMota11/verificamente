import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";
import { loadLiveMedia } from "@/lib/analysis/hosted-live";

export const runtime = "nodejs";
// Hosted media analysis waits for the internal service. 300 s is the Vercel Hobby maximum.
export const maxDuration = 300;
// General public analysis has no authorization (B05). Live processing exists only for what the server owner
// enabled: the git-ignored local enrollment file (D24), or the explicit hosted configuration on Vercel.
export const POST = createAnalyzeHandler({
  controlledAnalysisAuthorized: false,
  resolveLiveMedia: () => loadLiveMedia(),
});
