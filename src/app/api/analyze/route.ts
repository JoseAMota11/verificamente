import { ACADEMIC_PRESENTATION } from "@/lib/analysis/academic-presentation";
import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";
import { loadLiveMedia } from "@/lib/analysis/hosted-live";

export const runtime = "nodejs";
// The academic presentation answers from prepared data only. Next.js needs a literal here.
// Restoring hosted live analysis requires 300 (it waits for the internal service; Vercel Hobby maximum).
export const maxDuration = 10;
// General public analysis has no authorization (B05). Live processing exists only for what the server owner
// enabled: the git-ignored local enrollment file (D24), or the explicit hosted configuration on Vercel.
// The academic presentation wires no live processing at all, so configuration and credentials cannot enable it.
export const POST = createAnalyzeHandler(ACADEMIC_PRESENTATION ? {} : {
  controlledAnalysisAuthorized: false,
  resolveLiveMedia: () => loadLiveMedia(),
});
