#!/usr/bin/env python3
"""Stage or verify the pinned multilingual Faster-Whisper small model."""
import argparse
from hashlib import file_digest
from pathlib import Path

REPOSITORY = "Systran/faster-whisper-small"
REVISION = "536b0662742c02347bc0e980a01041f333bce120"
MODEL_FILES = {
    "config.json": "b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828",
    "model.bin": "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671",
    "tokenizer.json": "fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab",
    "vocabulary.txt": "34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913",
}
DEFAULT_DIRECTORY = Path(__file__).resolve().parent / "models" / "faster-whisper-small"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path, default=DEFAULT_DIRECTORY)
    parser.add_argument("--verify", action="store_true", help="Verify staged files without network access")
    args = parser.parse_args()

    if not args.verify:
        from huggingface_hub import snapshot_download

        snapshot_download(REPOSITORY, revision=REVISION, allow_patterns=list(MODEL_FILES), local_dir=args.model_dir)

    for name, expected_digest in MODEL_FILES.items():
        try:
            with (args.model_dir / name).open("rb") as model_file:
                digest = file_digest(model_file, "sha256").hexdigest()
        except OSError:
            parser.exit(1, f"Could not read pinned model file {name}.\n")
        if digest != expected_digest:
            parser.exit(1, f"SHA-256 mismatch for pinned model file {name}.\n")
    print(f"Verified {len(MODEL_FILES)} files for {REPOSITORY}@{REVISION}")


if __name__ == "__main__":
    main()
