import "server-only";
import type { VerificationProviderName } from "../../types/analysis";
import { geminiConfigured, requestGeminiAnalysis } from "./gemini-analysis.ts";
import { groqConfigured, requestGroqAnalysis } from "./groq-analysis.ts";

const providers = {
  gemini: { configured: geminiConfigured, request: requestGeminiAnalysis },
  groq: { configured: groqConfigured, request: requestGroqAnalysis },
} as const;

export function selectVerificationProvider(env: Record<string, string | undefined> = process.env): VerificationProviderName | undefined {
  const provider = env.LIVE_VERIFICATION_PROVIDER;
  if (provider === undefined || provider === "gemini") return "gemini";
  if (provider === "groq") return "groq";
}

export function resolveVerificationProvider(env: Record<string, string | undefined> = process.env) {
  const name = selectVerificationProvider(env);
  return name && providers[name].configured(env) ? { name, request: providers[name].request } : undefined;
}
