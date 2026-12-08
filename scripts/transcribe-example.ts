import { lstat, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { LocalMediaError, transcribeLocalMedia } from "../src/lib/analysis/transcription.ts";
import { ProviderError } from "../src/lib/providers/openai-client.ts";
import { transcribeWithOpenAI } from "../src/lib/providers/openai-transcription.ts";

async function transcriptionOutput(path: string) {
  if (extname(path) !== ".txt") throw new Error();
  const repository = await realpath(fileURLToPath(new URL("..", import.meta.url)));
  const directory = await realpath(dirname(resolve(path)));
  const fromRepository = relative(repository, directory);
  if (fromRepository !== ".." && !fromRepository.startsWith(`..${sep}`) && !isAbsolute(fromRepository)) {
    throw new Error();
  }

  const output = resolve(directory, basename(path));
  try {
    await lstat(output);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return output;
    throw error;
  }
  throw new Error();
}

async function main(args: string[]) {
  const [flag, inputPath, outputPath] = args;
  if (args.length !== 3 || flag !== "--authorized" || !inputPath || !outputPath) {
    console.error("Usage: npm run transcribe:example -- --authorized <local-media> <new-private-transcript.txt>");
    process.exitCode = 1;
    return;
  }

  try {
    const output = await transcriptionOutput(outputPath);
    const transcript = await transcribeLocalMedia(inputPath, transcribeWithOpenAI);
    await writeFile(output, `${transcript}\n`, { flag: "wx", mode: 0o600 });
    console.log("Draft transcript saved for review.");
  } catch (error) {
    console.error(error instanceof LocalMediaError || error instanceof ProviderError
      ? error.code : "TRANSCRIPT_OUTPUT_ERROR");
    process.exitCode = 1;
  }
}

await main(process.argv.slice(2));
