#!/usr/bin/env bash
# Stage the pinned yt-dlp release asset next to adapter.py. The binary is untracked (see .gitignore).
# Verified once at the owner-reviewed release; the adapter refuses any other version at import time.
set -euo pipefail
cd "$(dirname "$0")"
VERSION=2026.12.06
SHA256=72dc239eb5d7706361f166198753981d5353ef2d44672d0a5034a57ce595b26d
curl --fail --silent --show-error --location --max-time 60 \
  "https://github.com/yt-dlp/yt-dlp/releases/download/${VERSION}/yt-dlp" -o ./yt-dlp.download
printf '%s  yt-dlp.download\n' "$SHA256" | sha256sum -c -
chmod 700 ./yt-dlp.download
mv ./yt-dlp.download ./yt-dlp
"${PYTHON:-/usr/bin/python3}" -I ./yt-dlp --ignore-config --version
