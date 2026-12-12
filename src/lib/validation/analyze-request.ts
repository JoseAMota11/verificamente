import { z } from "zod";
import { platformSchema } from "../../types/analysis";

export const MAX_URL_LENGTH = 2048;
export const MAX_TEXT_LENGTH = 5000;
export const exampleIdSchema = z.string().max(128).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const socialPlatformSchema = platformSchema.exclude(["whatsapp"]);
const hosts = {
  tiktok: ["tiktok.com", "www.tiktok.com", "m.tiktok.com"],
  instagram: ["instagram.com", "www.instagram.com"],
};
const paths = {
  tiktok: /^\/@[a-zA-Z0-9_.]+\/video\/[0-9]+\/?$/,
  instagram: /^\/(?:reels?|p|tv)\/[a-zA-Z0-9_-]+\/?$/,
};
const shortLinkHosts = new Set([
  "vm.tiktok.com", "vt.tiktok.com", "instagr.am", "bit.ly", "t.co", "tinyurl.com", "goo.gl",
]);

export type InputValidationError = {
  code: "INVALID_INPUT" | "INPUT_TOO_LONG";
  message: string;
};

type SocialPlatform = z.infer<typeof socialPlatformSchema>;

function urlError(platform: SocialPlatform, value: string): string | undefined {
  const name = platform === "tiktok" ? "TikTok" : "Instagram";
  if (!value) return `Pega el enlace del video de ${name}.`;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return `Esto no parece un enlace. Copia la dirección completa del video desde ${name}.`;
  }

  // Inspect the original authority and path before the URL parser can normalize them.
  const raw = /^https:\/\/([^/?#]+)(\/[^?#]*)?(?:\?[^#]*)?(?:#.*)?$/i.exec(value);
  if (raw?.[1].includes("@") || url.username || url.password) {
    return "El enlace no puede incluir credenciales.";
  }
  if (shortLinkHosts.has(url.hostname)) {
    return "No seguimos enlaces acortados. Copia la dirección completa del video desde la aplicación.";
  }
  if (!raw || /[\s\\\p{Cc}]/u.test(value) || /%(?![a-f0-9]{2})/i.test(value)
      || raw[1].toLowerCase() !== url.hostname
      || !hosts[platform].includes(url.hostname)) {
    return `Este enlace no es de ${name}. Copia la dirección completa del video desde la aplicación.`;
  }
  if (!paths[platform].test(raw[2] ?? "")) {
    return `Copia la dirección directa de una publicación de video de ${name}.`;
  }
}

export const analyzeRequestSchema = z.discriminatedUnion("inputType", [
  z.strictObject({ platform: socialPlatformSchema, inputType: z.literal("url"), content: z.string() }),
  z.strictObject({ platform: platformSchema, inputType: z.literal("text"), content: z.string() }),
  z.strictObject({ platform: platformSchema, inputType: z.literal("example"), exampleId: exampleIdSchema }),
]).superRefine((input, ctx) => {
  if (input.inputType === "example") return;

  const maxLength = input.inputType === "url" ? MAX_URL_LENGTH : MAX_TEXT_LENGTH;
  if (input.content.length > maxLength) {
    ctx.addIssue({
      code: "custom", path: ["content"], params: { tooLong: true },
      message: `El límite es de ${maxLength} caracteres.`,
    });
    return;
  }

  const value = input.content.trim();
  let message: string | undefined;
  if (input.inputType === "url") {
    message = urlError(input.platform, value);
  } else if (!input.content.isWellFormed()) {
    message = "Revisa los caracteres del texto ingresado.";
  } else if (!value) {
    message = "Pega el texto del mensaje que quieres revisar.";
  } else if (input.platform === "whatsapp" && /^https?:\/\/\S+$/i.test(value)) {
    message = "Para WhatsApp, pega el texto del mensaje, no un enlace.";
  }
  if (message) ctx.addIssue({ code: "custom", path: ["content"], message });
}).transform((input) => input.inputType === "url" ? { ...input, content: input.content.trim() } : input);

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

/** Validate unknown input at the server boundary before attempting content resolution. */
export function validateAnalyzeRequest(input: unknown):
  { ok: true; request: AnalyzeRequest } | { ok: false; error: InputValidationError } {
  const result = analyzeRequestSchema.safeParse(input);
  if (result.success) return { ok: true, request: result.data };

  const issue = result.error.issues[0];
  const error: InputValidationError = issue?.code === "custom"
    ? { code: issue.params?.tooLong ? "INPUT_TOO_LONG" : "INVALID_INPUT", message: issue.message }
    : { code: "INVALID_INPUT", message: "Revisa la plataforma seleccionada y el contenido ingresado." };
  return { ok: false, error };
}
