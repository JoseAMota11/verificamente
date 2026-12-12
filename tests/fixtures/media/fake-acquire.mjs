// Offline stand-in for tools/media-acquisition/acquire.py. It never touches the network.
import { truncateSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { Buffer } from "node:buffer";
import process from "node:process";
import { setInterval } from "node:timers";

const [mode, scratch, pidFile, limit] = process.argv.slice(2);
const ftyp = (size) => Buffer.concat([Buffer.from([0, 0, 0, 12]), Buffer.from("ftypisom"), Buffer.alloc(Math.max(0, size - 12))]);
const report = (value, code = 0) => { process.stdout.write(typeof value === "string" ? value : JSON.stringify(value)); process.exit(code); };
const tracks = (video = "h264", audio = "aac") => [{ type: "video", codec: video }, { type: "audio", codec: audio }];
const downloaded = { status: "downloaded", verified_duration_seconds: 41.470708, verified_tracks: tracks() };

if (pidFile) writeFileSync(pidFile, String(process.pid));
switch (mode) {
  case "ok":
    writeFileSync(`${scratch}/clip.mp4`, ftyp(2048));
    report({ ...downloaded, env: Object.keys(process.env).sort(), cwd: process.cwd() });
    break;
  case "hevc":
    writeFileSync(`${scratch}/clip.mp4`, ftyp(64));
    report({ ...downloaded, verified_tracks: tracks("hevc", "aac") });
    break;
  case "no-audio":
    writeFileSync(`${scratch}/clip.mp4`, ftyp(64));
    report({ ...downloaded, verified_tracks: [{ type: "video", codec: "h264" }] });
    break;
  case "unknown-audio-codec":
    report({ ...downloaded, verified_tracks: tracks("h264", null) });
    break;
  case "env":
    writeFileSync(`${scratch}/clip.mp4`, ftyp(64));
    report(Object.keys(process.env).sort().join(",") === "HOME,LC_ALL,PATH" && process.cwd() === scratch ? downloaded : { status: "env_leak" });
    break;
  case "denied": report({ status: "access_denied", denial_kind: "http_denial", http_status: 403 }, 1); break;
  case "unavailable": report({ status: "no_combined_mp4" }, 1); break;
  case "no-media": report({ status: "no_media" }, 1); break;
  case "too-large": report({ status: "too_large" }, 1); break;
  case "too-long": report({ status: "too_long" }, 1); break;
  case "unknown-status": report({ status: "private_marker" }, 1); break;
  case "invalid-mp4": report({ status: "invalid_mp4" }, 1); break;
  case "silent-media": report({ status: "invalid_media", track_validation: "missing_tracks_or_duration", verified_tracks: [{ type: "video", codec: "h264" }] }, 1); break;
  case "timeout-report": report({ status: "timeout" }, 1); break;
  case "failed": report({ status: "acquisition_failed" }, 1); break;
  case "invalid-media": report({ status: "invalid_media", track_validation: "missing_tracks_or_duration" }, 1); break;
  case "no-duration": writeFileSync(`${scratch}/clip.mp4`, ftyp(64)); report({ status: "downloaded" }); break;
  case "bad-exit": writeFileSync(`${scratch}/clip.mp4`, ftyp(64)); report(downloaded, 1); break;
  case "no-file": report(downloaded); break;
  case "not-mp4": writeFileSync(`${scratch}/clip.mp4`, Buffer.alloc(64, 1)); report(downloaded); break;
  case "size-below":
  case "size-at":
  case "oversized":
    writeFileSync(`${scratch}/clip.mp4`, ftyp(12));
    truncateSync(`${scratch}/clip.mp4`, Number(limit) + (mode === "size-below" ? -1 : mode === "size-at" ? 0 : 1));
    report(downloaded);
    break;
  case "duration-below":
  case "duration-at":
  case "duration-above":
    writeFileSync(`${scratch}/clip.mp4`, ftyp(12));
    report({ ...downloaded, verified_duration_seconds: mode === "duration-below" ? 179.999 : mode === "duration-at" ? 180 : 180.001,
      duration_seconds: mode === "duration-above" ? 1 : 999 });
    break;
  case "garbage": report("not json"); break;
  case "flood": process.stdout.write("x".repeat(64 * 1024)); setInterval(() => {}, 1000); break;
  case "hang": writeFileSync(`${scratch}/clip.part`, "partial"); setInterval(() => {}, 1000); break;
  case "hang-group": {
    const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
    writeFileSync(`${pidFile}.child`, String(child.pid));
    setInterval(() => {}, 1000);
    break;
  }
  default: report({ status: "unexpected" }, 2);
}
