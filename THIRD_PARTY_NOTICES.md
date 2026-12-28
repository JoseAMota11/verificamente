# Third-party notices

VerificaMente self-hosts two typefaces, EB Garamond and Lato (D33). Fraunces and Geist remain listed for the archived E01 design proposal. At build time, `next/font/google` downloads the font files from Google Fonts and serves them with the application. All four are licensed under the SIL Open Font License, Version 1.1. The license files below are verbatim copies of the upstream `OFL.txt` files in the [google/fonts](https://github.com/google/fonts) repository, which distributes these families.

| Typeface | Copyright notice (upstream) | License text | Upstream source |
|---|---|---|---|
| EB Garamond | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) | [licenses/EBGaramond-OFL.txt](licenses/EBGaramond-OFL.txt) | `ofl/ebgaramond/OFL.txt` at google/fonts commit `214da10a99e5a6d390cb7465c4bd217f4d3f41ce` |
| Lato | Copyright (c) 2010-2014 by tyPoland Lukasz Dziedzic, with Reserved Font Name "Lato" | [licenses/Lato-OFL.txt](licenses/Lato-OFL.txt) | `ofl/lato/OFL.txt` at google/fonts commit `214da10a99e5a6d390cb7465c4bd217f4d3f41ce` |
| Fraunces | Copyright 2018 The Fraunces Project Authors (https://github.com/undercasetype/Fraunces) | [licenses/Fraunces-OFL.txt](licenses/Fraunces-OFL.txt) | `ofl/fraunces/OFL.txt` at google/fonts commit `581699fcc0df7715a0f944e28b1a18d38e4aad62` |
| Geist | Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git) | [licenses/Geist-OFL.txt](licenses/Geist-OFL.txt) | `ofl/geist/OFL.txt` at google/fonts commit `1d9058a0342c5900d6088cdf81a518291edb45e3` |

For Fraunces and Geist the commit identifiers are the latest upstream commits that changed each file, retrieved on 2026-12-08. For EB Garamond and Lato it is the repository head at retrieval on 2026-12-16.

All other visual assets (logo, icons, illustrations) are original project work. Their provenance is recorded in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) §8.

The controlled local audiovisual demonstration uses the upstream [yt-dlp](https://github.com/yt-dlp/yt-dlp) 2026.12.06 release asset (Unlicense). It is not committed or redistributed: `tools/media-acquisition/fetch-ytdlp.sh` downloads it from the upstream release and verifies its SHA-256 before use.

Local transcription (D27) uses [faster-whisper](https://github.com/SYSTRAN/faster-whisper) 1.2.1 and CTranslate2 4.9.2 (MIT), PyAV 18.1.0 (BSD-3-Clause), ONNX Runtime 1.32.0 (MIT), tokenizers and huggingface-hub (Apache-2.0), and the multilingual Whisper `small` weights converted by Systran (`Systran/faster-whisper-small`, MIT per its model card). The owner installs them into the git-ignored `tools/transcription/venv` and `tools/transcription/models`; nothing is committed or redistributed. Licenses above are stated from upstream project metadata and should be re-verified before any redistribution.

Groq token admission uses [js-tiktoken 1.0.21](https://www.npmjs.com/package/js-tiktoken/v/1.0.21), a pure JavaScript tokenizer. It and the pinned `base64-js` 1.5.1 dependency are MIT licensed. The build isolates the tokenizer and `o200k_base` ranks in server-only code. The lockfile records package integrity. The ordinary rank inventory matches the SHA-256 published by OpenAI for `o200k_base`. [Tokenizer MIT notice](https://github.com/dqbd/tiktoken/blob/main/LICENSE) · [base64-js MIT notice](https://github.com/beatgammit/base64-js/blob/v1.5.1/LICENSE) · [OpenAI rank source and checksum](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py)

Optional hosted abuse protection uses [@vercel/firewall](https://www.npmjs.com/package/@vercel/firewall) 1.2.6 (Apache-2.0).

The hosted transcription image built from `tools/Dockerfile` contains the official `python:3.14-slim` base (Debian and PSF licenses), Debian's `ffmpeg` (LGPL/GPL), `curl` and `tini` (MIT), and the yt-dlp, faster-whisper stack and model weights listed above. The image is built for the project's own deployment. Review these licenses before distributing it.
