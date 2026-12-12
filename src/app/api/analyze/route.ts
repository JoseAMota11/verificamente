import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";
import { loadLocalLiveMedia } from "@/lib/media/local-authorization";

export const runtime = "nodejs";
// Public live analysis has no authorization (B05). Local academic processing exists only when the owner
// creates the git-ignored local enrollment file (D24); the file is absent in every published build.
export const POST = createAnalyzeHandler({
  controlledAnalysisAuthorized: false,
  resolveLiveMedia: () => loadLocalLiveMedia(),
});
