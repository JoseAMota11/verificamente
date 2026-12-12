"""Outbound network policy for one acquisition, enforced below the HTTP library.

A Python audit hook sees every name resolution, socket operation and process launch in this process, so the
policy also covers redirects, downstream media hosts and an address that DNS changes between two lookups: the
address checked is the one being connected. Resolver answers and the connected peer are checked as well.
This is a guard inside one interpreter, not a sandbox: it does not reach native code that opens sockets itself.
"""
from contextlib import contextmanager
import ipaddress
import socket
import sys

from adapter import AccessDenied

# Platform pages and the CDNs that serve their media. The web application only acquires from Instagram.
# The separate TikTok trial keeps unrestricted host names and is still limited to public HTTPS addresses.
HOST_SUFFIXES = {"instagram": ("instagram.com", "cdninstagram.com", "fbcdn.net")}

# IPv6 is allowed only inside global unicast. That alone refuses loopback, unspecified, link-local,
# unique-local, multicast and the translation prefixes outside it (NAT64 64:ff9b::/96 and 64:ff9b:1::/48,
# SIIT ::ffff:0:0:0/96, IPv4-compatible ::/96). These ranges are refused inside it.
GLOBAL_UNICAST = ipaddress.ip_network("2000::/3")
SPECIAL_RANGES = tuple(map(ipaddress.ip_network, (
    "2001::/23",  # IETF protocol assignments, including Teredo and ORCHID
    "2001:db8::/32", "3fff::/20",  # documentation
    "2002::/16",  # 6to4, which carries an arbitrary IPv4 address
    "192.88.99.0/24",  # 6to4 relay anycast
)))
# Events that can put a packet on the network or start another program, which would escape this policy.
RESOLVE_EVENTS = {"socket.getaddrinfo", "socket.gethostbyname"}
SEND_EVENTS = {"socket.connect", "socket.sendto", "socket.sendmsg"}
REFUSED_EVENTS = {
    "socket.gethostbyaddr", "socket.getnameinfo", "socket.bind",
    "subprocess.Popen", "os.system", "os.exec", "os.posix_spawn", "os.spawn", "os.fork", "os.forkpty", "pty.spawn",
}


def is_public(address):
    """True only for an address on the public internet. An IPv4-mapped address is judged as its IPv4 form."""
    try:
        ip = ipaddress.ip_address(address.split("%", 1)[0])
    except (AttributeError, TypeError, ValueError):
        return False
    ip = getattr(ip, "ipv4_mapped", None) or ip
    if ip.version == 6 and ip not in GLOBAL_UNICAST:
        return False
    return (ip.is_global and not (ip.is_multicast or ip.is_reserved or ip.is_unspecified)
            and not any(ip.version == network.version and ip in network for network in SPECIAL_RANGES))


class EgressBlocked(AccessDenied):
    pass


class Policy:
    def __init__(self, suffixes):
        self.suffixes, self.blocked = suffixes, False

    def block(self):
        self.blocked = True
        raise EgressBlocked("Outbound destination refused")

    def check_host(self, host):
        if self.suffixes is None:
            return
        name = host.decode("ascii", "replace") if isinstance(host, bytes) else host
        name = name.lower().rstrip(".") if isinstance(name, str) else ""
        if not any(name == suffix or name.endswith(f".{suffix}") for suffix in self.suffixes):
            self.block()

    def check_address(self, address):
        # Anything that is not an (ip, port, ...) pair, such as a Unix socket path, is refused.
        try:
            host, port = address[0], address[1]
        except (IndexError, KeyError, TypeError):
            self.block()
        if port != 443 or not is_public(host):
            self.block()


_active = None


def _audit(event, args):
    policy = _active
    if policy is None:
        return
    if event in RESOLVE_EVENTS:
        policy.check_host(args[0])
    elif event in SEND_EVENTS:
        policy.check_address(args[1])
    elif event in REFUSED_EVENTS:
        policy.block()


sys.addaudithook(_audit)


@contextmanager
def checked_sockets(policy):
    """Check what the resolver answered and which peer the socket actually reached."""
    resolve, own_connect = socket.getaddrinfo, socket.socket.__dict__.get("connect")
    connect = socket.socket.connect

    def checked_resolve(*args, **kwargs):
        results = resolve(*args, **kwargs)
        if not all(is_public(result[4][0]) for result in results):
            policy.block()
        return results

    def checked_connect(client, address):
        connect(client, address)
        try:
            policy.check_address(client.getpeername())
        except BaseException:
            client.close()
            raise

    socket.getaddrinfo, socket.socket.connect = checked_resolve, checked_connect
    try:
        yield
    finally:
        socket.getaddrinfo = resolve
        if own_connect is None:
            del socket.socket.connect
        else:
            socket.socket.connect = own_connect


@contextmanager
def guarded(platform):
    """Apply the platform policy to this process until the block exits."""
    global _active
    policy = Policy(HOST_SUFFIXES.get(platform))
    previous, _active = _active, policy
    try:
        with checked_sockets(policy):
            yield policy
    finally:
        _active = previous
