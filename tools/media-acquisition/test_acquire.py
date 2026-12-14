"""Synthetic CLI controls. Block network and subprocess execution."""
from contextlib import redirect_stderr, redirect_stdout
from io import BytesIO, StringIO
import json
from pathlib import Path
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
def offline(event, args):
    if (event.startswith("socket.") and event != "socket.__new__") or event == "subprocess.Popen":
        raise AssertionError(event)

sys.addaudithook(offline)
import acquire
from yt_dlp import YoutubeDL
from yt_dlp.networking.common import Response

tik = "https://www.tiktok.com/@demo/video/123"
reel = "https://www.instagram.com/reels/Demo01"
media = "https://media.example.invalid/demo.mp4"
payload = b"\x00\x00\x00\x0cftypisom"
item = {"desc": "synthetic", "video": {"playAddr": media, "duration": 15}}
page = b'<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">' + json.dumps({
    "__DEFAULT_SCOPE__": {"webapp.video-detail": {"statusCode": 0, "itemInfo": {"itemStruct": item}}}
}).encode() + b"</script>"

def run(args):
    stdout = StringIO()
    with redirect_stdout(stdout):
        code = acquire.main(args)
    return code, json.loads(stdout.getvalue())

requests = []
def fake_network(self, req):
    url = req if isinstance(req, str) else req.url
    requests.append(url)
    body = {tik: page, media: payload}[url]
    return Response(BytesIO(body), url, {"Content-Length": str(len(body))})

before = set(Path("/tmp").glob("verificamente-acquire-*"))
with patch.object(YoutubeDL, "urlopen", fake_network):
    code, report = run(["tiktok", tik])
assert (code, report["status"], report["size_bytes"], report["duration_seconds"]) == (0, "downloaded", 12, 15)
assert requests == [tik, media], requests

for url in (reel, reel.replace("/reels/", "/reel/")):
    with patch.object(YoutubeDL, "urlopen", return_value=Response(BytesIO(b""), url, {}, 403)) as denied:
        code, report = run(["instagram", url])
    assert (code, report["status"], denied.call_count) == (1, "access_denied", 1)
    assert report["denial_kind"] == "http_denial" and report["http_status"] == 403

with redirect_stderr(StringIO()):
    for bad in ("https://instagram.com.evil.test/reels/X", reel + "?source=extra"):
        try:
            acquire.main(["instagram", bad])
        except SystemExit as error:
            assert error.code == 2
        else:
            raise AssertionError("invalid URL accepted")

def partial_then_fail(platform, url, directory, max_bytes):
    with (directory / "clip.part").open("wb") as handle:
        handle.seek(max_bytes - 1)
        handle.write(b"x")
        handle.write(b"y")
        handle.flush()
with patch.object(acquire, "acquire", partial_then_fail):
    assert run(["tiktok", tik])[1]["status"] == "too_large"

def fail_below_ceiling(platform, url, directory, max_bytes):
    (directory / "clip.part").write_bytes(b"partial")
    raise OSError("synthetic")
with patch.object(acquire, "acquire", fail_below_ceiling):
    assert run(["tiktok", tik])[1]["status"] == "acquisition_failed"

# The real pinned downloader refuses a declared oversize file before writing it.
def oversized_network(self, req):
    url = req if isinstance(req, str) else req.url
    if url == tik:
        return Response(BytesIO(page), url, {"Content-Length": str(len(page))})
    return Response(BytesIO(payload), url, {"Content-Length": str(acquire.TIKTOK_MAX_BYTES + 1)})
with patch.object(YoutubeDL, "urlopen", oversized_network):
    code, report = run(["tiktok", tik])
assert (code, report["status"]) == (1, "too_large"), report

def unknown_error_at_ceiling(platform, url, directory, max_bytes):
    with (directory / "clip.mp4.part").open("wb") as handle:
        handle.truncate(max_bytes)
    raise OSError("unknown, private failure")

with patch.object(acquire, "acquire", unknown_error_at_ceiling):
    assert run(["instagram", reel])[1]["status"] == "acquisition_failed"

with patch.object(acquire, "acquire", side_effect=acquire.TransportError(cause=TimeoutError("private socket"))):
    assert run(["instagram", reel])[1]["status"] == "timeout"

def hard_cap_write(platform, url, directory, max_bytes):
    expected = acquire.GEMINI_MAX_BYTES if "--gemini" in argv else acquire.MAX_BYTES
    assert max_bytes == expected
    assert acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE)[0] == expected
    with (directory / "clip.mp4").open("wb", buffering=0) as handle:
        handle.seek(max_bytes - 1)
        assert handle.write(b"x") == 1
        handle.write(b"y")

inherited_limit = acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE)
for argv in (["instagram", reel], ["instagram", reel, "--gemini"]):
    with patch.object(acquire, "acquire", hard_cap_write):
        assert run(argv)[1]["status"] == "too_large"
    assert acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE) == inherited_limit

# Exercise the pinned downloader when HTTP omits Content-Length and OS reports EFBIG mid-write.
unknown_length = BytesIO(payload + b"x" * (acquire.GEMINI_MAX_BYTES - len(payload) + 1))
with (
    patch.object(acquire.FailClosedYoutubeDL, "extract_info", return_value={
        "id": "synthetic", "title": "Synthetic", "ext": "mp4", "url": media, "protocol": "https",
    }),
    patch.object(YoutubeDL, "urlopen", return_value=Response(unknown_length, media, {})) as request,
):
    assert run(["instagram", reel, "--gemini"])[1]["status"] == "too_large"
    request.assert_called_once()
assert acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE) == inherited_limit

def partial_then_wait(platform, url, directory, max_bytes):
    import time
    (directory / "clip.part").write_bytes(b"partial")
    time.sleep(1)
with patch.object(acquire, "acquire", partial_then_wait), patch.object(acquire, "TIMEOUT", 0.01):
    assert run(["tiktok", tik])[1]["status"] == "timeout"
assert before == set(Path("/tmp").glob("verificamente-acquire-*"))
print("PASS: synthetic MP4 download, 2 Instagram path denials, 2 invalid URLs, file ceiling, timeout and cleanup")

from io import StringIO
from subprocess import CompletedProcess
from tempfile import TemporaryDirectory

assert acquire.denial_diagnostic(acquire.AccessDenied("Platform requires login or account access")) == {"denial_kind": "login_required"}
assert acquire.denial_diagnostic(acquire.AccessDenied("TikTok requested challenge handling")) == {"denial_kind": "challenge"}
assert acquire.denial_diagnostic(acquire.AccessDenied("raw private text")) == {"denial_kind": "other_restriction"}

# Denial diagnostics through the pinned Instagram extractor: home, access ruling, then publication page.
home = "https://www.instagram.com/"
publication = "https://www.instagram.com/p/Demo01"
bootstrap = b'<script id="__eqmc">{"l":"offline-fixture"}</script>'
titled = b"<html><title>Login - synthetic</title></html>"
login_form = b'<form action="/accounts/login/ajax/"></form>'
product = {"pk": "1", "media_type": 2, "video_versions": [{"url": media, "width": 480, "height": 854, "type": 101}]}
entry = ["RelayPrefetchedStreamCache", None, None, [None, {"__bbox": {"result": {"data": {
    "xig_polaris_media": {"if_not_gated_logged_out": product}}}}}]]
public_page = b'<html><title>Synthetic on Instagram</title><script data-sjs>' + json.dumps(
    {"require": [[None, None, None, [{"__bbox": {"require": [entry]}}]]]}).encode() + b"</script></html>"


def instagram_report(gated_step=None, body=None, final_url=None, status=200, page=public_page):
    requested = []

    def answer(self, request):
        url = request if isinstance(request, str) else request.url
        step = "home" if url == home else "ruling" if "get_ruling_for_content" in url else \
            "publication" if url == publication else "media"
        requested.append(step)
        content = {"home": bootstrap, "ruling": b'{"status":"ok"}', "publication": page, "media": payload}[step]
        if step != gated_step:
            return Response(BytesIO(content), url, {"Content-Length": str(len(content))})
        return Response(BytesIO(content if body is None else body), final_url or url, {}, status)

    with patch.object(YoutubeDL, "urlopen", answer):
        code, report = run(["instagram", reel])
    return code, report, requested


steps = ["home", "ruling", "publication"]
for index, step in enumerate(steps):
    for trigger, kind, gate in (
        ("path", "access_interstitial", {"final_url": "https://www.instagram.com/challenge/"}),
        # Current behavior, unchanged: only a login path without a trailing slash is labelled login_required.
        ("path", "access_interstitial", {"final_url": "https://www.instagram.com/accounts/login/?next=%2F"}),
        ("path", "login_required", {"final_url": "https://www.instagram.com/accounts/login"}),
        ("title", "access_interstitial", {"body": titled}),
        ("form", "access_interstitial", {"body": login_form}),
        (None, "http_denial", {"status": 403}),
    ):
        code, report, requested = instagram_report(step, **gate)
        assert (code, report["status"], report["denial_kind"]) == (1, "access_denied", kind), (step, trigger, report)
        assert (report.get("denial_trigger"), report["denial_step"]) == (trigger, step), (step, trigger, report)
        assert requested == steps[:index + 1], "a request followed a denial"

# Current behavior, documented and unchanged: a login form denies a page that otherwise yields its public media.
code, report, requested = instagram_report()
assert (code, report["status"], requested) == (0, "downloaded", [*steps, "media"]), report
assert "denial_trigger" not in report and "denial_step" not in report
code, report, requested = instagram_report(page=public_page.replace(b"</html>", login_form + b"</html>"))
assert (code, report["denial_kind"], report["denial_trigger"], report["denial_step"], requested) == (
    1, "access_interstitial", "form", "publication", steps), report

hostile = acquire.AccessDenied("raw private text", "https://private.invalid", "<html>")
assert acquire.denial_diagnostic(hostile) == {"denial_kind": "other_restriction"}
print("PASS: denial trigger and step attribution, login form on a public page")

commands = []
def fake_review_runner(args, **kwargs):
    commands.append(args)
    data = {"format": {"duration": "15.125"}, "streams": [
        {"codec_type": "video", "codec_name": "h264"},
        {"codec_type": "audio", "codec_name": "aac"},
    ]}
    return CompletedProcess(args, 0, json.dumps(data).encode())

with TemporaryDirectory() as folder:
    path = Path(folder) / "clip.mp4"
    path.write_bytes(payload)
    with (
        patch.object(acquire.subprocess, "run", fake_review_runner),
        patch.object(acquire.select, "select", return_value=([0], [], [])),
        patch.object(acquire.sys, "stdin", StringIO("yes\n")),
        redirect_stderr(StringIO()),
    ):
        result = acquire.review_media(path, "fake-ffprobe", "fake-ffplay")
    assert result["verified_duration_seconds"] == 15.125
    assert result["track_validation"] == "pass"
    assert result["media_identity_and_audio_intelligibility"] == "operator_confirmed"
    assert len(commands) == 2 and all(
        cmd[cmd.index("-protocol_whitelist") + 1] == "file" and cmd[-1] == str(path)
        for cmd in commands
    )
print("PASS: sanitized denial categories and mocked track probe plus in-scratch operator review")

original_limit = acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE)
original_handler = acquire.signal.getsignal(acquire.signal.SIGALRM)

def capped_acquisition(platform, url, directory, max_bytes):
    assert acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE)[0] == min(
        acquire.MAX_BYTES,
        original_limit[0] if original_limit[0] != acquire.resource.RLIM_INFINITY else acquire.MAX_BYTES,
    )
    return {"status": "downloaded"}

def failing_track_review(*args):
    assert acquire.resource.getrlimit(acquire.resource.RLIMIT_FSIZE) == original_limit
    assert acquire.signal.getsignal(acquire.signal.SIGALRM) == original_handler
    return {"track_validation": "probe_failed"}

with (
    patch.object(acquire, "acquire", capped_acquisition),
    patch.object(acquire, "review_media", failing_track_review),
    patch.object(acquire.shutil, "which", return_value="mock"),
    patch.object(acquire.sys.stdin, "isatty", return_value=True),
):
    code, report = run(["instagram", reel, "--review"])
assert code == 1 and report["track_validation"] == "probe_failed"

def killed_playback(args, **kwargs):
    if args[0] == "fake-ffplay":
        raise acquire.subprocess.CalledProcessError(-25, args)
    return fake_review_runner(args, **kwargs)

with patch.object(acquire.subprocess, "run", killed_playback):
    report = acquire.review_media(Path("/tmp/mock.mp4"), "fake-ffprobe", "fake-ffplay")
assert report["playback_exit_code"] == -25 and report["playback_signal"] == 25
assert before == set(Path("/tmp").glob("verificamente-acquire-*"))
print("PASS: acquisition cap, restored resource limit and signal handler before review, track-failure exit, sanitized SIGXFSZ")


# Caller-owned scratch directory and independent track validation.
from tempfile import TemporaryDirectory as CallerScratch

def write_clip(platform, url, directory, max_bytes):
    (directory / "clip.mp4").write_bytes(payload)
    return {"status": "downloaded"}

def probe_runner(streams, duration="41.47"):
    def run_probe(args, **kwargs):
        assert args[args.index("-protocol_whitelist") + 1] == "file" and kwargs["timeout"] == 10
        data = {"format": {"duration": duration}, "streams": streams}
        return CompletedProcess(args, 0, json.dumps(data).encode())
    return run_probe

h264, aac = {"codec_type": "video", "codec_name": "h264"}, {"codec_type": "audio", "codec_name": "aac"}
with CallerScratch() as folder:
    with (
        patch.object(acquire, "acquire", write_clip),
        patch.object(acquire.shutil, "which", return_value="/usr/bin/ffprobe"),
        patch.object(acquire.subprocess, "run", probe_runner([h264, aac])),
    ):
        code, report = run(["instagram", reel, "--scratch-dir", folder, "--probe"])
    assert code == 0 and report["track_validation"] == "pass" and report["verified_duration_seconds"] == 41.47
    assert (Path(folder) / "clip.mp4").is_file(), "caller-owned scratch must be left for the caller"

for streams in ([h264], [aac], []):
    with CallerScratch() as folder, (
        patch.object(acquire, "acquire", write_clip)
    ), patch.object(acquire.shutil, "which", return_value="/usr/bin/ffprobe"), (
        patch.object(acquire.subprocess, "run", probe_runner(streams))
    ):
        code, report = run(["instagram", reel, "--scratch-dir", folder, "--probe"])
    assert code == 1 and report["status"] == "invalid_media", report

# Codecs are reported, not judged: H.265 plus AAC passes the shared probe and is visible to the caller.
hevc = {"codec_type": "video", "codec_name": "hevc"}
with CallerScratch() as folder:
    with (
        patch.object(acquire, "acquire", write_clip),
        patch.object(acquire.shutil, "which", return_value="/usr/bin/ffprobe"),
        patch.object(acquire.subprocess, "run", probe_runner([hevc, aac])),
    ):
        code, report = run(["instagram", reel, "--scratch-dir", folder, "--probe"])
    assert code == 0 and report["track_validation"] == "pass", report
    assert report["verified_tracks"] == [{"type": "video", "codec": "hevc"}, {"type": "audio", "codec": "aac"}]

with CallerScratch() as folder:
    (Path(folder) / "leftover").write_text("x")
    with redirect_stderr(StringIO()):
        for bad in (folder, "relative/path", "/nonexistent-verificamente-scratch"):
            try:
                acquire.main(["instagram", reel, "--scratch-dir", bad])
            except SystemExit as error:
                assert error.code == 2
            else:
                raise AssertionError("unsafe scratch directory accepted")
with CallerScratch() as folder:
    Path(folder).chmod(0o755)
    try:
        acquire.check_scratch_directory(folder)
    except ValueError:
        pass
    else:
        raise AssertionError("non-private scratch directory accepted")
assert before == set(Path("/tmp").glob("verificamente-acquire-*"))
print("PASS: caller-owned scratch is preserved, track-presence probe reports codecs, unsafe scratch refused")

# ffprobe is authoritative even when extractor metadata is missing, understates, or overstates duration.
for metadata, actual, expected in [
    (None, "179.999", "downloaded"), (999, "180", "downloaded"), (12, "180.001", "too_long"),
    (None, "180.001", "too_long"), (12, "N/A", "invalid_media"),
]:
    def download_with_metadata(platform, url, directory, max_bytes):
        return {**write_clip(platform, url, directory, max_bytes), "duration_seconds": metadata}

    with (
        patch.object(acquire, "acquire", download_with_metadata),
        patch.object(acquire.shutil, "which", return_value="/usr/bin/ffprobe"),
        patch.object(acquire.subprocess, "run", probe_runner([h264, aac], actual)),
    ):
        code, report = run(["instagram", reel, "--probe"])
    assert (code, report["status"]) == (int(expected != "downloaded"), expected), report

with (
    patch.object(acquire, "acquire", write_clip),
    patch.object(acquire.shutil, "which", return_value="/usr/bin/ffprobe"),
    patch.object(acquire.subprocess, "run", probe_runner([h264, {**aac, "duration": "180.001"}], "180")),
):
    assert run(["instagram", reel, "--probe"])[1]["status"] == "too_long"

with (
    patch.object(acquire, "acquire", write_clip),
    patch.object(acquire.shutil, "which", return_value="/usr/bin/ffprobe"),
    patch.object(acquire.subprocess, "run", side_effect=acquire.subprocess.TimeoutExpired("ffprobe", 10)),
):
    assert run(["instagram", reel, "--probe"])[1]["status"] == "timeout"

for bound in (acquire.MAX_BYTES, acquire.GEMINI_MAX_BYTES):
    for delta, expected in [(-1, "downloaded"), (0, "downloaded"), (1, "too_large")]:
        def write_download(info):
            with (Path(folder) / "clip.mp4").open("wb") as handle:
                handle.write(payload)
                handle.truncate(bound + delta)

        with CallerScratch() as folder, (
            patch.object(acquire.FailClosedYoutubeDL, "extract_info", return_value={"ext": "mp4", "filesize_approx": bound + 500})
        ), patch.object(acquire.FailClosedYoutubeDL, "process_info", side_effect=write_download):
            report = acquire.acquire("instagram", reel, Path(folder), bound)
        assert report["status"] == expected, report

with CallerScratch() as folder, (
    patch.object(acquire.FailClosedYoutubeDL, "extract_info", return_value={"ext": "mp4", "filesize": acquire.MAX_BYTES + 1})
), patch.object(acquire.FailClosedYoutubeDL, "process_info") as process_info:
    assert acquire.acquire("instagram", reel, Path(folder), acquire.MAX_BYTES)["status"] == "too_large"
    process_info.assert_not_called()

def extract_candidates(downloader, _url, **kwargs):
    variants = [
        {"format_id": "sd", "width": 480, "height": 480, "filesize": 4 * 1024 * 1024},
        {"format_id": "hd", "width": 1080, "height": 1080, "filesize": 6 * 1024 * 1024},
    ]
    return downloader.process_ie_result({
        "id": "synthetic", "title": "Synthetic",
        "formats": [{**variant, "url": media, "ext": "mp4", "acodec": "aac", "vcodec": "h264"} for variant in variants],
    }, download=False)

for bound in (acquire.MAX_BYTES, acquire.GEMINI_MAX_BYTES):
    with CallerScratch() as folder, (
        patch.object(acquire.FailClosedYoutubeDL, "extract_info", extract_candidates)
    ), patch.object(acquire.FailClosedYoutubeDL, "process_info") as process_info:
        acquire.acquire("instagram", reel, Path(folder), bound)
    assert process_info.call_args.args[0]["format_id"] == "sd"

assert before == set(Path("/tmp").glob("verificamente-acquire-*"))
print("PASS: both byte ceilings, EFBIG and unknown errors, rendition ranking, duration boundaries, probe timeout")
