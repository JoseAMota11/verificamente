import "server-only";
import { createOpenAIClient, ProviderError, runProviderRequest } from "./openai-client.ts";
import type { TranscriptionProvider } from "../analysis/transcription.ts";

export const transcribeWithOpenAI: TranscriptionProvider = async (file, signal) => {
  const { client, model } = createOpenAIClient("transcription");
  const result = await runProviderRequest(
    (signal) => client.audio.transcriptions.create({ file, model, response_format: "json" }, { signal }),
    signal,
  );
  if (typeof result?.text !== "string" || !result.text.trim()) {
    throw new ProviderError("PROVIDER_ERROR", "invalid_output");
  }
  return result.text.trim();
};
