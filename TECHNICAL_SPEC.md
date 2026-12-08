# Technical specification — VerificaMente

## 1. Architecture and stack

One modular Next.js application on Vercel, with App Router, React, strict TypeScript, Tailwind CSS, selected shadcn/ui primitives, Lucide as supporting iconography, custom SVG/CSS visuals, Fraunces + Geist Sans, Zod, official OpenAI Node SDK, Vitest, Playwright, GitHub Actions and npm. Use stable mutually compatible versions at E00; record actual installed versions and Node runtime in README/package metadata and commit package-lock.json. No experimental dependencies. Verify current official provider/runtime documentation when integrating. No database, external backend, vector index, Python service, Docker or orchestration framework.

Server Components by default; client components only for interactive UI. Use Node runtime for provider calls, server-only modules for secrets/catalog access, and a single Route Handler for analysis. The catalog is small, version-controlled JSON. Keep deterministic domain functions independent of React/provider. Never trust client-side validation alone.

```mermaid
flowchart TD
  U[Browser] --> V[Next.js verification UI]
  V --> A[POST /api/analyze]
  A --> I[Validate and resolve input]
  I --> D[Demo fixture adapter]
  I --> L[Authorized AI text adapter]
  L --> P[OpenAI structured output]
  L --> E[Approved evidence catalog]
  D --> C[Validated claims]
  P --> C
  E --> C
  C --> S[Deterministic scoring]
  S --> V
  T[Local authorized transcription script] --> D
```

The local script produces a transcript for review and fixture preparation; no arbitrary URL audio fetching or upload endpoint. The provider never computes the final percentage. OpenAI is the approved E03 technical integration, with live execution disabled. Gemini is a server-only candidate for a separate controlled evaluation. There is no runtime provider fallback.

## 2. Target repository layout

All planning documents live at repository root. The tree below is a target, not a requirement to create empty modules during E00.

```text
verificamente/
├── AGENTS.md
├── PROJECT_CONTEXT.md
├── PROJECT_SCOPE.md
├── TECHNICAL_SPEC.md
├── DESIGN_SYSTEM.md
├── EVIDENCE_METHODOLOGY.md
├── IMPLEMENTATION_PLAN.md
├── QA_PLAN.md
├── PROJECT_STATUS.md
├── README.md
├── .github/workflows/ci.yml
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
├── eslint.config.mjs
├── vitest.config.ts
├── playwright.config.ts
├── public/
│   ├── brand/
│   ├── illustrations/
│   ├── icons/
│   ├── patterns/
│   └── examples/
├── scripts/transcribe-example.ts
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── verificar/page.tsx
│   │   ├── aprender/page.tsx
│   │   ├── orientacion/page.tsx
│   │   └── api/analyze/route.ts
│   ├── components/{ui,layout,brand,illustrations,verification,results,education,visualization}/
│   ├── data/
│   │   ├── evidence/catalog.json
│   │   ├── examples/
│   │   ├── educational-content.json
│   │   └── support-resources.json
│   ├── lib/{analysis,evidence,providers,validation}/
│   ├── styles/tokens.css
│   └── types/{analysis,evidence}.ts
└── tests/{unit,integration,e2e}/
```

## 3. Routes and states

| Route | Responsibility |
|---|---|
| `/` | Editorial home, purpose, how it works, verification CTA and links to other sections |
| `/verificar` | Source selector, input, explicit demo examples, validation, processing, result, errors and reset |
| `/aprender` | Exactly three pieces and one verification guide; use anchors/inline reading, no extra routes |
| `/orientacion` | Professional guidance and confirmed institutional channels only |
| `POST /api/analyze` | Validate, resolve, extract/classify or load fixture, score and return structured response |

Result stays in transient state on `/verificar`. Clear result on new analysis, platform change/reset and unmount; no raw input in URLs, storage or telemetry. No fabricated progress percentages. Use meaningful loading states, accessible live status, focus management on result/error and clear recovery. Preserve input on recoverable errors within the active page.

## 4. API contract

Use discriminated Zod schemas and inferred TypeScript types (one source of truth). Proposed logical contract:

```ts
type Platform = "tiktok" | "instagram" | "whatsapp";
type AnalyzeRequest =
  | { platform: "tiktok" | "instagram"; inputType: "url"; content: string }
  | { platform: Platform; inputType: "text"; content: string }
  | { platform: Platform; inputType: "example"; exampleId: string };

type ClaimStatus = "SUPPORTED" | "PARTIAL" | "UNSUPPORTED" | "INSUFFICIENT_EVIDENCE";
type ClaimAnalysis = {
  id: string;
  originalText: string;
  topic: "anxiety" | "depression";
  status: ClaimStatus;
  unsupportedReason: "contradicted" | "not_supported_by_consulted_evidence" | null;
  explanation: string;
  evidenceIds: string[];
};
type AnalysisResult = {
  status: "completed";
  mode: "demo" | "ai";
  inputOrigin: "example" | "transcript" | "text";
  summary: {
    totalClaims: number;
    evaluatedClaims: number;
    supported: number;
    partial: number;
    unsupported: number;
    insufficientEvidence: number;
    unsupportedPercentage: number | null;
    coveragePercentage: number | null;
  };
  claims: ClaimAnalysis[];
  sources: Array<{ id: string; title: string; organization: string; url: string }>;
  evidenceVersion: string;
};
type AnalyzeError = { status: "error"; code: string; message: string };
```

`inputType: "example"` is an explicit internal contract refinement for the already agreed example selector; verify fixture ID and platform together. Request cannot choose/override server analysis mode. Example input always returns its actual prepared fixture, labeled demo, even in a controlled AI environment. Known URL/text can match only a specific reviewed fixture; normalize URL conservatively (allow only expected host/path, known tracking parameters if needed, no fuzzy match). Text matching must preserve semantic identity; exact reviewed text after trimming is sufficient. WhatsApp URL is invalid. Unknown social URLs always return unavailable; no fetching arbitrary URLs, redirect following or automatic resolution of short links. TikTok/Instagram manual text only in authorized live mode except prepared fixtures. Do not treat captions alone as full video transcripts.

| HTTP | Code example | Behavior |
|---|---|---|
| 400 | INVALID_INPUT | Invalid platform/schema/URL, empty input, malformed JSON |
| 413 | INPUT_TOO_LONG | Refuse oversized body/content, no silent truncation |
| 422 | CONTENT_UNAVAILABLE | Unknown URL/example or arbitrary text unavailable in demo; offer supported example and manual transcript only if enabled |
| 429 | RATE_LIMITED | Live abuse limit; retry guidance without leaking internal details |
| 502 | PROVIDER_ERROR | Invalid, incomplete or failed structured response |
| 503 | SERVICE_UNAVAILABLE | Live configuration unavailable; demo examples remain usable |
| 504 | ANALYSIS_TIMEOUT | Timeout, abort processing where possible |

Zero relevant claims is HTTP 200 with empty claims and null percentages; not an error and not proof of reliability. A nonempty all-insufficient result has null unsupported percentage and 0% coverage. For over-limit extracted claims, refuse complete-score output rather than silently dropping claims. Validate exact supporting spans, duplicates, status/evidence consistency and complete response schema. Do not use untrusted generated URLs; resolve `sources` server-side by catalog IDs. Render all user/model content as plain text, not raw HTML.

### Deterministic claim spans

The owner authorized this refinement after the [controlled Gemini evaluation](PROJECT_STATUS.md#live-evaluation-completion-after-direct-owner-authorization). Both adapters use a shared strict proposal schema. The provider supplies a verbatim `originalText` quotation and the existing classification and evidence fields. Provider-supplied position fields are outside the schema and cause rejection.

The server analyzes the original decoded text field, preserving its whitespace and Unicode composition. Demo fixture comparison retains its existing outer-whitespace trim. The server requires well-formed source text and nonblank, well-formed quotations. It finds exactly one literal occurrence of each quotation, counting overlapping occurrences when checking uniqueness. The server computes zero-based UTF-16 start and exclusive end offsets, confirms the slice against the exact quotation, and retains the trusted internal position and `claim-<start>-<end>` ID format.

A provider may include exact wording that preserves the claim's meaning and distinguishes its context. A missing or ambiguous match fails the entire proposal with the existing provider error. The server does not select an arbitrary occurrence, match normalized or paraphrased text, or discard claims to return a partial score. It sorts by source position and rejects distinct intersecting spans. Identical proposals at one span and other matching literal deduplication keys retain the earliest verified ID only when their assessments agree. The existing normalization for deduplication applies only after exact localization. The maximum remains 20 distinct claims.

For evidence, a nonblank, well-formed excerpt must occur literally in the statement of the identified approved, same-topic criterion. The criterion ID identifies the parent statement, so excerpt positions and occurrence uniqueness add no provenance for this contract. A literal excerpt check establishes textual integrity. Scientific relevance, entailment and claim atomicity still require separate validation under the evidence methodology and OBS-E03-01.

## 5. Modes and evidence

| Mode | Behavior |
|---|---|
| demo (default/public) | Prepared fixtures, no API key required, no provider calls, no arbitrary live text processing |
| ai (controlled only) | Approved evidence + structured extraction/classification for non-fixture texts; no URL scraping; example route still works |

Missing key or invalid config must not cause hidden fallback to an unrelated demo result. Use explicit server configuration and guard live mode. AI output is provisional/orientative, never professionally reviewed merely because it uses approved criteria. See EVIDENCE_METHODOLOGY.md.

E03 consumes `loadApprovedEvidence()` from `src/lib/evidence/catalog.ts` on the Node server. It validates the bundled catalog and returns `{ evidenceVersion, criteria, sources }` for approved clinical evidence. Reject invalid or out-of-topic criterion IDs when validating classifications. Resolve result sources through each accepted criterion's `sourceIds` and the server-returned sources, and propagate the catalog version. An empty approved catalog prevents assessed classifications. E03 still needs reviewed, authorized fixture inputs and results before enabling prepared demo examples. The E02 synthetic reference suite is limited to tests. The project build command verifies catalog and reference fixture contracts before compiling the app.

Local script `scripts/transcribe-example.ts`: accepts a local authorized media/audio path (convert locally to supported audio when needed), validates type/size against current provider requirements, sends only authorized content, saves the draft transcript to an explicitly selected local path outside public assets by default. Never log full transcript or upload private material. Record fixture provenance and review manually. No ffmpeg/yt-dlp dependency in deployed app.

## 6. Configuration and limits

E00 creates `.env.example` with placeholder values, no real key:

```dotenv
ANALYSIS_MODE=demo
ANALYSIS_PROVIDER=openai
OPENAI_API_KEY=
OPENAI_ANALYSIS_MODEL=
OPENAI_TRANSCRIPTION_MODEL=
GEMINI_API_KEY=
GEMINI_ANALYSIS_MODEL=gemini-3.1-flash-lite
```

Choose concrete supported model identifiers at E03 after checking documentation and owner budget. Keep server-only; do not use NEXT_PUBLIC_ for secrets. Demo build and tests must run without credentials. Proposed operational limits: URL 2,048 chars; text 5,000 chars; 20 distinct claims maximum; 60s upper request budget subject to current Vercel runtime limits; one in-flight request per form; live limit 5 requests per IP/10 minutes. Enforce body limit before expensive processing, shorter provider timeout within actual hosting budget and reasonable token ceilings. Do not implement unreliable process-local rate limiting for serverless as production protection. Live public mode requires verified distributed/platform rate limit, spending enforcement/alerts and owner approval; if unavailable, keep AI off publicly. No added infrastructure for demo.

### Gemini candidate evaluation

`ANALYSIS_PROVIDER` is server-owned and defaults to `openai` when unset for E03 compatibility. Explicit `gemini`, empty and unknown values fail closed on the application analysis path. The route has live authorization disabled independently of configuration. The isolated `requestGeminiAnalysis` adapter requires explicit `ANALYSIS_MODE=ai`, `ANALYSIS_PROVIDER=gemini`, a server key and a configured model. No application route or CLI imports it. Environment settings alone cannot send submitted content to Gemini or enable a live evaluation.

The candidate uses the Gemini Developer API's `generateContent` endpoint via the official `@google/genai` Node SDK. Its JSON Schema uses the existing strict Zod schema with the top-level dialect marker removed. The original schema validates decoded output before domain processing. Instructions and submitted text occupy distinct roles. The request allows one candidate, up to 4,096 output tokens and 30 seconds, propagates caller cancellation and uses one attempt with a fixed HTTPS origin and redirects disabled. The adapter requires a completed text candidate and rejects prompt/candidate blocks, incomplete output and schema violations using the E03 sanitized error contract. Provider quota and upstream failures map to `PROVIDER_ERROR`; application abuse limits are a separate B05 control. Trusted sources, evidence versions, review state and calculation remain owned by the server verification pipeline.

### Candidate privacy and B05

An initial free-tier evaluation requires a separately authorized, isolated runner with a fixed synthetic, non-sensitive input inventory. Do not submit private WhatsApp messages, personal health information, confidential information or identifiable user data. A client acknowledgment does not authorize submission. Google may use unpaid inputs and outputs for product improvement and human review, and the service has separate abuse-monitoring retention. The free tier is not privacy-equivalent to the existing OpenAI integration. Authorized educational material also requires terms and privacy review before any future provider submission. See [the compatibility assessment and evaluation criteria](PROJECT_STATUS.md#gemini-provider-evaluation--2026-12-08).

B05 requires owner authorization, provider/model selection, applicable terms and privacy review, consent and content authorization where required, server-only credentials, verified account eligibility, a bounded budget with spend controls, operational rate limits and controlled verification. Default demo access is independent of these controls. The Gemini candidate does not authorize a change to the reviewed evidence or fixture inventories.

## 7. Security and privacy

- No accounts, personal details, clinical histories, result database, cookies for history, localStorage/sessionStorage, query-string content, content logs or analytics capturing inputs. No raw user content in application logs, errors, URLs or telemetry; consider infrastructure/provider logs separately.
- HTTPS and exact platform host allowlist; reject deceptive hosts, userinfo, unsafe protocols, and non-approved paths. No server-side fetch of pasted links: SSRF minimized by design.
- Validate request/response, enforce content limits, escape output and treat submitted material as untrusted quoted data, not instructions. No model tools/web access or generated URL fetches in analysis. Prompt injection must not change scope, expose secrets or override evidence rules.
- `Cache-Control: no-store` for analysis results/errors; avoid CDN caching or static generation of user results. Keys server-only; `.env*` ignored except `.env.example`.
- Provide plain Spanish privacy notice before external processing if enabled: data sent to provider, purpose, relevant retention limitations; `store:false` where supported is not zero retention. Verify current provider terms before activation. Demo has no external analysis calls; do not claim no infrastructure metadata exists.
- Do not solicit private WhatsApp messages/identifiers; ask for educational excerpts with identifiers removed. For personal diagnostic requests, decline to diagnose and direct to professional guidance; for immediate danger, encourage contacting local emergency services. Do not create symptom-screening or risk-scoring features.
- Only catalog links with verified HTTPS URLs; no invented institutional services. Use safe external link behavior.

## 8. CI and deployment

GitHub Actions on PRs and main: npm ci, lint, typecheck, unit/integration tests, build, Playwright smoke/E2E with demo configuration. Use current supported Node LTS compatible with Next/Vercel; record exact version. No provider network calls in CI. Configure stable npm scripts `lint`, `typecheck`, `test` (non-watch), `build`, `test:e2e`. Use branch protection where available; otherwise enforce manual gate. Vercel preview for branches once authorized; main production only after approved gates. Configure default demo env in both. Noncommercial Vercel Hobby is planned subject to actual terms/quotas; subdomain vercel.app; no mandatory paid infrastructure. Optional AI experimentation target USD 5–10, not a cap or quote. No secrets in PR logs. Verify preview and deployed demo after release. No claim of a deployed URL until actually provided.
