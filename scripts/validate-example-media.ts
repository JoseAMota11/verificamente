import { LocalMediaError, validateLocalMedia } from "../src/lib/analysis/local-media.ts";

const [flag, path, ...extra] = process.argv.slice(2);

if (flag !== "--authorized" || !path || extra.length > 0) {
  console.error("Usage: npm run validate:example-media -- --authorized <local-media>");
  process.exitCode = 1;
} else {
  try {
    await validateLocalMedia(path);
    console.log("Local media passed file checks. Confirm it decodes in the offline tool before transcription.");
  } catch (error) {
    console.error(error instanceof LocalMediaError ? error.code : "MEDIA_UNREADABLE");
    process.exitCode = 1;
  }
}
