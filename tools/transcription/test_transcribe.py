"""Offline checks with a fake model. No network, no faster-whisper, no platform access."""
from contextlib import redirect_stdout
from io import StringIO
import json
import shutil
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parent))
import whisper_transcribe as runner

root = Path(tempfile.mkdtemp(prefix="verificamente-transcribe-test-"))
model_dir = root / "model"
model_dir.mkdir()
for name in runner.MODEL_FILES:
    (model_dir / name).write_bytes(b"x")
media = root / "clip.mp4"
media.write_bytes(b"\0\0\0\014ftypisom")


class FakeModel:
    def __init__(self, segments, error=None):
        self.segments, self.error, self.calls = segments, error, 0

    def transcribe(self, path, **options):
        self.calls += 1
        assert options == dict(language="es", vad_filter=True, beam_size=5, condition_on_previous_text=False), options
        if self.error:
            raise self.error
        return iter(SimpleNamespace(start=a, end=b, text=t) for a, b, t in self.segments), SimpleNamespace(language="es")


def run(segments=(), *, model=None, factory=None, media_path=media, duration="10", model_path=model_dir):
    model = model or FakeModel(segments)
    out = StringIO()
    with redirect_stdout(out):
        code = runner.main(["--media", str(media_path), "--duration", duration, "--model-dir", str(model_path)],
                           model_factory=factory or (lambda _: model))
    return code, json.loads(out.getvalue()), model


code, out, model = run([(0.0, 1.5, " No es así. "), (1.5, 99.0, "Segunda  frase."), (99.0, 99.5, "  ")])
assert code == 0 and model.calls == 1, "exactly one pass"
assert out == {"status": "transcribed", "segments": [
    {"start": 0.0, "end": 1.5, "text": "No es así."}, {"start": 1.5, "end": 10.25, "text": "Segunda frase."}]}, out

code, out, _ = run([])
assert code == 0 and out == {"status": "no_intelligible_speech", "segments": []}
code, out, _ = run([(0.0, 1.0, "   ")])
assert code == 0 and out["status"] == "no_intelligible_speech"
code, out, _ = run([(2.0, 1.0, "revés")])
assert code == 1 and out == {"status": "error", "reason": "invalid_output"}
code, out, _ = run(model=FakeModel([], error=RuntimeError("private failure")))
assert code == 1 and out == {"status": "error", "reason": "processing_failed"}
assert "private failure" not in json.dumps(out)
def broken(_): raise OSError("secret path /x")
code, out, _ = run(factory=broken)
assert code == 1 and out == {"status": "error", "reason": "model_load_failed"}
code, out, _ = run(model_path=root / "absent")
assert code == 1 and out["reason"] == "missing_model"
(model_dir / "model.bin").unlink()
code, out, _ = run()
assert code == 1 and out["reason"] == "missing_model"
(model_dir / "model.bin").write_bytes(b"x")
code, out, _ = run(media_path=root / "absent.mp4")
assert code == 1 and out["reason"] == "invalid_media"
for bad in ("0", "-1", "nan", "inf"):
    code, out, _ = run(duration=bad)
    assert code == 1 and out["reason"] == "invalid_media", bad
for duration in ("179.999", "180"):
    assert run(duration=duration)[0] == 0
assert run(duration="180.001")[1]["reason"] == "too_long"
for delta in (-1, 0, 1):
    with media.open("r+b") as file:
        file.truncate(runner.LIMITS["whisperMaxBytes"] + delta)
    code, out, _ = run()
    assert code == int(delta > 0) and (delta <= 0 or out["reason"] == "too_large")
media.write_bytes(b"\0\0\0\014ftypisom")

# The production path reports a missing faster-whisper installation instead of crashing (system Python has none).
try:
    import faster_whisper  # noqa: F401
except ImportError:
    out = StringIO()
    with redirect_stdout(out):
        code = runner.main(["--media", str(media), "--duration", "10", "--model-dir", str(model_dir)])
    assert code == 1 and json.loads(out.getvalue()) == {"status": "error", "reason": "missing_dependency"}

# Network use is refused once the runner has armed its audit hook.
import socket
try:
    socket.getaddrinfo("example.invalid", 80)
except RuntimeError as error:
    assert str(error) == "network_blocked"
else:
    raise AssertionError("network was not blocked")
shutil.rmtree(root, ignore_errors=True)
print("whisper_transcribe: all checks passed")
