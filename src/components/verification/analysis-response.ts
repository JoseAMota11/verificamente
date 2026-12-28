import {
  analyzeProgressSchema, analyzeResponseSchema, PROGRESS_MEDIA_TYPE, type AnalyzeError, type AnalyzeProgress,
  type PublicAnalysisResult,
} from "@/types/analysis";

export const ANALYZE_ACCEPT = `application/json, ${PROGRESS_MEDIA_TYPE}`;

/**
 * Read one analysis response. A plain JSON response is the outcome. An NDJSON one reports the waits of the running
 * analysis first and ends with that same outcome. Anything else is rejected. However the reading ends, the transfer is
 * stopped and the stream released, which also tells the server to abandon an analysis nobody will read.
 */
export async function readAnalysis(
  response: Response, onProgress: (progress: AnalyzeProgress) => void,
): Promise<PublicAnalysisResult | AnalyzeError> {
  if (!response.headers.get("content-type")?.startsWith(PROGRESS_MEDIA_TYPE)) {
    const outcome = analyzeResponseSchema.parse(await response.json());
    if (response.ok !== (outcome.status === "completed")) throw new Error("Invalid analysis response");
    return outcome;
  }
  if (!response.ok || !response.body) {
    void response.body?.cancel().catch(() => {});
    throw new Error("Invalid analysis response");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let buffered = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw new Error("Incomplete analysis response");
      buffered += decoder.decode(value, { stream: true });
      for (let end = buffered.indexOf("\n"); end >= 0; end = buffered.indexOf("\n")) {
        const line: unknown = JSON.parse(buffered.slice(0, end));
        buffered = buffered.slice(end + 1);
        const progress = analyzeProgressSchema.safeParse(line);
        if (!progress.success) return analyzeResponseSchema.parse(line);
        onProgress(progress.data);
      }
    }
  } finally {
    // Not awaited: neither a slow nor a failed cancellation may replace the outcome.
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
