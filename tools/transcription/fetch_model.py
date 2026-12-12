#!/usr/bin/env python3
"""Download the multilingual `small` Faster-Whisper weights once (public Hugging Face repo, USD 0)."""
from pathlib import Path
from huggingface_hub import snapshot_download

target = Path(__file__).resolve().parent / "models" / "faster-whisper-small"
path = snapshot_download("Systran/faster-whisper-small", local_dir=target)
print("revision files:", sorted(p.name for p in Path(path).iterdir() if p.is_file()))
