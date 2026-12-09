# Technical specification — VerificaMente

## 1. Architecture and stack

One modular Next.js application on Vercel, with App Router, React, strict TypeScript, Tailwind CSS, selected shadcn/ui primitives, Lucide as supporting iconography, custom SVG/CSS visuals, Fraunces + Geist Sans, Zod, official Google Gen AI Node SDK, Vitest, Playwright, GitHub Actions and npm. Use stable mutually compatible versions at E00; record actual installed versions and Node runtime in README/package metadata and commit package-lock.json. No experimental dependencies. Verify current official provider/runtime documentation when integrating. No database, external backend, vector index, Python service, Docker or orchestration framework.

Server Components by default; client components only for interactive UI. Use Node runtime for provider calls, server-only modules for secrets/catalog access, and a single Route Handler for analysis. The catalog is small, version-controlled JSON. Keep deterministic domain functions independent of React/provider. Never trust client-side validation alone.

```mermaid
flowchart TD
  U[Browser] --> V[Next.js verification UI]
  V --> A[POST /api/analyze]
  A --> I[Validate and resolve input]
  I --> D[Demo fixture adapter]
  I --> L[Authorized AI text adapter]
  L --> P[Gemini structured output]
  L --> E[Approved evidence catalog]
  D --> C[Validated claims]
  P --> C
  E --> C
  C --> S[Deterministic scoring]
  S --> V
  T[Offline transcript preparation and human review] --> D
```

The offline workflow supplies reviewed transcripts for fixture preparation. The app has no media upload or arbitrary URL fetching. The server computes the final percentage. The owner selected Google Gemini for text analysis. Public live execution is disabled.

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
├── scripts/validate-example-media.ts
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
  claims: Array<ClaimAnalysis & {
    citations?: Array<{ criterionId: string; sourceId: string; relevantSection?: string }>;
  }>;
  sources: Array<{
    id: string; title: string; organization: string; url: string;
    publishedAt?: string; updatedAt?: string;
  }>;
  evidenceVersion: string;
  evidencePolicy?: "professionally-approved-v1" | "academic-demonstration-v1" | "academic-static-v1";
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

### Deterministic source preparation and claim spans

The server prepares source segments, controls the evidence projection, verifies model proposals and computes scores. The model interprets statements and context, selects classifications, and chooses supporting criterion IDs. The application makes at most one provider request.

Use the original decoded text up to the existing 5,000 UTF-16 code-unit limit. Spanish `Intl.Segmenter` sentence boundaries define contiguous localization units. Common fragmented titles such as `Dra.` and `Sr.` are joined to the following text on the same line. Preserve exact punctuation, line breaks, whitespace and Unicode composition. Assign sequential request-local IDs (`s1`, `s2`, …) with internal UTF-16 start and exclusive end offsets. Unpunctuated text may occupy one segment. Segments are useful for localization even where sentence boundaries differ from claim boundaries.

The system message contains fixed classification, claim extraction and abstention instructions. The user-role JSON contains two fields, ordered `sourceSegments` carrying the complete decoded source exactly once as `{ id, text }` entries, and `eligibleCriteria` carrying version-resolved `{ id, topic, statement, explanation, limitations }` data. The source and catalog fields cannot supply trusted instructions. Offsets, source URLs and review metadata stay on the server. The adapter derives the strict JSON response schema from Zod and validates the decoded response against it.

The provider returns `{ limitExceeded, claims }`. Each claim contains `originalText`, `segmentIds`, `topic`, `status`, `explanation` (a known code) and `criterionIds`. A quotation can reference one segment or two consecutive segments in source order when it actually crosses the boundary. The server requires one well-formed nonblank literal match in that smallest region, including when searching for overlapping occurrences of the same quotation. Unknown, reversed, non-adjacent, overly broad or ambiguous references fail the entire response. Two segments are the supported bound for a single quotation. Complete surrounding context still reaches the model, which can identify the assertion with a shorter verbatim span if it preserves meaning.

The server derives absolute UTF-16 offsets, confirms the exact source slice and emits `claim-<start>-<end>` IDs. Multiple nonintersecting claims may reference the same segment. Distinct overlapping or nested spans fail closed. Once localized, lexical repeats are grouped using the existing case, spacing and Unicode-composition key and an optional terminal period. Compatible repeats keep the earliest proposed verified span. Conflicts reject the entire proposal. The maximum remains 20 distinct claims. A limit signal with an empty list returns the existing limit error, while contradictory mixed limit-and-claims output fails schema/domain acceptance.

Criterion IDs must belong to the effective clinical projection, match the claim topic, and satisfy the status/abstention rules without duplicates. The displayed explanation uses the server's classification reason and the complete catalog statement, explanation and limitations, as in the previous result presentation. Source links, available publication and update dates, and the evidence version resolve through that same validated catalog. Result claim `evidenceIds` still identify sources. Optional `citations` associate each criterion with each of its sources and carry the relevant section when it can be attributed. For a multi-source criterion the server only exposes a section for a source whose catalog section list names it. The consolidated list groups by source ID and retains the union of cited sections. Existing result payloads without these optional fields still parse. Fresh results record the versioned policy alongside the catalog hash. The review digest, date and reference continue to govern approval. Models supply neither excerpts nor provenance. Identifier integrity establishes attribution to an eligible catalog criterion. Semantic relevance, scientific entailment, claim atomicity and deduplication of differently worded statements still require separate validation. [Evidence methodology](EVIDENCE_METHODOLOGY.md#4-classification)

## 5. Modes and evidence

| Mode | Behavior |
|---|---|
| demo (default/public) | Prepared fixtures, no API key required, no provider calls, no arbitrary live text processing |
| demo (static academic scenarios) | Authored judgments and exact text from a version-bound bundled inventory, selected by exact platform and ID. No provider call. |
| ai (controlled application) | Professionally approved clinical evidence for authorized non-fixture text. Reviewed examples still use demo mode. |
| ai (local academic demonstration) | Versioned academic projection from the same catalog, one fixed authored text and one explicitly authorized terminal invocation. |

Missing key or invalid config must not cause hidden fallback to an unrelated demo result. Use explicit server configuration and guard live mode. AI output is provisional/orientative, never professionally reviewed merely because it uses approved criteria. See EVIDENCE_METHODOLOGY.md.

E03 consumes `loadApprovedEvidence()` from `src/lib/evidence/catalog.ts` on the Node server. It validates the bundled catalog and returns `{ evidenceVersion, criteria, sources }` for approved clinical evidence. Reject invalid or out-of-topic criterion IDs when validating classifications. Resolve result sources through each accepted criterion's `sourceIds` and the server-returned sources, and propagate the catalog version. An empty approved catalog prevents assessed classifications. E03 still needs reviewed, authorized fixture inputs and results before enabling prepared demo examples. The E02 synthetic reference suite is limited to tests. The project build command verifies catalog and reference fixture contracts before compiling the app.

### Static academic web demonstration

D19 extends D17 to separately labeled precomputed examples. The reserved `academic-` example IDs resolve only from `src/data/examples/academic.json` on explicit selection with the matching platform. The scenario selector exposes authored text for preview. The server validates the inventory, catalog version, exact quotations and eligible criterion IDs under `academic-static-v1`. The shared result assembler derives classifications' explanations, citation metadata and scores from authored judgments and the catalog. Stale or invalid fixture data disables this inventory. Arbitrary text and URLs cannot select this policy. The reviewed fixture path still requires professional approval and the published route remains unauthorized for live analysis.

### Offline transcript preparation

1. Confirm and record owner authorization and permission to use the local media, prepare a transcript, and publish the reviewed educational example. Establish the media provenance and permitted publication scope before processing. Exclude personal identifiers, private messages and clinical histories. Keep the source file in private local storage outside the checkout.
2. Run `npm run validate:example-media -- --authorized <local-media>`. The check accepts regular local files up to 25,000,000 bytes with a supported extension and matching container header (FLAC, MP3, MPGA, MPEG, MP4, M4A, OGG, WAV, WebM). Confirm the media decodes in the offline tool. The CLI reads only the local file, writes no output file, and reports neither its path nor contents.
3. Transcribe manually or use an externally installed Whisper-compatible tool with a local model, local decoding and network access disabled. Use a fresh, access-restricted output path outside the repository and public assets. Keep source media, drafts, and full transcript logs out of Git. Record the preparation method and, if applicable, tool and model versions.
4. A human compares the transcript to the source and corrects errors or flags unresolved ambiguity. Ingest only the authorized, reviewed material under the existing fixture schema. Record media provenance, permission, extraction method, reviewer decision/date/reference, reviewed claims and approved evidence. [Reviewed-example methodology](EVIDENCE_METHODOLOGY.md#6-demo-fixtures-and-validation-workflow)

The validator and documented workflow support offline fixture preparation. Actual transcription and transcript fidelity remain unverified until an authorized video has been transcribed and reviewed. Automated transcription of submitted media in the application remains unimplemented. The academic URL-to-transcript requirement and the prototype limitation remain documented in [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) and [PROJECT_SCOPE.md](PROJECT_SCOPE.md).

## 6. Configuration and limits

```dotenv
ANALYSIS_MODE=demo
GEMINI_API_KEY=
```

The key is optional for demo, build and tests. Keep it server-only, without a `NEXT_PUBLIC_` prefix. Operational boundaries are 2,048 characters for URLs, 5,000 for text, 20 distinct claims and a 60-second upper request budget. The endpoint enforces the body limit before analysis. Future live activation requires effective rate limits across instances, enforced spending controls and owner approval.

### Gemini analysis and authorization

`gemini-3.5-flash-lite` is the single model fixed in server code. The server-only handler uses the Gemini adapter after server-owned authorization, text-input and mode checks. The published route passes `controlledAnalysisAuthorized: false`. Environment variables, keys, request bodies, headers and query parameters cannot change the authorization. A server-side analysis dependency can be injected for isolated tests. An empty effective evidence projection prevents the engine from contacting the provider. The strict application and reviewed fixture paths use the approved projection. [Google model documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)

The adapter uses the Gemini Developer API's `generateContent` endpoint via the official `@google/genai` Node SDK. Its JSON Schema is derived from the existing strict Zod schema with the top-level dialect marker removed. The original schema validates decoded output before domain processing. Fixed system instructions are separate from `sourceSegments` and `eligibleCriteria` in the user-role JSON. The strict provider response schema is unchanged. The request allows one candidate, up to 4,096 output tokens and 30 seconds, propagates caller cancellation and uses one attempt with a fixed HTTPS origin and redirects disabled. There is no fallback model or provider. The adapter requires a completed text candidate and rejects prompt/candidate blocks, incomplete output and schema violations using the E03 sanitized error contract. Provider quota and upstream failures map to `PROVIDER_ERROR`. Trusted sources, evidence versions, UTF-16 span resolution and scoring remain owned by the server verification pipeline.

### Privacy and B05

Unpaid Gemini inputs and outputs may be used for product improvement and processed by human reviewers under the applicable terms. Provider abuse-monitoring retention must be assessed separately from application storage. Do not submit personal, sensitive or confidential material, including private WhatsApp messages and personal health information. Assess applicable eligibility and terms, including age and regional restrictions, before any further use. A client acknowledgment cannot authorize provider submission. [Gemini API terms](https://aistudio.google.com/docs/terms)

B05 remains open. A future local demonstration requires explicit owner authorization for the run, verified account eligibility, applicable terms and privacy settings, a server-only credential and confirmed USD 0 spend controls. Unrestricted public processing additionally requires a separate owner decision, cross-instance abuse controls, consent and content authorization, and scientific verification against professionally reviewed materials. B02 and B03 still govern that review and reviewed public fixtures.

### Local academic demonstration

1. Once the owner authorizes one run, verify the adult operator's eligibility, the account location and terms, the selected model's Free tier availability and quotas, and ensure billing cannot incur charges. Cancel the run if these conditions cannot be confirmed.
2. In a private local terminal using the repository's Node version, provide `GEMINI_API_KEY` to that process through a secure prompt or secret manager. Keep it out of command history and screen sharing. Run `ANALYSIS_MODE=ai node --conditions=react-server scripts/demonstrate-academic.mjs --authorized`. The command takes no content or paths and loads no environment files. It submits the fixed eligible criterion data and authored text once through the existing adapter.
3. Inspect the locally displayed result for exact spans, classifications, source citations, coverage, policy and catalog version. Present it as orientative academic output. End the session and remove the credential from the environment. Record only non-content verification outcomes. The public demo runs independently without credentials.

## 7. Security and privacy

- No accounts, personal details, clinical histories, result database, cookies for history, localStorage/sessionStorage, query-string content, content logs or analytics capturing inputs. No raw user content in application logs, errors, URLs or telemetry; consider infrastructure/provider logs separately.
- HTTPS and exact platform host allowlist; reject deceptive hosts, userinfo, unsafe protocols, and non-approved paths. No server-side fetch of pasted links: SSRF minimized by design.
- Validate request/response, enforce content limits, escape output and treat submitted material as untrusted quoted data, not instructions. No model tools/web access or generated URL fetches in analysis. Prompt injection must not change scope, expose secrets or override evidence rules.
- `Cache-Control: no-store` for analysis results/errors; avoid CDN caching or static generation of user results. Keys server-only; `.env*` ignored except `.env.example`.
- Provide plain Spanish privacy notice before external processing if enabled: data sent to provider, purpose, relevant retention limitations; `store:false` where supported is not zero retention. Verify current provider terms before activation. Demo has no external analysis calls; do not claim no infrastructure metadata exists.
- Do not solicit private WhatsApp messages/identifiers; ask for educational excerpts with identifiers removed. For personal diagnostic requests, decline to diagnose and direct to professional guidance; for immediate danger, encourage contacting local emergency services. Do not create symptom-screening or risk-scoring features.
- Only catalog links with verified HTTPS URLs; no invented institutional services. Use safe external link behavior.

## 8. CI and deployment

GitHub Actions on PRs and main: npm ci, lint, typecheck, unit/integration tests, build, Playwright smoke/E2E with demo configuration. Use current supported Node LTS compatible with Next/Vercel; record exact version. No provider network calls in CI. Configure stable npm scripts `lint`, `typecheck`, `test` (non-watch), `build`, `test:e2e`. Use branch protection where available; otherwise enforce manual gate. Vercel preview for branches once authorized; main production only after approved gates. Configure default demo env in both. Noncommercial Vercel Hobby is planned subject to actual terms/quotas; subdomain vercel.app; no mandatory paid infrastructure. The approved infrastructure and provider expenditure target is USD 0. No secrets in PR logs. Verify preview and deployed demo after release. No claim of a deployed URL until actually provided.
