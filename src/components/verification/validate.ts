import { validateAnalyzeRequest } from "@/lib/validation/analyze-request";
import type { Platform } from "@/types/analysis";

export type InputCheck = { ok: true } | { ok: false; message: string };

export function checkInput(platform: Platform, content: string): InputCheck {
  const inputType = platform === "whatsapp" ? "text" : "url";
  const result = validateAnalyzeRequest({ platform, inputType, content });
  return result.ok ? { ok: true } : { ok: false, message: result.error.message };
}
