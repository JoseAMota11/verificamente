import "server-only";
import { Tiktoken } from "js-tiktoken/lite";
import o200kBase from "js-tiktoken/ranks/o200k_base";

export const GROQ_COMPLETION_TOKENS = 4_096;
export const GROQ_FRAME_TOKENS = 512;
let encoder: Tiktoken | undefined;

/** Count literal wire text with GPT-OSS's ordinary o200k ranks (no special-token interpretation). */
export function groqWireTokens(body: string): number {
  encoder ??= new Tiktoken(o200kBase);
  return encoder.encode(body, [], []).length;
}

/** Local reservation for the complete wire body, provider-side framing and hidden/visible generation. */
export function groqReservedTokens(body: string, completionTokens = GROQ_COMPLETION_TOKENS): number {
  return groqWireTokens(body) + GROQ_FRAME_TOKENS + completionTokens;
}
