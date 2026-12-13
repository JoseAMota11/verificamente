"""Offline checks of the outbound policy. Every refused call fails before any packet leaves."""
from contextlib import redirect_stdout
import email.message
from http.cookiejar import CookieJar
from io import BytesIO, StringIO
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
from unittest.mock import patch
import urllib.error
import urllib.request
import urllib.response

sys.path.insert(0, str(Path(__file__).resolve().parent))
import acquire
from adapter import FailClosedYoutubeDL, MAX_REDIRECTS, TrialUrllibRH
from egress import EgressBlocked, guarded, is_public
from yt_dlp import YoutubeDL
from yt_dlp.networking.common import Response

reel = "https://www.instagram.com/reels/Demo01"


def refused(action):
    try:
        action()
    except EgressBlocked:
        return
    raise AssertionError("destination accepted")


def connect(address, family=socket.AF_INET):
    with socket.socket(family, socket.SOCK_STREAM) as client:
        client.connect(address)


# Name resolution is limited to the platform and its CDNs, matched on whole labels.
for host in ("evil.example", "instagram.com.evil.test", "evilinstagram.com", "localhost", "169.254.169.254", ""):
    with guarded("instagram") as policy:
        refused(lambda: socket.getaddrinfo(host, 443))
        assert policy.blocked
with guarded("instagram") as policy:
    for host in ("www.instagram.com", "INSTAGRAM.COM.", "scontent-a.cdninstagram.com", b"video.xx.fbcdn.net"):
        policy.check_host(host)
    for address in (("93.184.216.34", 443), ("2606:2800:220:1:248:1893:25c8:1946", 443, 0, 0)):
        policy.check_address(address)
    assert not policy.blocked

# The connected peer must be a public HTTPS address, whatever resolved it.
for address in ("127.0.0.1", "10.0.0.1", "192.168.1.1", "172.16.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1"):
    with guarded("instagram"):
        refused(lambda: connect((address, 443)))
for address in ("::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1"):
    with guarded("instagram"):
        refused(lambda: connect((address, 443), socket.AF_INET6))
with guarded("instagram"):
    refused(lambda: connect(("93.184.216.34", 80)))
with guarded("instagram"):
    refused(lambda: connect("/var/run/docker.sock", socket.AF_UNIX))

# IPv6 forms that carry or translate to a private IPv4 address, and other special ranges. No packet may leave.
UNSAFE_V6 = (
    "64:ff9b::7f00:1", "64:ff9b::a9fe:a9fe", "64:ff9b::a00:1", "64:ff9b::5db8:d822", "64:ff9b:1::a00:1",  # NAT64
    "::ffff:0:7f00:1", "::ffff:0:a9fe:a9fe", "::ffff:0:10.0.0.1",  # SIIT
    "::7f00:1", "::a9fe:a9fe", "2002:7f00:1::", "2002:a9fe:a9fe::1", "2001::1", "2001:db8::1", "3fff::1",
    "5f00::1", "100::1", "::", "ff02::1", "fe80::1%lo",
)
for address in UNSAFE_V6:
    assert not is_public(address), address
    with guarded("instagram") as policy:
        refused(lambda: connect((address.split("%")[0], 443), socket.AF_INET6))
        assert policy.blocked
for address in ("192.88.99.1", "198.18.0.1", "192.0.2.1", "240.0.0.1", "255.255.255.255", "::ffff:169.254.169.254", "not-an-address", ""):
    assert not is_public(address), address
for address in ("93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946", "2a03:2880:f12f:83:face:b00c:0:25de", "::ffff:93.184.216.34"):
    assert is_public(address), address


# One unsafe answer refuses the whole resolution, before anything is connected.
def mixed_answer(host, port, *args, **kwargs):
    return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port)),
            (socket.AF_INET6, socket.SOCK_STREAM, 6, "", ("64:ff9b::a9fe:a9fe", port, 0, 0))]


resolver = socket.getaddrinfo
with patch.object(socket, "getaddrinfo", mixed_answer):
    with guarded("instagram") as policy:
        refused(lambda: socket.getaddrinfo("www.instagram.com", 443))
        assert policy.blocked
assert socket.getaddrinfo is resolver and "connect" not in socket.socket.__dict__, "the guard did not restore sockets"

# The peer actually reached is checked too, and the socket is closed when it is not public.
client = socket.socket()
with patch.object(socket.socket, "getpeername", return_value=("127.0.0.1", 443)):
    with patch.object(socket.socket, "connect", lambda *_: None):
        with guarded("instagram") as policy:
            refused(lambda: client.connect(("93.184.216.34", 443)))
assert client.fileno() == -1

# Other ways out of this process: datagrams, listeners, reverse lookups and helper programs.
with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as datagram:
    for action in (
        lambda: datagram.sendto(b"x", ("127.0.0.1", 443)),
        lambda: datagram.sendmsg([b"x"], [], 0, ("10.0.0.1", 443)),
        lambda: datagram.bind(("127.0.0.1", 0)),
        lambda: socket.gethostbyaddr("127.0.0.1"),
        lambda: socket.getnameinfo(("127.0.0.1", 443), 0),
        lambda: subprocess.run(["/usr/bin/true"]),
        lambda: os.system("true"),
        lambda: os.posix_spawn("/usr/bin/true", ["true"], {}),
        lambda: os.execv("/usr/bin/true", ["true"]),
        lambda: os.fork(),
    ):
        with guarded("instagram") as policy:
            refused(action)
            assert policy.blocked


# Redirect chains are bounded by the adapter, well under the standard library's ten.
class Chain(urllib.request.BaseHandler):
    handler_order = 100

    def __init__(self):
        self.hops = 0

    def https_open(self, request):
        self.hops += 1
        headers = email.message.Message()
        headers["Location"] = f"https://www.instagram.com/hop/{self.hops}"
        response = urllib.response.addinfourl(BytesIO(b""), headers, request.full_url, 302)
        response.msg = "Found"
        return response


downloader = FailClosedYoutubeDL({"quiet": True}, "Instagram")
opener = TrialUrllibRH(logger=downloader._request_director.logger)._create_instance({}, CookieJar())
chain = Chain()
opener.add_handler(chain)
try:
    opener.open("https://www.instagram.com/hop/0", timeout=1)
except urllib.error.HTTPError as error:
    assert error.code == 302
else:
    raise AssertionError("unbounded redirects")
assert chain.hops == MAX_REDIRECTS + 1, chain.hops


# A permitted download through the pinned downloader launches nothing and stays within the policy.
media = "https://scontent.cdninstagram.com/demo.mp4"
payload = b"\x00\x00\x00\x0cftypisom"
with patch.object(acquire.FailClosedYoutubeDL, "extract_info", return_value={
    "id": "synthetic", "title": "Synthetic", "ext": "mp4", "url": media, "protocol": "https",
}), patch.object(YoutubeDL, "urlopen", return_value=Response(BytesIO(payload), media, {"Content-Length": "12"})):
    output = StringIO()
    with redirect_stdout(output):
        assert acquire.main(["instagram", reel]) == 0
assert json.loads(output.getvalue())["status"] == "downloaded"

# The TikTok trial has no host list, and still cannot reach a private address.
with guarded("tiktok") as policy:
    policy.check_host("www.tiktok.com")
    refused(lambda: connect(("127.0.0.1", 443)))


# A DNS answer pointing inside the network is caught at connection time through the whole pinned downloader.
def private_answer(host, port, *args, **kwargs):
    assert host == "www.instagram.com", host
    return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", port))]


output = StringIO()
with patch.object(socket, "getaddrinfo", private_answer), redirect_stdout(output):
    code = acquire.main(["instagram", reel])
report = json.loads(output.getvalue())
assert code == 1 and report["status"] == "egress_blocked", report

# Outside an acquisition the process is unrestricted.
listener = socket.create_server(("127.0.0.1", 0))
connect(listener.getsockname())
listener.close()
print("PASS: host allowlist, NAT64, SIIT and special ranges refused, DNS answers and peers checked, "
      "process launches refused, redirects bounded, DNS rebinding blocked through the downloader")
