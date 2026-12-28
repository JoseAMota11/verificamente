import "server-only";
import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import type { LiveMediaConfig } from "../analysis/live-media";
import { canonicalInstagramReel } from "./instagram-url";

/** A resource bound on the file, not a publication limit. */
const MAX_FILE_BYTES = 64 * 1024;

/** Closed vocabulary of reasons an existing enrollment file is refused. Never contains paths, URLs or file content. */
export type EnrollmentRejection =
  | "unreadable" | "not_regular_file" | "too_large" | "unsafe_permissions" | "invalid_json"
  | "invalid_schema" | "invalid_url";

const enrollmentSchema = z.strictObject({
  version: z.literal(1),
  /** The owner's separate acknowledgement of platform access, media rights, provider terms and B05. */
  ownerAuthorizedLocalDemonstration: z.literal(true),
  allowWhatsAppText: z.boolean().optional(),
  /** Local only (D35): accept any public Instagram Reel, not just the listed ones. Absent means no. */
  allowAnyPublicInstagramReel: z.boolean().optional(),
  enrolled: z.array(z.strictObject({ platform: z.literal("instagram"), url: z.string() })),
}).refine(({ enrolled, allowWhatsAppText, allowAnyPublicInstagramReel }) =>
  enrolled.length > 0 || allowWhatsAppText === true || allowAnyPublicInstagramReel === true);

/**
 * Server-owned, local-only authorization. It exists only when the owner creates the git-ignored file
 * `local/live-media.json` on this machine. Requests, headers, environment variables and the repository
 * cannot create it. Any anomaly disables live media.
 */
export function loadLocalLiveMedia(file = resolve(process.cwd(), "local/live-media.json")): LiveMediaConfig | undefined {
  if (process.env.VERIFICAMENTE_DEMO_ONLY === "1" || process.env.VERCEL) return undefined;
  // An absent file is the normal disabled state and is silent. A present but refused file is logged once per request.
  const reject = (reason: EnrollmentRejection): undefined => {
    console.warn(`[live-media] ${JSON.stringify({ event: "enrollment_rejected", reason })}`);
    return undefined;
  };
  let text: string;
  try {
    const stat = lstatSync(/*turbopackIgnore: true*/ file);
    if (!stat.isFile()) return reject("not_regular_file");
    if (stat.size > MAX_FILE_BYTES) return reject("too_large");
    if ((stat.mode & 0o022) !== 0) return reject("unsafe_permissions");
    text = readFileSync(/*turbopackIgnore: true*/ file, "utf8");
  } catch (error) {
    return (error as NodeJS.ErrnoException)?.code === "ENOENT" ? undefined : reject("unreadable");
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return reject("invalid_json");
  }
  const parsed = enrollmentSchema.safeParse(json);
  if (!parsed.success) return reject("invalid_schema");
  const enrolled = parsed.data.enrolled.map(({ url }) => canonicalInstagramReel(url));
  if (!enrolled.every((url) => url !== null)) return reject("invalid_url");
  // /reel/ and /reels/ forms of one publication count once.
  const unique = [...new Set(enrolled)];
  return {
    enrolled: unique,
    ...(parsed.data.allowWhatsAppText ? { allowWhatsAppText: true } : {}),
    ...(parsed.data.allowAnyPublicInstagramReel ? { allowAnyPublicInstagramReel: true } : {}),
  };
}
