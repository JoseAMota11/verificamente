#!/usr/bin/env python3
"""Download one permitted original publication into disposable local storage."""
import argparse
import errno
import json
import math
import os
from pathlib import Path
import re
import resource
import select
import shutil
import signal
import subprocess
import sys
from contextlib import contextmanager
from tempfile import TemporaryDirectory
from time import monotonic

sys.path.insert(0, str(Path(__file__).resolve().parent))
from adapter import DENIAL_STEPS, DENIAL_TRIGGERS, AccessDenied, FailClosedYoutubeDL
from egress import guarded
from yt_dlp.networking.exceptions import TransportError
from yt_dlp.utils import DownloadError, UnavailableVideoError

LIMITS = json.loads((Path(__file__).resolve().parents[1] / "media-limits.json").read_text())
MAX_BYTES = LIMITS["whisperMaxBytes"]
GEMINI_MAX_BYTES = LIMITS["geminiMaxBytes"]
MAX_DURATION = LIMITS["maxDurationSeconds"]
TIKTOK_MAX_BYTES = 5 * 1024 * 1024
TIMEOUT = 45
URLS = {
    "tiktok": r"https://www\.tiktok\.com/@[\w.]+/video/[0-9]+/?",
    "instagram": r"https://www\.instagram\.com/reels?/[\w-]+/?",
}


class Deadline(BaseException):
    """Escape yt-dlp handlers so the temporary directory can unwind."""


def expire(*_):
    raise Deadline()


def acquire(platform, url, scratch, max_bytes):
    logger = SilentLogger()
    combined = "b[ext=mp4][protocol=https]"
    with FailClosedYoutubeDL({
        "outtmpl": str(scratch / "clip.%(ext)s"),
        "format": f"{combined}[filesize<=?{max_bytes}]/{combined}" if platform == "instagram" else combined,
        **({"format_sort": ["res:480"]} if platform == "instagram" else {}),
        "noplaylist": True,
        "playlist_items": "1",
        "max_filesize": max_bytes,
        "socket_timeout": 8,
        "retries": 0,
        "fragment_retries": 0,
        "extractor_retries": 0,
        "file_access_retries": 0,
        "fixup": "never",
        "cachedir": False,
        "quiet": True,
        "no_warnings": True,
        "no_color": True,
        "logger": logger,
    }, {"tiktok": "TikTok", "instagram": "Instagram"}[platform]) as downloader:
        info = downloader.extract_info(url, download=False)
        if not info or info.get("entries") is not None or info.get("ext") != "mp4":
            return {"status": "no_combined_mp4"}
        # Exact selected-format size can avoid a download. Ignore size estimates and
        # publication duration metadata, which need not describe the served rendition.
        size = info.get("filesize")
        if platform == "instagram" and type(size) is int and size > max_bytes:
            return {"status": "too_large"}
        downloader.process_info(info)

    if logger.size_refused:
        return {"status": "too_large"}
    clip = scratch / "clip.mp4"
    if clip.is_symlink() or not clip.is_file():
        return {"status": "no_media"}
    size = clip.stat().st_size
    if size > max_bytes:
        return {"status": "too_large"}
    with clip.open("rb") as media:
        header = media.read(12)
    if size < 12 or header[4:8] != b"ftyp":
        return {"status": "invalid_mp4", "size_bytes": size}
    return {
        "status": "downloaded",
        "format": "mp4",
        "size_bytes": size,
        "duration_seconds": info.get("duration"),
        "audio_codec_reported": info.get("acodec"),
        "video_codec_reported": info.get("vcodec"),
        "duration_and_codecs_source": "extractor metadata",
        "media_identity_and_audio_intelligibility": "unverified",
    }


def denial_diagnostic(error):
    reason = str(error)
    # Only values from the closed vocabulary are reported.
    origin = {key: value for key, value, allowed in (
        ("denial_trigger", error.trigger, DENIAL_TRIGGERS), ("denial_step", error.step, DENIAL_STEPS),
    ) if value in allowed}
    if reason in {"HTTP 401", "HTTP 403", "HTTP 429"}:
        return {"denial_kind": "http_denial", "http_status": int(reason[-3:]), **origin}
    kind = {
        "Platform requires login or account access": "login_required",
        "TikTok requested challenge handling": "challenge",
        "Platform returned an access interstitial": "access_interstitial",
    }.get(reason, "other_restriction")
    return {"denial_kind": kind, **origin}


def probe_media(clip, ffprobe, include_track_durations=False):
    try:
        stream_fields = "codec_type,codec_name,duration" if include_track_durations else "codec_type,codec_name"
        probe = subprocess.run([
            ffprobe, "-v", "error", "-protocol_whitelist", "file",
            *(["-max_streams", "32"] if include_track_durations else []),
            "-show_entries", f"format=duration:stream={stream_fields}:stream_disposition=attached_pic",
            "-of", "json", str(clip),
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=10)
        parsed = json.loads(probe.stdout)
        streams = [stream for stream in parsed["streams"]
                   if not stream.get("disposition", {}).get("attached_pic")]
        duration = float(parsed["format"]["duration"])
        if math.isfinite(duration) and duration > 0 and include_track_durations:
            # A real audio/video track can be longer than the container headline.
            duration = max([duration] + [
                float(s["duration"]) for s in streams
                if s.get("codec_type") in {"audio", "video"} and s.get("duration") not in (None, "N/A")
            ])
    except subprocess.TimeoutExpired:
        return {"track_validation": "probe_timeout"}
    except (subprocess.SubprocessError, OSError, ValueError, KeyError, TypeError):
        return {"track_validation": "probe_failed"}
    return {
        "track_validation": "pass" if 0 < duration < float("inf")
        and any(s["codec_type"] == "audio" for s in streams)
        and any(s["codec_type"] == "video" for s in streams) else "missing_tracks_or_duration",
        "verified_duration_seconds": duration if 0 < duration < float("inf") else None,
        "verified_tracks": [{"type": s.get("codec_type"), "codec": s.get("codec_name")} for s in streams],
    }


def review_media(clip, ffprobe, ffplay):
    details = probe_media(clip, ffprobe)
    if details["track_validation"] != "pass":
        return details
    try:
        subprocess.run([
            ffplay, "-v", "error", "-protocol_whitelist", "file",
            "-autoexit", "-i", str(clip),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90)
    except subprocess.CalledProcessError as error:
        diagnostic = {"playback_exit_code": error.returncode}
        if error.returncode < 0:
            diagnostic["playback_signal"] = -error.returncode
        return {**details, **diagnostic, "media_identity_and_audio_intelligibility": "playback_failed"}
    except subprocess.TimeoutExpired:
        return {**details, "media_identity_and_audio_intelligibility": "playback_timeout"}
    except OSError:
        return {**details, "media_identity_and_audio_intelligibility": "playback_failed_to_start"}
    print("Did the clip match the original post, with intelligible audio? [yes/no] ",
          file=sys.stderr, end="", flush=True)
    ready, _, _ = select.select([sys.stdin], [], [], 30)
    outcome = "unverified"
    if ready:
        outcome = {"yes": "operator_confirmed", "no": "operator_rejected"}.get(
            sys.stdin.readline().strip().lower(), "unverified")
    return {**details, "media_identity_and_audio_intelligibility": outcome}


class SilentLogger:
    """Discards all tool output. It only remembers that the pinned release refused a file for its size."""

    SIZE_REFUSAL = re.compile(r"\s*\[download\] File is larger than max-filesize \(\d+ bytes > \d+ bytes\)\. Aborting\.")

    def __init__(self):
        self.size_refused = False

    def debug(self, message):
        if self.SIZE_REFUSAL.fullmatch(message):
            self.size_refused = True

    info = warning = error = debug


def acquisition_error_status(error):
    """Classify structured causes preserved by the pinned downloader without reading error messages."""
    for _ in range(4):
        if isinstance(error, TimeoutError):
            return "timeout"
        if isinstance(error, OSError) and error.errno == errno.EFBIG:
            return "too_large"
        if not isinstance(error, BaseException):
            break
        original = error.exc_info[1] if isinstance(error, DownloadError) and error.exc_info else None
        error = original or getattr(error, "cause", None) or error.__cause__ or error.__context__
    return "acquisition_failed"


def check_scratch_directory(supplied):
    path = Path(supplied)
    if (not path.is_absolute() or path.is_symlink() or not path.is_dir()
            or path.stat().st_mode & 0o077 or any(path.iterdir())):
        raise ValueError("scratch directory must be an existing, empty, private absolute directory")


@contextmanager
def scratch_directory(supplied):
    """Own a temporary directory, or use one whose lifecycle belongs to the caller."""
    if supplied is None:
        with TemporaryDirectory(prefix="verificamente-acquire-", dir="/tmp") as directory:
            yield Path(directory)
    else:
        yield Path(supplied)


def validate_tracks(clip, ffprobe, max_duration=None):
    """Independent probe: finite duration plus one video and one audio track.

    Codecs are reported, not judged. Whether a codec is supported downstream (for example by the
    transcription provider) is decided by the caller from the reported `verified_tracks`.
    """
    details = probe_media(clip, ffprobe, include_track_durations=max_duration is not None)
    if details["track_validation"] == "probe_timeout" and max_duration is not None:
        return {"status": "timeout"}
    if details["track_validation"] != "pass":
        return {"status": "invalid_media", **details}
    if max_duration is not None and details["verified_duration_seconds"] > max_duration:
        return {"status": "too_long"}
    return details


def main(argv=None, *, after_acquisition=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("platform", choices=URLS)
    parser.add_argument("url", help="Exact canonical HTTPS publication URL")
    parser.add_argument("--review", action="store_true", help="Probe tracks and review local playback before cleanup")
    parser.add_argument("--scratch-dir", help="Existing empty absolute directory owned and removed by the caller")
    parser.add_argument("--probe", action="store_true", help="Independently validate duration and video and audio tracks with ffprobe, reporting their codecs")
    parser.add_argument("--gemini", action="store_true", help="Use the smaller Instagram inline transcription size cap")
    args = parser.parse_args(argv)
    if not re.fullmatch(URLS[args.platform], args.url, re.ASCII):
        parser.error("URL must be an original publication URL for the selected platform")
    if args.gemini and args.platform != "instagram":
        parser.error("--gemini requires Instagram")
    max_bytes = TIKTOK_MAX_BYTES if args.platform == "tiktok" else GEMINI_MAX_BYTES if args.gemini else MAX_BYTES

    if args.review:
        ffprobe, ffplay = shutil.which("ffprobe"), shutil.which("ffplay")
        if not (ffprobe and ffplay and sys.stdin.isatty()):
            parser.error("--review requires ffprobe, ffplay, and an interactive terminal")

    probe_binary = shutil.which("ffprobe") if args.probe else None
    if args.probe and not probe_binary:
        parser.error("--probe requires ffprobe")
    if args.scratch_dir is not None:
        try:
            check_scratch_directory(args.scratch_dir)
        except ValueError as error:
            parser.error(str(error))

    started = monotonic()
    with scratch_directory(args.scratch_dir) as scratch:
        previous_limit = resource.getrlimit(resource.RLIMIT_FSIZE)
        soft, hard = previous_limit
        previous_handler = signal.getsignal(signal.SIGALRM)
        if soft != resource.RLIM_INFINITY and soft < max_bytes:
            # A lower trusted host limit prevents us from offering the configured size.
            # Leave it in place and report a configuration failure instead of the advertised ceiling.
            print(json.dumps({"status": "acquisition_failed"}))
            return 1
        resource.setrlimit(resource.RLIMIT_FSIZE, (max_bytes, hard))
        try:
            signal.signal(signal.SIGALRM, expire)
            try:
                previous_timer = signal.setitimer(signal.ITIMER_REAL, TIMEOUT)
                try:
                    with guarded(args.platform) as egress:
                        result = acquire(args.platform, args.url, scratch, max_bytes)
                except AccessDenied as error:
                    result = {"status": "access_denied", **denial_diagnostic(error)}
                    # A destination refused by the local network policy is not a platform denial.
                    if egress.blocked:
                        result = {"status": "egress_blocked"}
                except Deadline:
                    result = {"status": "timeout"}
                except (DownloadError, UnavailableVideoError, TransportError, OSError) as error:
                    result = {"status": acquisition_error_status(error)}
                finally:
                    signal.setitimer(signal.ITIMER_REAL, 0)
                    signal.signal(signal.SIGALRM, previous_handler)
                    signal.setitimer(signal.ITIMER_REAL, *previous_timer)
            finally:
                signal.signal(signal.SIGALRM, previous_handler)
        finally:
            resource.setrlimit(resource.RLIMIT_FSIZE, previous_limit)
        acquisition_elapsed = monotonic() - started
        if result["status"] == "downloaded" and args.probe:
            result.update(validate_tracks(scratch / "clip.mp4", probe_binary, MAX_DURATION if args.platform == "instagram" else None))
        if result["status"] == "downloaded":
            if args.review:
                result.update(review_media(scratch / "clip.mp4", ffprobe, ffplay))
            if after_acquisition is not None:
                result.update(after_acquisition(scratch / "clip.mp4"))
                result["total_elapsed_seconds"] = round(monotonic() - started, 3)

    result.update(
        platform=args.platform,
        elapsed_seconds=round(acquisition_elapsed, 3),
        peak_rss_kib=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
    )
    print(json.dumps(result))
    return 0 if result["status"] == "downloaded" and (
        (not args.review or result.get("media_identity_and_audio_intelligibility") == "operator_confirmed")
        and (after_acquisition is None or result.get("transcription_status") == "pass")
    ) else 1


if __name__ == "__main__":
    os.umask(0o077)
    raise SystemExit(main())
