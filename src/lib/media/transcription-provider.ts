import "server-only";

import type { TranscriptionProviderName } from "../../types/analysis";
import { geminiConfigured } from "../providers/gemini-analysis";
import { whisperInstalled } from "./whisper-transcription";

/**
 * Server-owned transcription provider choice (D27). It is read only from the server environment, never from a
 * request. Unset means the primary local Faster-Whisper provider. Any other unrecognized value disables live
 * media rather than guessing. There is no automatic fallback from one provider to the other.
 */
export function selectTranscriptionProvider(env: Record<string, string | undefined> = process.env): TranscriptionProviderName | undefined {
  const value = env.LIVE_TRANSCRIPTION_PROVIDER?.trim();
  if (value === undefined || value === "" || value === "whisper") return "whisper";
  return value === "gemini" ? "gemini" : undefined;
}

export function transcriptionConfigured(provider: TranscriptionProviderName, installed = whisperInstalled): boolean {
  return provider === "gemini" ? geminiConfigured() : installed();
}
