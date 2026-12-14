"""Fail-closed transport and extractor hooks for the pinned yt-dlp 2026.12.06 release."""
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

# The pinned yt-dlp release asset is staged next to this file by fetch-ytdlp.sh (untracked).
sys.path.insert(0, str(Path(__file__).resolve().parent / "yt-dlp"))
from yt_dlp import YoutubeDL
from yt_dlp.extractor.instagram import InstagramIE
from yt_dlp.extractor.tiktok import TikTokIE
from yt_dlp.networking._urllib import RedirectHandler, UrllibRH
from yt_dlp.networking.exceptions import HTTPError
from yt_dlp.version import __version__

if __version__ != "2026.12.06":
    raise RuntimeError("The fail-closed adapter requires yt-dlp 2026.12.06")

DENIAL_STATUS = {401, 403, 429}
MAX_REDIRECTS = 5
GATE_PATH = re.compile(r"^/(?:accounts/login|login|challenge|checkpoint|captcha)(?:/|$)", re.I)
GATE_TITLE = re.compile(
    r"<title\b[^>]*>\s*(?:access denied|forbidden|too many requests|"
    r"log\s*in|sign\s*in|login required|verify (?:to continue|you are human)|"
    r"security check|captcha|restricted (?:video|content))\b",
    re.I,
)
GATE_FORM = re.compile(
    r"""<form\b[^>]*\baction\s*=\s*["'](?:https://[^/"']+)?"""
    r"""(?:/accounts/login|/login|/challenge|/checkpoint|/captcha)(?=[/"'?])""",
    re.I,
)
# Closed diagnostic vocabulary. It describes a denial and never takes part in deciding one.
DENIAL_TRIGGERS = ("path", "title", "form")
DENIAL_STEPS = ("home", "ruling", "publication")
INSTAGRAM_HOSTS = {"instagram.com", "www.instagram.com", "i.instagram.com"}


def denial_step(url):
    """Which Instagram extraction request this is, or None for any other request."""
    parsed = urlsplit(url)
    if parsed.hostname not in INSTAGRAM_HOSTS:
        return None
    if parsed.path == "/":
        return "home"
    if parsed.path.endswith("/web/get_ruling_for_content/"):
        return "ruling"
    if re.match(r"^/p/[^/]+/?$", parsed.path):
        return "publication"
    return None


# The extractor catches ordinary errors to try alternate paths. This signal
# leaves those handlers and is caught at the trial entry point.
class AccessDenied(BaseException):
    def __init__(self, reason, trigger=None, step=None):
        super().__init__(reason)
        self.trigger, self.step = trigger, step


def check_destination(url):
    parsed = urlsplit(url)
    if parsed.scheme != "https":
        raise AccessDenied("Unsupported destination")
    gate = GATE_PATH.match(parsed.path)
    if gate:
        kind = gate.group().lower()
        reason = "Platform requires login or account access" if kind.endswith("/login") else "Platform returned an access interstitial"
        raise AccessDenied(reason, "path")


class TrialUrllibRH(UrllibRH):
    _SUPPORTED_URL_SCHEMES = ("https",)
    _SUPPORTED_PROXY_SCHEMES = ()

    def _create_instance(self, proxies, cookiejar, legacy_ssl_support=None):
        opener = super()._create_instance(proxies, cookiejar, legacy_ssl_support)
        redirect = next(handler for handler in opener.handlers if isinstance(handler, RedirectHandler))
        forward = redirect.redirect_request

        def checked_redirect(req, fp, code, msg, headers, newurl):
            check_destination(newurl)
            return forward(req, fp, code, msg, headers, newurl)

        redirect.redirect_request = checked_redirect
        # The standard library allows ten hops per request. The publication and its media need very few.
        redirect.max_redirections = MAX_REDIRECTS
        redirect.max_repeats = 2
        return opener


class StopAtAccessGate:
    def raise_login_required(self, *args, **kwargs):
        self._downloader.deny("Platform requires login or account access")

    def _webpage_read_content(self, urlh, *args, **kwargs):
        content = super()._webpage_read_content(urlh, *args, **kwargs)
        if isinstance(content, str):
            trigger = "title" if GATE_TITLE.search(content) else "form" if GATE_FORM.search(content) else None
            if trigger:
                self._downloader.deny("Platform returned an access interstitial", trigger)
        return content


class TrialTikTokIE(StopAtAccessGate, TikTokIE):
    @classmethod
    def ie_key(cls):
        return TikTokIE.ie_key()

    @property
    def _KNOWN_APP_INFO(self):
        return ()

    def _solve_challenge_and_set_cookies(self, webpage):
        self._downloader.deny("TikTok requested challenge handling")

    def _extract_web_data_and_status(self, *args, **kwargs):
        video, status = super()._extract_web_data_and_status(*args, **kwargs)
        if status in {10204, 10216, 10222}:
            self._downloader.deny("TikTok reported an access restriction")
        return video, status


class TrialInstagramIE(StopAtAccessGate, InstagramIE):
    @classmethod
    def ie_key(cls):
        return InstagramIE.ie_key()

    def _webpage_read_content(self, urlh, *args, **kwargs):
        content = super()._webpage_read_content(urlh, *args, **kwargs)
        if isinstance(content, str) and urlsplit(urlh.url).path == "/api/v1/web/get_ruling_for_content/":
            try:
                ruling = json.loads(content)
            except ValueError:
                self._downloader.deny("Instagram returned an unreadable access ruling")
            if not isinstance(ruling, dict) or ruling.get("status") != "ok" or ruling.get("errors"):
                self._downloader.deny("Instagram did not grant post access")
        return content


class FailClosedYoutubeDL(YoutubeDL):
    def __init__(self, params, platform):
        self._denial = None
        self._step = None  # Step of the latest request, named by its original URL rather than a redirect target.
        extractor = {"TikTok": TrialTikTokIE, "Instagram": TrialInstagramIE}[platform]
        super().__init__({**params, "proxy": "", "impersonate": None}, auto_init=False)
        self.add_info_extractor(extractor())

    def build_request_director(self, handlers, preferences=None):
        return super().build_request_director([TrialUrllibRH])

    def deny(self, reason, trigger=None):
        # The first denial wins, together with its diagnostics.
        self._denial = self._denial or (reason, trigger, self._step)
        raise AccessDenied(*self._denial)

    def urlopen(self, request):
        if self._denial is not None:
            raise AccessDenied(*self._denial)
        try:
            url = request if isinstance(request, str) else request.url
            self._step = denial_step(url)
            check_destination(url)
            response = super().urlopen(request)
            if response.status in DENIAL_STATUS:
                response.close()
                self.deny(f"HTTP {response.status}")
            try:
                check_destination(response.url)
            except AccessDenied:
                response.close()
                raise
            return response
        except HTTPError as error:
            if error.status in DENIAL_STATUS:
                error.close()
                self.deny(f"HTTP {error.status}")
            raise
        except AccessDenied as error:
            self.deny(str(error), error.trigger)
