#!/usr/bin/env python3
"""Internal HTTP service for hosted audiovisual analysis: acquire one Reel, then transcribe it.

It runs the same two command-line tools as the local path and returns their raw outcomes, so the Node
application keeps the only interpretation of them. It has no public route: the application reaches it
through a service binding. Media stays in a private temporary directory that is removed after each request,
and nothing about a request is logged.
"""
import hashlib
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import pwd
import re
import select
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
from time import monotonic

TOOLS = Path(__file__).resolve().parents[1]
ACQUIRE = TOOLS / "media-acquisition" / "acquire.py"
YTDLP = TOOLS / "media-acquisition" / "yt-dlp"
TRANSCRIBE = TOOLS / "transcription" / "whisper_transcribe.py"
MODEL = TOOLS / "transcription" / "models" / "faster-whisper-small"
LIMITS = json.loads((TOOLS / "media-limits.json").read_text())

# The canonical form produced by the application. Authorization of the publication happens there.
CANONICAL_REEL = re.compile(r"https://www\.instagram\.com/reels/[A-Za-z0-9_-]{1,64}")
ACQUISITION_DEADLINE = 50
# One or two hosted vCPUs are much slower than the validated local machine. The application's budget
# for this service (src/lib/media/remote-transcription.ts) covers both deadlines.
TRANSCRIPTION_DEADLINE = 180
MAX_REQUEST_BYTES = 512
MAX_REPORT_BYTES = 16 * 1024
MAX_TRANSCRIPT_BYTES = 256 * 1024
UNPRIVILEGED_USER = "app"
# Shared with the application (src/lib/media/remote-transcription.ts). Never logged or passed to the tools.
TOKEN_VARIABLE = "TRANSCRIPTION_SERVICE_TOKEN"
TOKEN_HEADER = "X-VerificaMente-Service-Key"
TOKEN_PATTERN = re.compile(r"[\x21-\x7e]{32,256}")
# The platform allows 30 seconds after SIGTERM. Killing the tools and removing the scratch takes under one.
SHUTDOWN_WAIT = 10

# One acquisition and transcription per instance: both are memory and CPU bound.
busy = threading.Lock()
stopping = threading.Event()


class IsolationError(Exception):
    """The tools cannot be separated from this server, so none may run."""


def disconnected(connection):
    """True once the caller has closed its side. The request body was already consumed."""
    if connection is None or not select.select([connection], [], [], 0)[0]:
        return False
    try:
        return connection.recv(1, socket.MSG_PEEK) == b""
    except OSError:
        return True


def run_child(args, scratch, extra_env, deadline, max_stdout, connection=None, identity=None):
    """Run one tool with a scrubbed environment in its own process group. Always reaps the whole group."""
    outcome = {"code": None, "expired": False, "overflow": False, "stdout": ""}
    env = {"PATH": "/usr/bin:/bin", "HOME": str(scratch), "LC_ALL": "C", **extra_env}
    try:
        child = subprocess.Popen(args, cwd=scratch, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                 stderr=subprocess.DEVNULL, start_new_session=True, **(identity or {}))
    except OSError:
        return outcome, False
    end, output, aborted, closed = monotonic() + deadline, bytearray(), False, False
    try:
        while True:
            if monotonic() >= end:
                outcome["expired"] = True
                break
            if stopping.is_set() or disconnected(connection):
                aborted = True
                break
            if closed:
                # Stdout is closed. The child may still be exiting.
                try:
                    child.wait(timeout=0.2)
                    break
                except subprocess.TimeoutExpired:
                    continue
            if select.select([child.stdout], [], [], 0.2)[0]:
                chunk = os.read(child.stdout.fileno(), 65536)
                closed = not chunk
                output += chunk
                if len(output) > max_stdout:
                    outcome["overflow"] = True
                    break
    finally:
        try:
            os.killpg(child.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            pass
        child.wait()
        child.stdout.close()
    if not (outcome["expired"] or outcome["overflow"] or aborted):
        outcome["code"] = child.returncode if child.returncode >= 0 else None
        outcome["stdout"] = output.decode("utf-8", "replace")
    return outcome, aborted


def downloaded_duration(outcome):
    """The verified duration when acquisition produced a usable clip, else None."""
    try:
        report = json.loads(outcome["stdout"])
        duration = float(report["verified_duration_seconds"])
        usable = outcome["code"] == 0 and report["status"] == "downloaded"
    except (ValueError, KeyError, TypeError):
        return None
    return duration if usable and math.isfinite(duration) and 0 < duration <= LIMITS["maxDurationSeconds"] else None


def unprivileged_identity():
    """The tools' account, or None when this server cannot switch to it. A server that is not root would share
    its account with the tools, which could then read its environment and the service secret."""
    if os.geteuid() != 0:
        return None
    try:
        account = pwd.getpwnam(UNPRIVILEGED_USER)
    except KeyError:
        return None
    if account.pw_uid == 0:
        return None
    return {"user": account.pw_uid, "group": account.pw_gid, "extra_groups": []}


def isolation_works():
    """Start a real process as the tools' account. A sandbox that refuses the switch fails here."""
    identity = unprivileged_identity()
    if identity is None:
        return False
    try:
        probe = subprocess.run(["/usr/bin/id", "-u"], capture_output=True, timeout=5, env={}, **identity)
    except (OSError, subprocess.SubprocessError):
        return False
    return probe.stdout.strip() == str(identity["user"]).encode()


def child_identity(scratch):
    """Give the scratch directory to the tools' account and return the arguments that run them as it."""
    identity = unprivileged_identity()
    if identity is None:
        raise IsolationError()
    os.chown(scratch, identity["user"], identity["group"])
    return identity


def process(url, connection=None):
    """Acquire then transcribe. Returns None when the caller has gone away."""
    with tempfile.TemporaryDirectory(prefix="verificamente-media-", dir="/tmp") as scratch:
        identity = child_identity(scratch)
        acquisition, aborted = run_child(
            [sys.executable, "-IB", str(ACQUIRE), "instagram", url, "--scratch-dir", scratch, "--probe"],
            scratch, {}, ACQUISITION_DEADLINE, MAX_REPORT_BYTES, connection, identity)
        if aborted:
            return None
        duration = downloaded_duration(acquisition)
        if duration is None:
            return {"acquisition": acquisition}
        threads = str(min(len(os.sched_getaffinity(0)), 4))
        transcription, aborted = run_child(
            [sys.executable, "-IB", str(TRANSCRIBE), "--media", str(Path(scratch) / "clip.mp4"),
             "--duration", repr(duration), "--model-dir", str(MODEL)],
            scratch, {"HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "OMP_NUM_THREADS": threads,
             # ONNX Runtime (used by the speech filter) sends telemetry to Microsoft unless it is told not to.
             "ORT_DISABLE_TELEMETRY": "1"},
            TRANSCRIPTION_DEADLINE, MAX_TRANSCRIPT_BYTES, connection, identity)
        return None if aborted else {"acquisition": acquisition, "transcription": transcription}


def service_token():
    value = os.environ.get(TOKEN_VARIABLE, "")
    return value if TOKEN_PATTERN.fullmatch(value) else None


def authorized(supplied, expected):
    # Digests have one length, so the comparison leaks nothing about the secret.
    digest = lambda value: hashlib.sha256(value.encode("latin-1", "replace")).digest()
    return hmac.compare_digest(digest(supplied), digest(expected))


def ready():
    return service_token() is not None and isolation_works() and bool(shutil.which("ffprobe")) and YTDLP.is_file() and all(
        (MODEL / name).is_file() for name in ("model.bin", "config.json", "tokenizer.json", "vocabulary.txt"))


class Handler(BaseHTTPRequestHandler):
    # A caller that stops sending must not hold a thread.
    timeout = 15

    def log_message(self, *_):
        pass

    def reply(self, status, body):
        payload = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path != "/health":
            return self.reply(404, {"error": "not_found"})
        ok = ready()
        self.reply(200 if ok else 503, {"ready": ok})

    def read_url(self):
        length = self.headers.get("Content-Length", "")
        if self.headers.get_content_type() != "application/json" or not (length.isascii() and length.isdigit()):
            return None
        if not 0 < int(length) <= MAX_REQUEST_BYTES:
            return None
        try:
            body = json.loads(self.rfile.read(int(length)))
        except (ValueError, OSError):
            return None
        if not isinstance(body, dict) or set(body) != {"url"} or not isinstance(body["url"], str):
            return None
        return body["url"] if CANONICAL_REEL.fullmatch(body["url"]) else None

    def refuse(self, status, error):
        # Drain a small body so the client can read the reply instead of a connection reset.
        length = self.headers.get("Content-Length", "")
        if length.isascii() and length.isdigit():
            try:
                self.rfile.read(min(int(length), MAX_REQUEST_BYTES))
            except OSError:
                return
        self.reply(status, {"error": error})

    def do_POST(self):
        # Authentication first: nothing below runs, reads or allocates for an unauthenticated caller.
        expected = service_token()
        if expected is None:
            return self.refuse(503, "not_ready")
        if not authorized(self.headers.get(TOKEN_HEADER, ""), expected):
            return self.refuse(401, "unauthorized")
        if self.path != "/transcribe":
            return self.refuse(404, "not_found")
        url = self.read_url()
        if url is None:
            return self.reply(400, {"error": "invalid_request"})
        if not busy.acquire(blocking=False):
            return self.reply(429, {"error": "busy"})
        try:
            if stopping.is_set() or not ready():
                return self.reply(503, {"error": "not_ready"})
            result = process(url, self.connection)
            if result is not None:
                self.reply(200, result)
            elif stopping.is_set():
                self.reply(503, {"error": "stopping"})
        except IsolationError:
            self.reply(503, {"error": "not_ready"})
        except OSError:
            try:
                self.reply(500, {"error": "failed"})
            except OSError:
                pass
        finally:
            busy.release()


class Server(ThreadingHTTPServer):
    # A stalled connection must not delay shutdown. `main` waits for the one request that holds resources.
    daemon_threads = True


def main():
    os.umask(0o077)
    server = Server(("0.0.0.0", int(os.environ.get("PORT") or "80")), Handler)

    def terminate(*_):
        stopping.set()
        threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, terminate)
    server.serve_forever()
    server.server_close()
    # The active request sees `stopping`, kills its process group and removes its scratch directory.
    busy.acquire(timeout=SHUTDOWN_WAIT)


if __name__ == "__main__":
    main()
