"""Offline checks of the internal service over loopback, with fake acquisition and transcription tools."""
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time

sys.path.insert(0, str(Path(__file__).resolve().parent))
import service

reel = "https://www.instagram.com/reels/Demo01"
root = Path(tempfile.mkdtemp(prefix="verificamente-service-test-"))
seen = root / "seen.jsonl"
pids = root / "pids"
TOKEN = "synthetic-service-token-0123456789abcdef"
os.environ[service.TOKEN_VARIABLE] = TOKEN

FAKE_ACQUIRE = """
import json, os, sys, time
from pathlib import Path
scratch = Path(sys.argv[sys.argv.index("--scratch-dir") + 1])
with open({seen!r}, "a") as log:
    log.write(json.dumps({{"tool": "acquire", "argv": sys.argv[1:], "scratch": str(scratch), "env": sorted(os.environ)}}) + "\\n")
mode = Path({mode!r}).read_text()
if mode == "slow":
    import subprocess
    helper = subprocess.Popen(["/usr/bin/sleep", "30"])
    Path({pids!r}).write_text(f"{{os.getpid()}} {{helper.pid}}")
    time.sleep(30)
(scratch / "clip.mp4").write_bytes(b"synthetic")
if mode == "gated":
    print(json.dumps({{"status": "access_denied", "denial_kind": "access_interstitial",
                      "denial_trigger": "form", "denial_step": "publication"}}))
    sys.exit(1)
if mode == "denied":
    print(json.dumps({{"status": "access_denied", "http_status": 403}}))
    sys.exit(1)
print(json.dumps({{"status": "downloaded", "verified_duration_seconds": 12.5}}))
"""
FAKE_TRANSCRIBE = """
import json, os, sys
with open({seen!r}, "a") as log:
    log.write(json.dumps({{"tool": "transcribe", "argv": sys.argv[1:], "env": sorted(os.environ)}}) + "\\n")
print(json.dumps({{"status": "transcribed", "segments": [{{"start": 0, "end": 1, "text": "Señal sintética."}}]}}, ensure_ascii=False))
"""
mode = root / "mode"
mode.write_text("ok")
service.ACQUIRE = root / "acquire.py"
service.TRANSCRIBE = root / "transcribe.py"
service.ACQUIRE.write_text(FAKE_ACQUIRE.format(seen=str(seen), mode=str(mode), pids=str(pids)))
service.TRANSCRIBE.write_text(FAKE_TRANSCRIBE.format(seen=str(seen)))
real_ready, real_identity = service.ready, service.child_identity
service.ready = lambda: True
# The tests are not root. Isolation itself is checked separately below and in the container.
service.child_identity = lambda scratch: {}

server = service.Server(("127.0.0.1", 0), service.Handler)
thread = threading.Thread(target=server.serve_forever)
thread.start()


def headers(content_type="application/json", token=TOKEN):
    return {"Content-Type": content_type, **({} if token is None else {service.TOKEN_HEADER: token})}


def call(body=None, method="POST", path="/transcribe", content_type="application/json", token=TOKEN, address=None):
    client = HTTPConnection(*(address or server.server_address), timeout=20)
    payload = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
    client.request(method, path, body=payload, headers=headers(content_type, token) if payload else {})
    response = client.getresponse()
    result = response.status, json.loads(response.read())
    client.close()
    return result


def log():
    entries = [json.loads(line) for line in seen.read_text().splitlines()] if seen.exists() else []
    seen.unlink(missing_ok=True)
    return entries


def scratches():
    return set(Path("/tmp").glob("verificamente-media-*"))


def alive(pid):
    try:
        return Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()[0] != "Z"
    except OSError:
        return False


def gone(running, timeout=5):
    end = time.monotonic() + timeout
    while any(map(alive, running)) and time.monotonic() < end:
        time.sleep(0.05)
    return not any(map(alive, running))


try:
    before = scratches()
    assert call(method="GET", path="/health") == (200, {"ready": True})
    assert call(method="GET", path="/")[0] == 404
    for bad in ({}, {"url": reel, "extra": 1}, {"url": 1}, {"url": reel + "/"}, {"url": reel + "?a=1"},
                {"url": "https://instagram.com.evil.test/reels/Demo01"}, {"url": "http://www.instagram.com/reels/Demo01"},
                {"url": "https://www.instagram.com/reels/" + "x" * 600}, b"not json"):
        assert call(bad) == (400, {"error": "invalid_request"}), bad
    assert call({"url": reel}, content_type="text/plain")[0] == 400
    assert log() == [], "invalid requests reach no tool"

    # Missing or wrong credentials are refused before any scratch directory or tool.
    for token in (None, "", "x" * len(TOKEN), TOKEN[:-1], TOKEN + "x", "é" * 40):
        assert call({"url": reel}, token=token) == (401, {"error": "unauthorized"}), token
    assert call({"url": reel}, path="/other", token=None)[0] == 401
    for configured in (None, "", "too-short"):
        os.environ.pop(service.TOKEN_VARIABLE, None)
        if configured is not None:
            os.environ[service.TOKEN_VARIABLE] = configured
        assert call({"url": reel}) == (503, {"error": "not_ready"}), configured
        assert not real_ready()
    os.environ[service.TOKEN_VARIABLE] = TOKEN
    assert log() == [] and scratches() <= before, "a refused caller allocated something"

    # A server that cannot switch to the tools' account runs none of them.
    service.child_identity = real_identity
    if os.geteuid() != 0:
        assert service.unprivileged_identity() is None and not service.isolation_works() and not real_ready()
        assert call({"url": reel}) == (503, {"error": "not_ready"})
        assert log() == [] and scratches() <= before
    service.child_identity = lambda scratch: {}

    status, result = call({"url": reel})
    assert status == 200 and set(result) == {"acquisition", "transcription"}, result
    assert result["acquisition"]["code"] == 0 and result["transcription"]["code"] == 0
    assert "Señal sintética." in result["transcription"]["stdout"]
    acquisition, transcription = log()
    assert acquisition["argv"][:2] == ["instagram", reel] and "--probe" in acquisition["argv"]
    assert transcription["argv"][transcription["argv"].index("--duration") + 1] == "12.5"
    for entry in (acquisition, transcription):
        assert set(entry["env"]) <= {"PATH", "HOME", "LC_ALL", "LC_CTYPE", "HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE", "OMP_NUM_THREADS", "ORT_DISABLE_TELEMETRY"}, entry["env"]
    assert "ORT_DISABLE_TELEMETRY" in transcription["env"]
    assert not Path(acquisition["scratch"]).exists()

    mode.write_text("denied")
    status, result = call({"url": reel})
    assert status == 200 and set(result) == {"acquisition"} and result["acquisition"]["code"] == 1
    assert [entry["tool"] for entry in log()] == ["acquire"]

    # Denial diagnostics cross the service inside the tool's own report.
    mode.write_text("gated")
    status, result = call({"url": reel})
    report = json.loads(result["acquisition"]["stdout"])
    assert status == 200 and (report["denial_trigger"], report["denial_step"]) == ("form", "publication"), result
    assert [entry["tool"] for entry in log()] == ["acquire"]

    # A second request is refused while one runs, and the deadline kills the whole process group.
    mode.write_text("slow")
    service.ACQUISITION_DEADLINE = 1
    first = []
    running = threading.Thread(target=lambda: first.append(call({"url": reel})))
    running.start()
    time.sleep(0.4)
    assert call({"url": reel}) == (429, {"error": "busy"})
    running.join(timeout=10)
    assert first[0][0] == 200 and first[0][1] == {"acquisition": {"code": None, "expired": True, "overflow": False, "stdout": ""}}, first
    log()
    assert gone([int(pid) for pid in pids.read_text().split()]), "the deadline left a helper process"

    # A caller that goes away cancels the running tool and releases the instance.
    service.ACQUISITION_DEADLINE = 20
    client = HTTPConnection(*server.server_address, timeout=20)
    client.request("POST", "/transcribe", body=json.dumps({"url": reel}), headers=headers())
    time.sleep(0.5)
    client.close()
    started = time.monotonic()
    while service.busy.locked() and time.monotonic() - started < 5:
        time.sleep(0.05)
    assert not service.busy.locked(), "cancellation did not release the service"
    assert scratches() <= before, "scratch left behind"

    # SIGTERM during processing: the whole process group dies, the scratch is removed and the process exits.
    log()
    pids.unlink(missing_ok=True)
    with socket.create_server(("127.0.0.1", 0)) as free:
        port = free.getsockname()[1]
    wrapper = root / "serve.py"
    wrapper.write_text(f"""
import sys
from pathlib import Path
sys.path.insert(0, {str(Path(__file__).resolve().parent)!r})
import service
service.ACQUIRE = Path({str(service.ACQUIRE)!r})
service.ready = lambda: True
service.child_identity = lambda scratch: {{}}
service.main()
""")
    hosted = subprocess.Popen([sys.executable, "-IB", str(wrapper)], env={**os.environ, "PORT": str(port)})
    try:
        end = time.monotonic() + 5
        while time.monotonic() < end:
            try:
                socket.create_connection(("127.0.0.1", port), timeout=1).close()
                break
            except OSError:
                time.sleep(0.05)
        replies = []
        pending = threading.Thread(target=lambda: replies.append(call({"url": reel}, address=("127.0.0.1", port))))
        pending.start()
        end = time.monotonic() + 5
        while not (pids.exists() and len(pids.read_text().split()) == 2) and time.monotonic() < end:
            time.sleep(0.05)
        running = [int(pid) for pid in pids.read_text().split()]
        scratch = Path(log()[0]["scratch"])
        assert scratch.exists() and all(map(alive, running))
        started = time.monotonic()
        hosted.send_signal(signal.SIGTERM)
        assert hosted.wait(timeout=8) == 0
        assert time.monotonic() - started < 5, "shutdown was slow"
        pending.join(timeout=5)
        assert replies == [(503, {"error": "stopping"})], replies
        assert not scratch.exists() and gone(running), "shutdown left media or processes behind"
    finally:
        hosted.kill()
        hosted.wait()
finally:
    server.shutdown()
    server.server_close()
    thread.join()
    shutil.rmtree(root, ignore_errors=True)
print("service: authentication, validation, isolation, scrubbed environment, cleanup, busy, deadline, cancellation and SIGTERM checks passed")
