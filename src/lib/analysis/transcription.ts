import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { extname } from "node:path";

export const MAX_MEDIA_BYTES = 25_000_000;

export type TranscriptionProvider = (file: File, signal?: AbortSignal) => Promise<string>;

type LocalMediaErrorCode = "INVALID_MEDIA" | "MEDIA_TOO_LARGE" | "MEDIA_UNREADABLE";

export class LocalMediaError extends Error {
  readonly code: LocalMediaErrorCode;

  constructor(code: LocalMediaErrorCode) {
    super(code);
    this.code = code;
    this.name = "LocalMediaError";
  }
}

const hasMpegHeader = (bytes: Buffer) => bytes.toString("ascii", 0, 3) === "ID3"
  || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
  || bytes.readUInt32BE(0) === 0x000001ba;

const hasMp4Header = (bytes: Buffer) => bytes.toString("ascii", 4, 8) === "ftyp";

const formats = new Map<string, [mime: string, matches: (bytes: Buffer) => boolean]>([
  [".flac", ["audio/flac", (bytes) => bytes.toString("ascii", 0, 4) === "fLaC"]],
  [".mp3", ["audio/mpeg", hasMpegHeader]],
  [".mpga", ["audio/mpeg", hasMpegHeader]],
  [".mpeg", ["video/mpeg", hasMpegHeader]],
  [".mp4", ["video/mp4", hasMp4Header]],
  [".m4a", ["audio/mp4", hasMp4Header]],
  [".ogg", ["audio/ogg", (bytes) => bytes.toString("ascii", 0, 4) === "OggS"]],
  [".wav", ["audio/wav", (bytes) => /^(?:RIFF|RF64)[\s\S]{4}WAVE$/.test(bytes.toString("latin1", 0, 12))]],
  [".webm", ["video/webm", (bytes) => bytes.readUInt32BE(0) === 0x1a45dfa3]],
]);

async function readLocalMedia(path: string): Promise<File> {
  const extension = extname(path).toLowerCase();
  const format = formats.get(extension);
  if (!format || /^[a-z][a-z\d+.-]*:\/\//i.test(path)) throw new LocalMediaError("INVALID_MEDIA");
  const [mime, matches] = format;

  try {
    const handle = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size < 12) throw new LocalMediaError("INVALID_MEDIA");
      if (stat.size > MAX_MEDIA_BYTES) throw new LocalMediaError("MEDIA_TOO_LARGE");

      const bytes = Buffer.alloc(stat.size + 1);
      let length = 0;
      while (length < bytes.length) {
        const { bytesRead } = await handle.read(bytes, length, bytes.length - length, length);
        if (bytesRead === 0) break;
        length += bytesRead;
      }
      if (length > MAX_MEDIA_BYTES) throw new LocalMediaError("MEDIA_TOO_LARGE");
      if (length !== stat.size || !matches(bytes)) throw new LocalMediaError("INVALID_MEDIA");
      return new File([bytes.subarray(0, length)], `example${extension}`, { type: mime });
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error instanceof LocalMediaError) throw error;
    throw new LocalMediaError("MEDIA_UNREADABLE");
  }
}

export async function transcribeLocalMedia(path: string, provider: TranscriptionProvider, signal?: AbortSignal) {
  const media = await readLocalMedia(path);
  return provider(media, signal);
}
