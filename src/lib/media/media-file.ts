import "server-only";
import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { MediaAcquisitionError } from "./errors";
import { MAX_MEDIA_DURATION_SECONDS } from "./limits";

export function validateMediaDuration(duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new MediaAcquisitionError("invalid_media", { status: "no_duration" });
  }
  if (duration > MAX_MEDIA_DURATION_SECONDS) {
    throw new MediaAcquisitionError("too_long", { status: "clip_duration" });
  }
}

/** Open the same regular file we stat and check. The caller owns the handle on success. */
export async function openMediaFile(path: string, maxBytes: number) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK).catch(() => null);
  if (!file) throw new MediaAcquisitionError("invalid_media", { status: "no_clip_file" });
  try {
    const stat = await file.stat();
    if (!stat.isFile()) throw new MediaAcquisitionError("invalid_media", { status: "no_clip_file" });
    if (stat.size > maxBytes) throw new MediaAcquisitionError("too_large", { status: "clip_size" });
    const header = Buffer.alloc(12);
    if (stat.size < header.length || (await file.read(header, 0, header.length, 0)).bytesRead !== header.length
        || header.toString("ascii", 4, 8) !== "ftyp") {
      throw new MediaAcquisitionError("invalid_media", { status: "clip_header" });
    }
    return file;
  } catch (error) {
    await file.close();
    throw error;
  }
}
