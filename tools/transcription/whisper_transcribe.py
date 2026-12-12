#!/usr/bin/env python3
"""Local Faster-Whisper transcription (small, CPU, INT8) of one local media file.

No network, no model download and no Gemini call. The caller owns the scratch directory and runs this
with a scrubbed environment. The only output is one JSON line: the application's transcript contract
({status, segments:[{start,end,text}]}) or {status:"error", reason} with a closed-vocabulary reason.
"""
import argparse
from itertools import chain
import json
import os
from pathlib import Path
import re
import sys

MODEL_FILES = ("model.bin", "config.json", "tokenizer.json")
LIMITS = json.loads((Path(__file__).resolve().parents[1] / "media-limits.json").read_text())
SEGMENT_LIMIT = LIMITS["maxTranscriptSegments"]
SAMPLE_RATE = 16_000
# Container trim and AAC padding can move the last decoded frame slightly past the verified duration.
MAX_SAMPLES = int((LIMITS["maxDurationSeconds"] + 0.25) * SAMPLE_RATE)


class AudioTooLong(Exception):
    pass


def decode_audio(media):
    """Read only the first audio track into a bounded 16 kHz mono buffer."""
    import av
    import numpy as np

    audio = np.empty(MAX_SAMPLES, dtype=np.float32)
    offset = 0
    resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
    with media.open("rb") as source, av.open(source, format="mov", options={"enable_drefs": "0"}) as container:
        for frame in chain(container.decode(audio=0), (None,)):
            if frame is not None:
                frame.pts = None
            for samples in resampler.resample(frame):
                end = offset + samples.samples
                if end > MAX_SAMPLES:
                    raise AudioTooLong()
                audio[offset:end] = samples.to_ndarray()[0]
                offset = end
    if not offset:
        raise ValueError("no audio samples")
    audio[:offset] /= 32768.0
    return audio[:offset]


def emit(value, code=0):
    sys.stdout.write(json.dumps(value, ensure_ascii=False))
    sys.stdout.flush()
    return code


def fail(reason):
    return emit({"status": "error", "reason": reason}, 1)


# Every audited way to reach the network or to start a program that could. Creating a socket is not one:
# libraries probe for IPv6 support at import time and tolerate the refused bind.
BLOCKED_EVENTS = frozenset({
    "socket.connect", "socket.sendto", "socket.sendmsg", "socket.bind",
    "socket.getaddrinfo", "socket.gethostbyname", "socket.gethostbyaddr", "socket.getnameinfo",
    "subprocess.Popen", "os.system", "os.exec", "os.posix_spawn", "os.spawn", "os.fork", "os.forkpty", "pty.spawn",
})
_network_blocked = False


def _refuse_network(event, _args):
    if event in BLOCKED_EVENTS:
        raise RuntimeError("network_blocked")


def block_network():
    """Defense in depth next to HF_HUB_OFFLINE and local_files_only. Installed before the model libraries load."""
    global _network_blocked
    if not _network_blocked:
        sys.addaudithook(_refuse_network)
        _network_blocked = True


def to_contract(raw_segments, duration):
    """Deterministic normalization to the MediaTranscript contract and its validation rules."""
    segments, previous_end = [], 0.0
    for raw in raw_segments:
        text = re.sub(r"\s+", " ", raw["text"]).strip()
        start, end = max(float(raw["start"]), previous_end), min(float(raw["end"]), duration + 0.25)
        if not text:
            continue
        if end <= start:
            return {"status": "error", "reason": "invalid_output"}
        segments.append({"start": round(start, 3), "end": round(end, 3), "text": text})
        previous_end = end
        if len(segments) > SEGMENT_LIMIT:
            return {"status": "error", "reason": "invalid_output"}
    return {"status": "transcribed", "segments": segments} if segments else {"status": "no_intelligible_speech", "segments": []}


def main(argv=None, *, model_factory=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--media", type=Path, required=True)
    parser.add_argument("--duration", type=float, required=True)
    parser.add_argument("--model-dir", type=Path, required=True)
    args = parser.parse_args(argv)
    os.environ["HF_HUB_OFFLINE"] = "1"
    # Read by the native library when it starts, which the Python network hook below cannot reach.
    os.environ["ORT_DISABLE_TELEMETRY"] = "1"
    if not (args.duration > 0 and args.duration < float("inf")):
        return fail("invalid_media")
    if args.duration > LIMITS["maxDurationSeconds"]:
        return fail("too_long")
    try:
        if args.media.is_symlink() or not args.media.is_file():
            return fail("invalid_media")
        if args.media.stat().st_size > LIMITS["whisperMaxBytes"]:
            return fail("too_large")
        with args.media.open("rb") as media:
            header = media.read(12)
        if len(header) != 12 or header[4:8] != b"ftyp":
            return fail("invalid_media")
    except OSError:
        return fail("invalid_media")
    if not all((args.model_dir / name).is_file() for name in MODEL_FILES):
        return fail("missing_model")
    block_network()
    real_model = model_factory is None
    try:
        if model_factory is None:
            from faster_whisper import WhisperModel  # absent dependency is a reported state, not a crash
            model_factory = lambda path: WhisperModel(str(path), device="cpu", compute_type="int8", num_workers=1, local_files_only=True)
    except ImportError:
        return fail("missing_dependency")
    except Exception:
        return fail("model_load_failed")
    try:
        audio = decode_audio(args.media) if real_model else str(args.media)
    except AudioTooLong:
        return fail("too_long")
    except Exception:
        return fail("invalid_media")
    try:
        model = model_factory(args.model_dir)
    except Exception:
        return fail("model_load_failed")
    try:
        # One transcription pass. Inference runs as the lazy segment generator is consumed.
        iterator, _info = model.transcribe(audio, language="es", vad_filter=True, beam_size=5,
                                           condition_on_previous_text=False)
        contract = to_contract(({"start": s.start, "end": s.end, "text": s.text} for s in iterator), args.duration)
    except Exception:
        return fail("processing_failed")
    return emit(contract, 0 if contract["status"] != "error" else 1)


if __name__ == "__main__":
    raise SystemExit(main())
