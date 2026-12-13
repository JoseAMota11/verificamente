# Hosted transcription service (Vercel container runtime). The build context is this directory.
FROM python:3.14-slim@sha256:03d49e06b761277805c529646a538515c22d7b1e2240fc62b704b0e027a2ae2e

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1 ORT_DISABLE_TELEMETRY=1

# ffprobe validates tracks and duration. curl fetches the pinned extractor during the build.
# tini reaps the helper processes that the native libraries leave behind.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl ffmpeg tini \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --no-create-home --shell /usr/sbin/nologin app

WORKDIR /srv/tools

COPY transcription/requirements.txt transcription/constraints.txt transcription/
RUN pip install -r transcription/requirements.txt -c transcription/constraints.txt \
 && python -c "import faster_whisper"

# Pinned model revision with SHA-256 verification. The service never downloads at runtime.
COPY transcription/fetch_model.py transcription/
RUN HF_HOME=/tmp/hf python transcription/fetch_model.py \
 && rm -rf /tmp/hf transcription/models/faster-whisper-small/.cache

COPY media-limits.json ./
COPY media-acquisition/acquire.py media-acquisition/adapter.py media-acquisition/egress.py media-acquisition/fetch-ytdlp.sh media-acquisition/
RUN PYTHON=python bash media-acquisition/fetch-ytdlp.sh

COPY transcription/whisper_transcribe.py transcription/service.py transcription/
# The tools run as an unprivileged user and only need to read these files. No binary may raise their privileges.
RUN chmod -R a+rX,go-w /srv/tools \
 && find / -xdev -type f -perm /6000 -exec chmod a-s {} +

# The server binds the platform's default port and drops privileges for every tool process.
EXPOSE 80
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["python", "-IB", "transcription/service.py"]
