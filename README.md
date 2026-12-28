# VerificaMente INTEC

**Menos ruido. Más claridad.**

Academic prototype for critical verification of social media information on anxiety and depression. Intended for INTEC Economics and Business students aged 18–23. Educational, not diagnostic. Independent academic project; no institutional endorsement is claimed.

## Current state

**Branch `feat/academic-presentation`: academic release.** It is a deterministic presentation build, kept independent from `main` by owner decision (2026-12-16). It is not merged or reconciled with the live-development branches. Professional review is pending and G05 remains BLOCKED. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

- **Content:** prepared, synthetic analysis cases (`/casos`), the scientific bibliography (`/fuentes`) and educational pages. Nothing is generated live.
- **Demo-only lock:** `ACADEMIC_PRESENTATION` in [`src/lib/analysis/academic-presentation.ts`](src/lib/analysis/academic-presentation.ts). The analysis route wires no live processing and `/verificar` shows the form with submission disabled. No environment variable or credential overrides it.
- **Deployment:** a standard Next.js project with no services. No environment variables or credentials are needed. See [Academic deployment](#academic-deployment).
- **Preserved, dormant:** the live verification, transcription, acquisition and quota code and its tests remain in the repository. The sections below about live modes and Vercel Services describe that implementation and do not apply while the lock is on.

## Academic deployment

[`vercel.json`](vercel.json) sets `framework: nextjs` and `git.deploymentEnabled: false`, which disables automatic Git deployments. The restriction applies to any branch that contains this configuration; it does not act retroactively on `main`. Do not merge it into `main`: it would remove the Services deployment and disable automatic deployments there. [`.vercelignore`](.vercelignore) keeps the container Dockerfile and the transcription and acquisition tools out of the upload.

- **Node.js:** `.node-version` pins 26.14.0 for local work and `package.json` accepts `24.x || 26.x`. Vercel offers [major versions only](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), with 26.x as the default. Select **26.x** to match the pinned major. The docs do not say which major a `||` range resolves to, so check the version in the build log. The patch version is Vercel's choice.
- **Function duration:** the analysis route allows 10 seconds. Restoring hosted live analysis requires `maxDuration = 300` in `src/app/api/analyze/route.ts`, the services in `vercel.json` and the lock set to `false`.
- **Existing Services project:** nothing here has been deployed or verified on Vercel, and no dashboard setting was changed. The documented options are:
  1. **Preview from this worktree** with `vercel deploy` (no `--prod`) against the existing project. `framework` in `vercel.json` [overrides the project's preset for that deployment](https://vercel.com/docs/builds/configure-a-build). Production and the dashboard preset stay as they are. Vercel does not document this for leaving a Services preset, so confirm in the build log that no container is built.
  2. **Production of the existing project** (`vercel deploy --prod`). This replaces the current production site with the academic release.
  3. **Separate project** with the Next.js preset. It inherits no variables or settings from the Services project. A new project's first deployment is a production deployment.

  Vercel does not document whether `git.deploymentEnabled` affects CLI deployments.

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

The default mode uses prepared examples. On Linux/WSL the controlled path requires a git-ignored `local/live-media.json` created by the owner, with exact Instagram Reels or the [any public Reel](#any-public-reel-local-only) opt-in, `ANALYSIS_MODE=ai`, and both selected providers configured. Vercel ignores local enrollment and uses the [hosted configuration](#vercel-services). Stage the pinned acquisition asset with `tools/media-acquisition/fetch-ytdlp.sh` and install Faster-Whisper `small` (INT8, CPU) per `tools/transcription/requirements.txt` and `tools/transcription/fetch_model.py`. The [technical specification](TECHNICAL_SPEC.md#controlled-local-audiovisual-demonstration) defines permissions, the enrollment format and media limits. The Python offline suites are `npm run test:acquisition` and `npm run test:transcription`.

`LIVE_TRANSCRIPTION_PROVIDER` defaults to `whisper` and accepts `gemini` for the alternative. `LIVE_VERIFICATION_PROVIDER` defaults to `gemini` when absent and accepts `groq`; an explicit empty or invalid verifier disables verification. Use the applicable server-only key for each provider. Gemini transcription requires `GEMINI_API_KEY` even with Groq verification. With Whisper, media remains local and the verifier receives normalized text and scientific criteria. With Gemini transcription, Google receives the video and the selected verifier receives the normalized text and criteria.

For a separately authorized Whisper + Groq run, set these values in the git-ignored `.env.local` or equivalent process environment. Keep the key out of commands, logs and browser configuration.

```dotenv
ANALYSIS_MODE=ai
LIVE_TRANSCRIPTION_PROVIDER=whisper
LIVE_VERIFICATION_PROVIDER=groq
GROQ_API_KEY=<server-side secret>
```

```bash
npm run dev:local
```

`dev:local` listens only on `127.0.0.1`. The application has no authentication, so do not expose a live installation to the network.

Whisper + Groq requires no Gemini key. The authorized WhatsApp and Instagram paths use S2 and all 24 eligible draft criteria in one verification request. Admission counts the complete serialized request, 512 framing tokens and 3,072 completion tokens against an 8,000-token local budget. The form recommends brief WhatsApp excerpts and Reels with less speech. For an initial WhatsApp excerpt, start with about 900 characters as a conservative guideline. Admission is not guaranteed. Actual capacity varies with text complexity, the evidence criteria included and the total serialized request size. The separate 5,000-unit text and 8,000-unit transcript ceilings do not guarantee admission. A 413 calls for a briefer excerpt that preserves context or an enrolled Reel with less speech. A temporary capacity error permits a manual retry. Before Instagram acquisition, the server checks whether current quota can accommodate at least the fixed S2 reserves. The check holds no capacity. The server reserves the exact request after transcription and before dispatch. Local counters cover one process. Restarting it resets those counters only. The 30-second verification deadline, 130-second media deadline and single-attempt policy apply.

The server admits one local media request and up to two local text requests concurrently, subject to shared provider capacity. A slot is reusable immediately after its request settles. The browser keeps one active request per form, with cancellation and stale-result protection. The server keeps no queue. A Reel submitted while the minute quota is full starts anyway and, if needed, waits for it before verification, within the same 130 seconds. Text gets a countdown and a manual retry. Groq's rolling and daily reservations and upstream backoff still apply. An S2 request can consume nearly the full estimated 8,000-token minute budget, so expect about one analysis per minute and 25 per day, rehearsals included. Restarting the server does not restore Groq's quota.

S2 filters citations by fit to the supplied characterization. A supported, partial or unsupported claim without an applicable citation becomes an abstention. S2 can still miss claims or context, mischaracterize a statement or select a semantically weak criterion. Integrated live inference was outside this verification. See the [open gate record](PROJECT_STATUS.md#final-s2-product-integration--2026-12-12) for owner checks and release requirements.

### Any public Reel (local only)

By default only listed Reels are analyzed. To accept any public Instagram Reel on this machine (D35), the owner adds one line to `local/live-media.json`:

```json
{
  "version": 1,
  "ownerAuthorizedLocalDemonstration": true,
  "allowWhatsAppText": true,
  "allowAnyPublicInstagramReel": true,
  "enrolled": []
}
```

Existing `enrolled` entries can stay. Remove the line or set it to `false` to return to listed Reels only; the file is read on every request. By enabling it the owner accepts responsibility for platform terms, rights over the content and sending its transcript to the verification provider.

It accepts `/reel/` and `/reels/` addresses. TikTok, `/p/` and `/tv/` posts, short links, and private or login-restricted Reels are not processed. A public Reel can still fail: Instagram may refuse access, the video may exceed 180 seconds or 20 MiB, or its speech may be too long for one request (roughly 1,200 to 1,500 characters fit). Hosted builds ignore this setting.

The presentation lock must also be off in the working copy (`ACADEMIC_PRESENTATION = false`). That edit is local: never commit it. `tests/integration/academic-deployment.test.ts` fails while it is present, which is the intended warning.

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

Keep the file private (`chmod 600 local/live-media.json`). Omit the flag or set it to `false` to disable live WhatsApp text. Text-only use requires no transcription tools. Start locally with `npm run dev:local` after approval. In the form, check the provider notice and the guidance to remove identifying and personal health details. An authorized text result has no transcript panel. Disabling the flag restores the demo behavior for new text. Reconfirm provider terms, quota, no paid billing and applicable retention settings before any authorized live use. See [technical safeguards](TECHNICAL_SPEC.md#controlled-academic-whatsapp-text).

## Preparing reviewed video examples

Use owner-authorized local media and prepare a transcript manually or with externally installed offline transcription tools. The local validation command checks the media file before preparation. Follow the [offline preparation and review workflow](TECHNICAL_SPEC.md#offline-transcript-preparation).

## Vercel Services

**Not used by the academic branch** (see [Academic deployment](#academic-deployment)). On the live-capable configuration, `vercel.json` defines two services in one deployment. `app` is the public Next.js application. `transcription` is an internal container built from [`tools/Dockerfile`](tools/Dockerfile), with no public route, that runs the pinned acquisition tool and Faster-Whisper `small`. The application reaches it through a service binding that sets `TRANSCRIPTION_SERVICE_URL`; do not set that variable yourself. A container is required because the model and native libraries exceed the Python runtime's standard bundle limit and that runtime has no FFprobe. [Services](https://vercel.com/docs/services) and the [container runtime](https://vercel.com/docs/functions/runtimes/container) are Beta.

Project settings: Framework Preset **Services**, repository root as Root Directory, Node.js 24.x, Fluid compute on, and Standard Deployment Protection. Leave build and install commands to each service.

**Credential-free preview** (default). Set `ANALYSIS_MODE=demo` and `VERIFICAMENTE_DEMO_ONLY=1`, with no provider credentials. Verify the four pages and all three prepared examples with catalog revision 1, unavailable results for unknown links and text, and `Cache-Control: no-store` (QA32).

**Hosted live analysis** is off by default. Activation needs separate authorization under B05. The [approved D24/D31 amendment](PROJECT_STATUS.md#approved-d24d31-amendment-d32) defines who can authorize content. To enable it:

1. Create one Upstash Redis database on the Free plan, without a payment method (adding one moves it to a paid plan). Keep eviction off. The plan lists [500K commands per month and 250 MB](https://upstash.com/pricing/redis), and [each command inside a script is billed](https://upstash.com/docs/redis/overall/billing). An analysis uses about 26 to 31 commands, and the daily token limit allows about 55 analyses, so normal use stays near 50K per month. A refused request uses up to about 15.
2. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (the read and write token). Use the same database for every environment that shares a Groq account.
3. Set `TRANSCRIPTION_SERVICE_TOKEN` to a random value, for example from `openssl rand -hex 32`. Both services need it.
4. Set `ANALYSIS_MODE=ai`, `LIVE_VERIFICATION_PROVIDER=groq`, `GROQ_API_KEY` (a Free tier account) and `HOSTED_LIVE_ANALYSIS=enabled`. Leave `VERIFICAMENTE_DEMO_ONLY` unset.
5. Authorize content explicitly: list each Reel in `HOSTED_LIVE_INSTAGRAM_REELS`, and/or set `HOSTED_LIVE_WHATSAPP_TEXT=enabled`.
6. Optional abuse protection: publish a Vercel Firewall rate limit rule whose condition is `@vercel/firewall` with ID `verificamente-live` (fixed window, action 429, for example 6 requests per 10 minutes) and set `HOSTED_FIREWALL_RATE_LIMIT=enabled`. For protected previews, also enable Protection Bypass for Automation and expose system environment variables. [Rate Limiting SDK](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk)

A missing setting, an unreachable store or a missing enabled rule refuses the analysis. Without the Firewall rule, one caller can use up the shared daily limits or the store's monthly commands, which stops live analysis but costs nothing. Hosted platform access from Vercel's network has not been tried and may be refused; a refusal is final for that attempt.

The shared quota scripts have a suite that runs against a disposable local Redis, which it flushes:

```bash
docker run --rm -d -p 127.0.0.1:6399:6379 redis:8-alpine
TEST_REDIS_PORT=6399 npx vitest run shared-quota
```

To build the service image locally, run `docker build -t verificamente-transcription tools`. The build downloads dependencies, the pinned yt-dlp release and the pinned model, with checksum verification for the last two.

## AWS Amplify Gen 3 deployment

The hosted artifact runs the credential-free academic demo. It serves the four pages and the Node.js `POST /api/analyze` route for prepared scenarios. The build fixes demo mode independently of runtime settings. The hosted environment needs no provider credentials, local authorization file, media binaries, model weights, or backend resources. Use AWS Amplify Gen 3 in a supported SSR region. Its Next.js 16 and Node.js 24 support applies to this configuration. AWS documents different Next.js support for the original Amplify Hosting service. [Gen 3 framework support](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-supported-features.html) · [Original Amplify Hosting](https://docs.aws.amazon.com/amplify/hosting/userguide/ssr-amplify-support.html)

1. From a clean checkout with Node.js 24, run `npm ci` and `npm run build:amplify`. The lockfile pins the AWS adapter. The build runs the evidence preflight and writes `.amplify` with the SSR compute bundle and static files. The font build requires registry and Google Fonts connectivity.
2. After the release gate and owner approval, connect the chosen revision in the Amplify Gen 3 console as a hosting-only app. Use the repository root and the checked-in `amplify.jsonc`. Set no provider keys or local live settings in preview or production. Check the account's region and Basic-plan allowances before creating a preview. [AWS build configuration](https://docs.aws.amazon.com/amplify/latest/userguide/build-settings.html) · [AWS pricing and spend limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)
3. On the preview URL, verify the four pages, static assets, all three prepared examples with catalog revision 1, and `Cache-Control: no-store` on API responses. Submit an unknown canonical social URL and an unknown WhatsApp text. Expect an explicit unavailable response and the prepared-example option. Inspect the artifact and deployment logs for accidental private material. Promote only after the project gate and owner approval.

### Hosted live processing

Hosted live text and media are pending. Text uses a Node-only path with a 30-second provider deadline and would need an approved access and data-processing boundary, runtime-only secrets, verified outbound provider connectivity, and effective quota enforcement across compute instances. Amplify Gen 3 exposes scoped environment variables and secrets server-side. A future live path must keep values out of build files, client variables, and logs. Current counters cover one process. [AWS runtime variables and secrets](https://docs.aws.amazon.com/amplify/latest/userguide/environment-variables.html)

Media has a 130-second request budget. Amplify Gen 3 documents a 60-second invocation limit, 2,048 MB invocation memory, a 512 MB compute package limit, and a 6 MB SSR request limit. The app's request cap is 32 KiB and its responses are small JSON. AWS separately documents a 10 MB ISR cached-response limit. That limit applies to cached ISR responses. Confirm the uncached API response and its size in preview. The demo requires no scratch disk. Media needs private temporary storage, a pinned Python downloader, FFprobe, and for the default path a native Faster-Whisper environment and roughly 486 MB of model files. The demo artifact excludes that toolchain. Native runtime availability, writable capacity, cleanup on host termination, memory under overlap, and external provider reachability have not been qualified on Amplify. Switching local transcription to its existing remote alternative still leaves media acquisition, probe, rights and execution-budget constraints. [AWS Gen 3 quotas](https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html) · [Local model measurements](PROJECT_STATUS.md#e05-e5-faster-whisper-feasibility-and-handoff--2026-12-09)

| Source | V1 behavior and fallback |
|---|---|
| Instagram Reels | Exact owner-authorized Reels can use the controlled local path. Other Reels and direct posts, including `/p/` and `/tv/`, have the prepared Instagram scenario as fallback. Broader acquisition needs permitted automated access, media processing rights and verified egress containment for each redirect and media destination. [Instagram terms](https://help.instagram.com/581066165581870) |
| TikTok | Canonical public video links pass input validation. The app offers the prepared TikTok scenario. The Display API documents creator-authorized metadata and embed fields. The local acquisition trial has no qualified web integration. [TikTok Display API](https://developers.tiktok.com/docs/en/display-api-overview) · [Video fields](https://developers.tiktok.com/docs/en/tiktok-api-v2-video-object) |
| YouTube videos and Shorts, other platforms | Outside the current platform set. The prepared scenarios remain available for the academic workflow. YouTube's API policies require prior written approval to download or store audiovisual copies. [YouTube API policies](https://developers.google.com/youtube/terms/developer-policies/) |

Public visibility alone supplies no processing authorization. The current controlled adapter refuses recognized login, access and challenge responses. Broadening its URL inputs remains blocked on destination allowlists, validation of resolved IPv4 and IPv6 addresses and actual connected peers, and enforcement across redirects, media fetches and subprocesses. These controls need independent offline probes before any wider authorized pilot.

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

The direct dependency versions are recorded in [package.json](package.json) and the resolved versions in [package-lock.json](package-lock.json). The foundation uses Next.js App Router with React, strict TypeScript, Tailwind CSS via PostCSS, ESLint with the Next.js rules, Vitest for unit tests and Playwright with axe-core for Chromium. EB Garamond and Lato are self-hosted through `next/font` at build time, so pages make no runtime font requests. Deployment requires separate owner authorization at E06.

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
