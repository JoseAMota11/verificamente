"""Replay the eight denial fixtures against the adapter, without network I/O."""
from contextlib import redirect_stderr, redirect_stdout
from io import BytesIO, StringIO
import json
from pathlib import Path
import sys
from unittest.mock import patch
from urllib.parse import urlsplit
from urllib.request import Request

sys.path.insert(0, str(Path(__file__).resolve().parent))
network_events = []

loopback_probes = []

def deny_external_actions(event, args):
    # An optional urllib3 (system dist-packages) is imported by yt-dlp's dependency probe and its
    # import binds a throwaway IPv6 socket to loopback port 0 to detect IPv6 support. That is a local
    # capability probe, not network I/O. Only this exact loopback bind is exempt. Every other socket
    # event, including connect, send and name resolution, stays forbidden.
    if event == "socket.bind" and args[1][0] in {"::1", "127.0.0.1"} and args[1][1] == 0:
        loopback_probes.append(args[1][0])
        return
    if (event.startswith("socket.") and event != "socket.__new__") or event in {
        "subprocess.Popen", "os.exec", "os.posix_spawn", "os.system",
    }:
        network_events.append(event)
        raise AssertionError(f"External action forbidden: {event}")

sys.addaudithook(deny_external_actions)
from adapter import AccessDenied, FailClosedYoutubeDL
from yt_dlp import YoutubeDL, parse_options
from yt_dlp.extractor.instagram import InstagramIE
from yt_dlp.extractor.tiktok import TikTokIE
from yt_dlp.networking._urllib import RedirectHandler
from yt_dlp.networking.common import Response
from yt_dlp.networking.exceptions import HTTPError

URLS = {
    "TikTok": "https://www.tiktok.com/@michicientifico_/video/7521404332923768086",
    "Instagram": "https://www.instagram.com/reels/Dfv1Bkcs0Ls",
}
BOOTSTRAP = b'<script id="__eqmc">{"l":"offline-fixture"}</script>'
SYNTHETIC_MP4 = "https://media.example.invalid/permitted.mp4"
assert TikTokIE.suitable(URLS["TikTok"])
assert InstagramIE.suitable(URLS["Instagram"])

def options(platform):
    return parse_options([
        "--ignore-config", "--no-plugin-dirs", "--use-extractors", platform,
        "--no-playlist", "--max-downloads", "1", "--abort-on-error",
        "--retries", "0", "--fragment-retries", "0", "--extractor-retries", "0",
        "--file-access-retries", "0", "--socket-timeout", "8",
        "--max-filesize", "5M", "--fixup", "never", "--format", "b[ext=mp4][protocol=https]",
        "--output", "clip.%(ext)s", "--", URLS[platform],
    ]).ydl_opts

def response(url, body, status=200, mime="text/html; charset=utf-8"):
    return Response(BytesIO(body), url, {"Content-Type": mime}, status=status)

def probe(platform, scenario, deny_at=1, status=403):
    requested = []

    def fake_urlopen(self, request):
        url = request if isinstance(request, str) else request.url
        requested.append(url)
        if len(requested) < deny_at:
            assert platform == "Instagram" and urlsplit(url).path == "/"
            return response(url, BOOTSTRAP)
        if scenario == "TikTok HTML challenge gate":
            return response(url, b"<html>Offline challenge/interstitial probe</html>")
        if scenario == "TikTok login redirect":
            return response("https://www.tiktok.com/login", b"<html>Offline login probe</html>")
        if scenario == "Instagram HTML checkpoint":
            return response(url, b'<html><form action="/challenge/"></form></html>')
        if scenario == "Instagram JSON access rejection":
            return response(url, b'{"status":"fail","title":"Restricted Video"}', mime="application/json")
        raise HTTPError(response(url, b"Offline denial", status))

    with redirect_stdout(StringIO()), redirect_stderr(StringIO()), patch.object(YoutubeDL, "urlopen", fake_urlopen), patch.object(
        TikTokIE, "_solve_challenge_and_set_cookies", side_effect=AssertionError("Original challenge solver entered")
    ), FailClosedYoutubeDL(options(platform), platform) as ydl:
        try:
            ydl.extract_info(URLS[platform], download=False)
        except AccessDenied as error:
            reason = str(error)
        else:
            raise AssertionError(f"{platform} {scenario}: unexpected success")
        assert len(requested) == deny_at, (platform, scenario, len(requested))
        try:
            ydl.urlopen(URLS[platform])
        except AccessDenied as error:
            assert str(error) == reason
        else:
            raise AssertionError("The denied downloader allowed another request")
        assert len(requested) == deny_at, (platform, scenario, "denial latch failed")
    return {
        "platform": platform, "scenario": scenario, "mock_requests": len(requested),
        "requests_after_denial": 0, "latch_blocked_followup": True, "result": "PASS", "reason": reason,
    }

def redirect_probe():
    with FailClosedYoutubeDL(options("Instagram"), "Instagram") as ydl:
        director = ydl._request_director
        assert len(director.handlers) == 1
        handler = next(iter(director.handlers.values()))
        opener = handler._create_instance({}, ydl.cookiejar)
        redirect = next(item for item in opener.handlers if isinstance(item, RedirectHandler))
        req = Request(URLS["Instagram"])
        try:
            redirect.redirect_request(req, None, 302, "Found", {}, "https://www.instagram.com/accounts/login/")
        except AccessDenied:
            pass
        else:
            raise AssertionError("Login redirect was followed")
        permitted = redirect.redirect_request(req, None, 302, "Found", {}, SYNTHETIC_MP4)
        assert permitted.full_url == SYNTHETIC_MP4
    return "PASS: login target refused before redirect; ordinary HTTPS redirect preserved"

def positive_tiktok():
    data = {"__DEFAULT_SCOPE__": {"webapp.video-detail": {
        "statusCode": 0,
        "itemInfo": {"itemStruct": {
            "desc": "Permitted synthetic fixture",
            "video": {"width": 320, "height": 240, "duration": 20, "playAddr": SYNTHETIC_MP4},
        }},
    }}}
    page = b'<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">' + json.dumps(data).encode() + b'</script>'
    requested = []

    def fake_urlopen(self, request):
        url = request if isinstance(request, str) else request.url
        requested.append(url)
        assert url == URLS["TikTok"]
        return response(url, page)

    with redirect_stdout(StringIO()), redirect_stderr(StringIO()), patch.object(
        YoutubeDL, "urlopen", fake_urlopen
    ), FailClosedYoutubeDL(options("TikTok"), "TikTok") as ydl:
        result = ydl.extract_info(URLS["TikTok"], download=False)
    assert requested == [URLS["TikTok"]]
    assert result["id"] == "7521404332923768086"
    assert result["duration"] == 20
    assert result["url"] == SYNTHETIC_MP4
    assert (result["ext"], result["vcodec"], result["acodec"]) == ("mp4", "h264", "aac")
    return "PASS: original TikTok extractor parsed the allowed response and selected a combined MP4"

def positive_instagram():
    media = {"if_not_gated_logged_out": {
        "pk": 4030673395840664300,
        "media_type": 2,
        "video_versions": [{"url": SYNTHETIC_MP4, "width": 320, "height": 240}],
        "video_duration": 20,
    }}
    packet = {"__bbox": {"result": {"data": {"xig_polaris_media": media}}}}
    inner = {"require": [["RelayPrefetchedStreamCache", "unused", [], {"entry": packet}]]}
    data = {"require": [["unused", "unused", [], [{"__bbox": inner}]]]}
    page = b'<script data-sjs>' + json.dumps(data).encode() + b'</script>'
    requested = []

    def fake_urlopen(self, request):
        url = request if isinstance(request, str) else request.url
        path = urlsplit(url).path
        requested.append(path)
        if path == "/":
            return response(url, BOOTSTRAP)
        if path == "/api/v1/web/get_ruling_for_content/":
            return response(url, b'{"status":"ok"}', mime="application/json")
        assert path == "/p/Dfv1Bkcs0Ls"
        return response(url, page)

    with redirect_stdout(StringIO()), redirect_stderr(StringIO()), patch.object(
        YoutubeDL, "urlopen", fake_urlopen
    ), FailClosedYoutubeDL(options("Instagram"), "Instagram") as ydl:
        result = ydl.extract_info(URLS["Instagram"], download=False)
    assert requested == ["/", "/api/v1/web/get_ruling_for_content/", "/p/Dfv1Bkcs0Ls"]
    assert result["id"] == "Dfv1Bkcs0Ls"
    assert result["url"] == SYNTHETIC_MP4 and result["ext"] == "mp4"
    return "PASS: original Instagram extractor parsed the allowed response and selected an MP4"

results = [
    probe("TikTok", "first request HTTP 403"),
    probe("TikTok", "first request HTTP 429", status=429),
    probe("TikTok", "TikTok login redirect"),
    probe("TikTok", "TikTok HTML challenge gate"),
    probe("Instagram", "session setup HTTP 403"),
    probe("Instagram", "session setup HTTP 429", status=429),
    probe("Instagram", "post accessibility HTTP 403 after session setup", deny_at=2),
    probe("Instagram", "post accessibility HTTP 429 after session setup", deny_at=2, status=429),
]
additional = [
    probe("Instagram", "Instagram HTML checkpoint"),
    probe("Instagram", "Instagram JSON access rejection", deny_at=2),
    redirect_probe(),
]
positive = [positive_tiktok(), positive_instagram()]
assert not network_events, network_events
print(json.dumps({
    "denial_cases": results, "additional_controls": additional,
    "positive_controls": positive, "url_recognition": "2/2",
    "real_network_events": len(network_events),
    "loopback_capability_probes": len(loopback_probes),
}, indent=2))
