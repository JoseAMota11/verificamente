# VerificaMente INTEC

**Menos ruido. Más claridad.**

Academic prototype for critical verification of social media information on anxiety and depression. Intended for INTEC Economics and Business students aged 18–23. Educational, not diagnostic. Independent academic project; no institutional endorsement is claimed.

## Current state

The credential-free public demo offers three prepared academic scenarios with precomputed results. The separate reviewed-example inventory is empty. Google Gemini remains the default local verifier. Explicitly selecting Groq for the controlled local demonstration uses the owner-selected S2 verification candidate and academic catalog revision 2. The public demo retains revision 1. Professional review and G05 remain open. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for results and open gates.

## Root documentation

Start with [AGENTS.md](AGENTS.md). All planning files live here, not in `docs/`.

| File | Purpose |
|---|---|
| [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | Spanish source-derived academic summary with page references |
| [PROJECT_SCOPE.md](PROJECT_SCOPE.md) | Requirements, exclusions, demo boundary |
| [TECHNICAL_SPEC.md](TECHNICAL_SPEC.md) | Architecture, API, config and security |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Mandatory art direction, illustrations, UI and acceptance |
| [EVIDENCE_METHODOLOGY.md](EVIDENCE_METHODOLOGY.md) | Evidence review, classification, score and sources |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Stage-by-stage tasks and gates |
| [QA_PLAN.md](QA_PLAN.md) | Test inventory and quality rules |
| [AUDIT_STANDARD.md](AUDIT_STANDARD.md) | Required method and reporting for independent audits |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Decisions, current stage and handoff |

## Local development

Use [fnm](https://github.com/Schniz/fnm) to install the version pinned in [.node-version](.node-version). Node.js 26.14.0 includes npm 11.21.3. Run these commands from the repository root in Bash with fnm available:

```bash
fnm install --node-dist-mirror https://nodejs.org/dist 26.14.0
eval "$(fnm env --shell bash)"
fnm use 26.14.0
node --version
npm --version
npm ci
npm run dev
```

Open `http://localhost:3000`. The app runs without environment setup or external API credentials. [.env.example](.env.example) lists `ANALYSIS_MODE=demo` (also the default when unset) and the optional server-only provider keys. Keys and `ANALYSIS_MODE=ai` cannot authorize text or arbitrary link processing through the published route. The model ID is fixed in server code.

For design review, the development server alone accepts `/verificar?estado=<state>` with `inicial`, `invalido`, `procesando`, `no-disponible`, `sin-afirmaciones`, `error`, `resultado` or `insuficiente`. Production builds compile this hook out.

## Controlled local audiovisual demonstration

The default and published mode uses prepared examples. On Linux/WSL the controlled path requires exact Instagram Reels enrolled by the owner in the git-ignored `local/live-media.json`, `ANALYSIS_MODE=ai`, and both selected providers configured. Vercel disables local enrollment. Stage the pinned acquisition asset with `tools/media-acquisition/fetch-ytdlp.sh` and install Faster-Whisper `small` (INT8, CPU) per `tools/transcription/requirements.txt` and `tools/transcription/fetch_model.py`. The [technical specification](TECHNICAL_SPEC.md#controlled-local-audiovisual-demonstration) defines permissions, the enrollment format and media limits. The Python offline suites are `npm run test:acquisition` and `npm run test:transcription`.

`LIVE_TRANSCRIPTION_PROVIDER` defaults to `whisper` and accepts `gemini` for the alternative. `LIVE_VERIFICATION_PROVIDER` defaults to `gemini` when absent and accepts `groq`; an explicit empty or invalid verifier disables verification. Use the applicable server-only key for each provider. Gemini transcription requires `GEMINI_API_KEY` even with Groq verification. With Whisper, media remains local and the verifier receives normalized text and scientific criteria. With Gemini transcription, Google receives the video and the selected verifier receives the normalized text and criteria.

For a separately authorized Whisper + Groq run, set these values in the git-ignored `.env.local` or equivalent process environment. Keep the key out of commands, logs and browser configuration.

```dotenv
ANALYSIS_MODE=ai
LIVE_TRANSCRIPTION_PROVIDER=whisper
LIVE_VERIFICATION_PROVIDER=groq
GROQ_API_KEY=<server-side secret>
```

```bash
npm run dev -- --hostname 127.0.0.1
```

Whisper + Groq requires no Gemini key. The authorized WhatsApp and Instagram paths use S2 and all 24 eligible draft criteria in one verification request. Admission counts the complete serialized request, 512 framing tokens and 3,072 completion tokens against an 8,000-token local budget. The form recommends brief WhatsApp excerpts and Reels with less speech. For an initial WhatsApp excerpt, start with about 900 characters as a conservative guideline. Admission is not guaranteed. Actual capacity varies with text complexity, the evidence criteria included and the total serialized request size. The separate 5,000-unit text and 8,000-unit transcript ceilings do not guarantee admission. A 413 calls for a briefer excerpt that preserves context or an enrolled Reel with less speech. A temporary capacity error permits a manual retry. Before Instagram acquisition, the server checks whether current quota can accommodate at least the fixed S2 reserves. The check holds no capacity. The server reserves the exact request after transcription and before dispatch. Local counters cover one process. Restarting it resets those counters only. The 30-second verification deadline, 130-second media deadline and single-attempt policy apply.

S2 filters citations by fit to the supplied characterization. A supported, partial or unsupported claim without an applicable citation becomes an abstention. S2 can still miss claims or context, mischaracterize a statement or select a semantically weak criterion. Research is closed, and integrated live inference was not rerun. TikTok is available as a prepared academic scenario; automatic TikTok link processing is unavailable. See the [open gate record](PROJECT_STATUS.md#final-s2-product-integration--2026-12-12) for remaining owner checks and release requirements.

## Controlled local WhatsApp text

After separate owner authorization, use `ANALYSIS_MODE=ai` and a configured server-side verifier. Set `LIVE_VERIFICATION_PROVIDER=groq` with `GROQ_API_KEY`, or use Gemini with `GEMINI_API_KEY`. Merge the opt-in into the private `local/live-media.json` on the local host. This example combines text with one enrolled Reel. Replace the placeholder with the exact authorized URL, or use `"enrolled": []` for text only.

```json
{
  "version": 1,
  "ownerAuthorizedLocalDemonstration": true,
  "allowWhatsAppText": true,
  "enrolled": [
    {"platform": "instagram", "url": "https://www.instagram.com/reels/ExampleReelID"}
  ]
}
```

Keep the file private (`chmod 600 local/live-media.json`). Omit the flag or set it to `false` to disable live WhatsApp text. Text-only use requires no transcription tools. Start locally with `npm run dev -- --hostname 127.0.0.1` after approval. In the form, check the provider notice and the guidance to remove identifying and personal health details. An authorized text result has no transcript panel. Disabling the flag restores the demo behavior for new text. Reconfirm provider terms, quota, no paid billing and applicable retention settings before any authorized live use. See [technical safeguards](TECHNICAL_SPEC.md#controlled-academic-whatsapp-text).

## Preparing reviewed video examples

Use owner-authorized local media and prepare a transcript manually or with externally installed offline transcription tools. The local validation command checks the media file before preparation. Follow the [offline preparation and review workflow](TECHNICAL_SPEC.md#offline-transcript-preparation).

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Chromium end-to-end suite starts the production build on `127.0.0.1:3100`. It covers navigation, the mobile menu, the verification states reachable in production, 320 px reflow and automated WCAG checks with axe-core. On Linux runners that need system packages for the browser, use `npx playwright install --with-deps chromium`. GitHub Actions defines the `Foundation checks` job for pull requests targeting `main` and pushes to `main`.

The direct dependency versions are recorded in [package.json](package.json) and the resolved versions in [package-lock.json](package-lock.json). The foundation uses Next.js App Router with React, strict TypeScript, Tailwind CSS via PostCSS, ESLint with the Next.js rules, Vitest for unit tests and Playwright with axe-core for Chromium. Fraunces and Geist are self-hosted through `next/font` at build time, so pages make no runtime font requests. Deployment requires separate owner authorization at E06.

### Local workflow validation

Install [actionlint 1.7.12](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) at user level. Use the release archive for your system. On Linux x86-64, verify the archive before installing:

```bash
verificamente_tools_dir=$(mktemp -d)
curl -fsSL https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz \
  -o "$verificamente_tools_dir/actionlint.tar.gz" &&
  printf '%s  %s\n' 8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 "$verificamente_tools_dir/actionlint.tar.gz" | sha256sum -c - &&
  tar -xzf "$verificamente_tools_dir/actionlint.tar.gz" -C "$verificamente_tools_dir" actionlint &&
  install -Dm755 "$verificamente_tools_dir/actionlint" "$HOME/.local/bin/actionlint"
"$HOME/.local/bin/actionlint" --version
"$HOME/.local/bin/actionlint" .github/workflows/ci.yml
```

## License and review

Code license not selected yet. Do not assume permission to distribute third-party assets, institutional marks or social media content. Record asset and media permissions. Scientific criteria, examples, materials and contact details require the review/confirmation described in EVIDENCE_METHODOLOGY.md.
