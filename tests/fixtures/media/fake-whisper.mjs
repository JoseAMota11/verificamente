// Offline stand-in for tools/transcription/whisper_transcribe.py. It never touches the network or a model.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import process from "node:process";
import { setInterval } from "node:timers";

const [mode, scratch, pidFile, media, duration] = process.argv.slice(2);
const out = (value, code = 0) => { process.stdout.write(typeof value === "string" ? value : JSON.stringify(value)); process.exit(code); };
if (pidFile) writeFileSync(pidFile, String(process.pid));
const segments = [{ start: 0, end: 1.5, text: "Primera frase." }, { start: 1.5, end: 3, text: "Segunda frase." }];
switch (mode) {
  case "ok": out({ status: "transcribed", segments }); break;
  case "inspect": // proves the clip is a private file in the scratch directory and the environment is scrubbed
    out(existsSync(media) && media.startsWith(scratch) && (statSync(media).mode & 0o077) === 0
        && readFileSync(media).toString("ascii", 4, 8) === "ftyp" && duration === "41.470708"
        && Object.keys(process.env).sort().join(",") === "HF_HUB_OFFLINE,HOME,LC_ALL,ORT_DISABLE_TELEMETRY,PATH,TRANSFORMERS_OFFLINE"
        && process.env.HF_HUB_OFFLINE === "1" && process.env.ORT_DISABLE_TELEMETRY === "1" && process.cwd() === scratch
      ? { status: "transcribed", segments } : { status: "error", reason: "inspection_failed" });
    break;
  case "silence": out({ status: "no_intelligible_speech", segments: [] }); break;
  case "missing_dependency": out({ status: "error", reason: "missing_dependency" }, 1); break;
  case "missing_model": out({ status: "error", reason: "missing_model" }, 1); break;
  case "invalid_media": out({ status: "error", reason: "invalid_media" }, 1); break;
  case "garbage": out("not json"); break;
  case "empty": out({ status: "transcribed", segments: [] }); break;
  case "overlap": out({ status: "transcribed", segments: [segments[1], segments[0]] }); break;
  case "beyond": out({ status: "transcribed", segments: [{ start: 0, end: 500, text: "Larga." }] }); break;
  case "overflow": process.stdout.write("x".repeat(300 * 1024)); setInterval(() => {}, 1000); break;
  case "hang": setInterval(() => {}, 1000); break;
  default: process.exit(2);
}
