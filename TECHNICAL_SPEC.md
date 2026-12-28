# Technical specification — VerificaMente

## 1. Architecture and stack

One modular Next.js application, with App Router, React, strict TypeScript, Tailwind CSS, selected shadcn/ui primitives, Lucide as supporting iconography, custom SVG/CSS visuals, Fraunces + Geist Sans, Zod, official Google Gen AI Node SDK, native fetch for Groq with a server-only JavaScript tokenizer, Vitest, Playwright, GitHub Actions and npm. Use stable mutually compatible versions at E00; record actual installed versions and Node runtime in README/package metadata and commit package-lock.json. No experimental dependencies. Verify current official provider/runtime documentation when integrating. No database, external backend, vector index, Python service, Docker or orchestration framework. The sole exception is the controlled local audiovisual demonstration (D23), where the Node server spawns a pinned Python acquisition tool per request as a short-lived subprocess. It is not a service. D31 adds one exception for Vercel: an internal transcription service built as a container (see [Hosted audiovisual analysis](#hosted-audiovisual-analysis-on-vercel-d31)). No public backend or orchestration framework is added. Hosted quota enforcement uses an external Redis store for operational counters only; it holds no content, history or personal data, and no application database is added.

Server Components by default; client components only for interactive UI. Use Node runtime for provider calls, server-only modules for secrets/catalog access, and a single Route Handler for analysis. The catalog is small, version-controlled JSON. Keep deterministic domain functions independent of React/provider. Never trust client-side validation alone.

```mermaid
flowchart TD
  U[Browser] --> V[Next.js verification UI]
  V --> A[POST /api/analyze]
  A --> I[Validate and resolve input]
  I --> D[Demo fixture adapter]
  I --> L[Authorized AI text adapter]
  L --> P[Selected provider structured output]
  L --> E[Approved evidence catalog]
  D --> C[Validated claims]
  P --> C
  E --> C
  C --> S[Deterministic scoring]
  S --> V
  T[Offline transcript preparation and human review] --> D
```

The offline workflow supplies reviewed transcripts for fixture preparation. The app has no media upload or arbitrary URL fetching. The controlled local audiovisual demonstration (§6) fetches only exact owner-enrolled Instagram Reels, never a URL derived from the request beyond its canonical publication ID. Under the local D35 opt-in the Reel does not have to be listed, and the same canonical form applies. The server computes the final percentage. Gemini remains the default verifier. Groq is available only as an explicit verifier for bounded local integration. Public live execution is disabled.

D20 requires automatic audiovisual processing of authorized real TikTok and Instagram Reels links. The controlled local Instagram path resolves an exact enrolled source, validates and transcribes the media and then invokes text verification. TikTok original-link processing remains unavailable. Earlier owner-run Instagram results predate the integrated S2 path. D22 allows official APIs and unofficial acquisition tools for bounded trials of selected original URLs. Check the applicable terms and media rights for the specific method and content. Terminate on the first denial, including login and challenge responses. Enforce byte and time limits, use transient memory or isolated scratch space, and delete temporary media on completion or failure. Permanent media storage is excluded. [E05-E1 feasibility report](E05_E1_FEASIBILITY_REPORT.md)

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
    citations?: Array<{ sourceId: string; relevantSection?: string }>;
  }>;
  sources: Array<{
    id: string; title: string; organization: string; url: string;
    publishedAt?: string; updatedAt?: string;
  }>;
  catalogRevision: string; // "academic-1"; the catalog digest stays on the server
  evidencePolicy?: "professionally-approved-v1" | "academic-demonstration-v1" | "academic-static-v1";
  transcript?: { content: string };
};
type PublicErrorCategory = "invalid_input" | "temporarily_unavailable" | "analysis_unavailable"
  | "content_too_large" | "content_not_supported";
type AnalyzeError = { status: "error"; code: string; message: string; category?: PublicErrorCategory; next?: string };
```
The types above are the public response. `toPublicResult` (`src/lib/analysis/public-result.ts`) is an allowlist applied to every successful response; the internal result (`src/types/analysis-internal.ts`) additionally keeps the catalog digest (`evidenceVersion`), the transcription provider and criterion IDs. Every object in the projection, including `summary` and `sources[]`, is rebuilt field by field. The client parses with the strict public schema. `/verificar` receives only the privacy details needed for each external processing role (data conditions and policy link) and the enforced video size limit, not provider identifiers.

`catalogRevision` is bound to one exact digest in `src/lib/evidence/revisions.ts`. The historical catalog resolves to `academic-1`. The corrected S2 catalog resolves to `academic-2`. Unregistered digests fail closed. The evidence prebuild tests check both bindings and the S2 metadata.


### Failure causes and public categories (E05-E8.2 and E05-E8.3)

The cause (`failureReasonSchema` in `src/types/analysis-internal.ts`) is a closed server-side vocabulary and is never serialized. `src/lib/analysis/failure-guidance.ts` maps each value to a neutral `category`, a Spanish `message` and a `next` step. The mapping never changes the HTTP status and carries no URL, path, provider text, configuration or content. A categorized error is sent only when the server can confirm the cause; otherwise `category` and `next` are absent and `message` stays generic. Request validation errors carry `invalid_input`, which the client attaches to the field.

| Category | Client behavior | Internal causes |
|---|---|---|
| `invalid_input` | Focus and mark the field | request validation |
| `temporary_limit` | Not shown as a failure. Manual retry, blocked until `retryAfterSeconds` passes when that time is known | `provider_rate_limited`, `analysis_in_progress` |
| `daily_limit` | Not shown as a failure. No retry button; offer prepared examples | `provider_daily_limit` |
| `temporarily_unavailable` | Manual retry | `acquisition_timeout`, `acquisition_failed`, `transcription_timeout`, `transcription_failed`, `verification_timeout`, `verification_failed`, `provider_unavailable` |
| `analysis_unavailable` | Review input; offer prepared examples | `link_not_prepared`, `text_not_prepared`, `text_analysis_disabled`, `not_enrolled`, `unsupported_publication`, `live_not_configured`, `access_denied`, `transcription_unavailable` |
| `content_too_large` | Review input | `media_too_large`, `media_too_long`, `transcript_too_long`, `transcription_media_too_large`, `transcription_payload_too_large`, `verification_input_too_large`, `too_many_claims` |
| `content_not_supported` | Review input | `media_unavailable`, `unsupported_format`, `missing_audio`, `invalid_media`, `no_speech`, `unclear_speech` |

Nothing retries automatically and the entered content stays in the form. `retryAfterSeconds` (1 to 600) comes only from the local quota window or a usable provider `Retry-After`; it is absent when the provider gave no time, and for hosted runs, whose shared store reports none. The internal `PROVIDER_ERROR` code is published as `ANALYSIS_FAILED`.

`not_enrolled` and `unsupported_publication` are sent only when `ANALYSIS_MODE=ai` and a local enrollment is loaded. They never list or hint at enrolled publications. Input validation errors, an unknown example, the overall request budget expiring and unexpected failures have no reason. An unknown extractor failure uses the generic acquisition reason. A partial file at the ceiling alone does not confirm oversize.

**Progress of a waiting analysis (D35).** A local Reel analysis may wait for the minute quota after transcription. If the client accepts `application/x-ndjson`, the response becomes a 200 NDJSON stream when that wait starts: `{"status":"waiting","retryAfterSeconds":n}`, then `{"status":"processing"}`, then the usual completed or error body as the last line. Every other response, and every response to a client that accepts only JSON, is unchanged. An error that ends a stream carries its code in the body, because the 200 status was already sent. The page shows processing, waiting, a short limit, a daily limit and a failure as separate states.

### Mode messaging (E05-E8.2)

`/verificar` is rendered per request. `describeLiveAnalysis` (`src/lib/analysis/live-mode.ts`) reports live behavior only when the server is local, `ANALYSIS_MODE=ai`, a valid local enrollment exists, and the selected verification provider passes preflight. The audiovisual option additionally requires an enrolled URL, or the local D35 opt-in, and an available transcriber. WhatsApp text is described only when the local opt-in is present. It passes the client only what the pre-submission privacy notice states about each recipient. Otherwise the page states demo mode. This is copy only and authorizes nothing.

The notice lists each transfer for the selected platform and configuration: the publication platform contacted for acquisition, local or external transcription, and external verification, with what each one receives. It states the Gemini API unpaid-service use of submitted content and Groq's default logging window, links both policies, and promises no external zero retention, because billing and data-control settings are not verified by the application. Re-read the [Gemini API terms](https://ai.google.dev/gemini-api/terms) and [Groq data documentation](https://console.groq.com/docs/your-data) before changing it.

`inputType: "example"` is an explicit internal contract refinement for the already agreed example selector; verify fixture ID and platform together. Request cannot choose/override server analysis mode. Example input always returns its actual prepared fixture, labeled demo, even in a controlled AI environment. Known URL/text can match only a specific reviewed fixture; normalize URL conservatively (allow only expected host/path, known tracking parameters if needed, no fuzzy match). Text matching must preserve semantic identity; exact reviewed text after trimming is sufficient. WhatsApp URL is invalid. Unknown social URLs always return unavailable; no fetching arbitrary URLs, redirect following or automatic resolution of short links. The only exception is an exact enrolled Instagram Reel in the controlled local demonstration (§6). TikTok/Instagram manual text only in authorized live mode except prepared fixtures. Do not treat captions alone as full video transcripts.

| HTTP | Code example | Behavior |
|---|---|---|
| 400 | INVALID_INPUT | Invalid platform/schema/URL, empty input, malformed JSON |
| 413 | INPUT_TOO_LONG | Refuse oversized body/content, no silent truncation |
| 422 | CONTENT_UNAVAILABLE | Unknown URL/example or arbitrary text unavailable in demo; offer supported example and manual transcript only if enabled |
| 429 | RATE_LIMITED | Live abuse limit; retry guidance without leaking internal details |
| 502 | ANALYSIS_FAILED | Invalid, incomplete or failed structured response |
| 503 | SERVICE_UNAVAILABLE | Live configuration unavailable; demo examples remain usable |
| 504 | ANALYSIS_TIMEOUT | Timeout, abort processing where possible |

Zero relevant claims is HTTP 200 with empty claims and null percentages; not an error and not proof of reliability. A nonempty all-insufficient result has null unsupported percentage and 0% coverage. For over-limit extracted claims, refuse complete-score output rather than silently dropping claims. Validate exact supporting spans, duplicates, status/evidence consistency and complete response schema. Do not use untrusted generated URLs; resolve `sources` server-side by catalog IDs. Render all user/model content as plain text, not raw HTML.

### Deterministic source preparation and claim spans

The server prepares source segments, controls the evidence projection, verifies model proposals and computes scores. The model interprets statements and context, selects classifications, and chooses supporting criterion IDs. A text analysis makes at most one provider request. The controlled local audiovisual analysis makes at most two (transcription, then verification when speech was transcribed), one attempt each.

Use the entire decoded source. The limit is 5,000 UTF-16 code units for pasted text and 8,000 for a normalized enrolled audiovisual transcript. Spanish `Intl.Segmenter` sentence boundaries define contiguous localization units. Common fragmented titles such as `Dra.` and `Sr.` are joined to the following text on the same line. Preserve exact punctuation, line breaks, whitespace and Unicode composition. Assign sequential request-local IDs (`s1`, `s2`, …) with internal UTF-16 start and exclusive end offsets. Unpunctuated text may occupy one segment. Segments are useful for localization even where sentence boundaries differ from claim boundaries.

The system message contains fixed classification, claim extraction and abstention instructions. The user-role JSON contains two fields, ordered `sourceSegments` carrying the complete decoded source exactly once as `{ id, text }` entries, and `eligibleCriteria` carrying version-resolved `{ id, topic, statement, explanation, limitations }` data. The source and catalog fields cannot supply trusted instructions. Offsets, source URLs and review metadata stay on the server. The adapter derives the strict JSON response schema from Zod and validates the decoded response against it.

The baseline Gemini contract returns `{ limitExceeded, claims }`. Each claim contains `originalText`, `segmentIds`, `topic`, `status`, `explanation` (a known code) and `criterionIds`. S2 uses the same envelope and quotation fields, with criterion IDs supplied per characterized part. A quotation can reference one segment or two consecutive segments in source order when it actually crosses the boundary. The server requires one well-formed nonblank literal match in that smallest region, including when searching for overlapping occurrences of the same quotation. Unknown, reversed, non-adjacent, overly broad or ambiguous references fail the entire response. Two segments are the supported bound for a single quotation. Complete surrounding context still reaches the model, which can identify the assertion with a shorter verbatim span if it preserves meaning.

The server derives absolute UTF-16 offsets, confirms the exact source slice and emits `claim-<start>-<end>` IDs. Multiple nonintersecting claims may reference the same segment. Distinct overlapping or nested spans fail closed. Once localized, lexical repeats are grouped using the existing case, spacing and Unicode-composition key and an optional terminal period. Compatible repeats keep the earliest proposed verified span. Conflicts reject the entire proposal. The maximum remains 20 distinct claims. A limit signal with an empty list returns the existing limit error, while contradictory mixed limit-and-claims output fails schema/domain acceptance.

Criterion IDs must belong to the effective clinical projection, match the claim topic, and satisfy the status/abstention rules without duplicates. The displayed explanation uses the server's classification reason and the complete catalog statement, explanation and limitations, as in the previous result presentation. Source links, available publication and update dates, and the evidence version resolve through that same validated catalog. Result claim `evidenceIds` still identify sources. Optional `citations` associate each criterion with each of its sources and carry the relevant section when it can be attributed. For a multi-source criterion the server only exposes a section for a source whose catalog section list names it. The consolidated list groups by source ID and retains the union of cited sections. Existing result payloads without these optional fields still parse. Fresh results record the versioned policy alongside the catalog hash. The review digest, date and reference continue to govern approval. Models supply neither excerpts nor provenance. Identifier integrity establishes attribution to an eligible catalog criterion. Semantic relevance, scientific entailment, claim atomicity and deduplication of differently worded statements still require separate validation. [Evidence methodology](EVIDENCE_METHODOLOGY.md#4-classification)

## 5. Modes and evidence

| Mode | Behavior |
|---|---|
| demo (default/public) | Prepared fixtures, no API key required, no provider calls, no arbitrary live text processing |
| demo (static academic scenarios) | Authored judgments and exact text from a version-bound bundled inventory, selected by exact platform and ID. No provider call. |
| ai (controlled application) | Professionally approved clinical evidence for authorized non-fixture text. Reviewed examples still use demo mode. |
| ai (local academic demonstration) | Revision 1 for the fixed authorized terminal example and for Gemini. Revision 2 with S2 for the authorized local Groq WhatsApp and enrolled Instagram paths. |

Missing key or invalid config must not cause hidden fallback to an unrelated demo result. Use explicit server configuration and guard live mode. AI output is provisional/orientative, never professionally reviewed merely because it uses approved criteria. See EVIDENCE_METHODOLOGY.md.

E03 consumes `loadApprovedEvidence()` from `src/lib/evidence/catalog.ts` on the Node server. It validates the bundled catalog and returns `{ evidenceVersion, criteria, sources }` for approved clinical evidence. Reject invalid or out-of-topic criterion IDs when validating classifications. Resolve result sources through each accepted criterion's `sourceIds` and the server-returned sources, and propagate the catalog version. An empty approved catalog prevents assessed classifications. E03 still needs reviewed, authorized fixture inputs and results before enabling prepared demo examples. The E02 synthetic reference suite is limited to tests. The project build command verifies catalog and reference fixture contracts before compiling the app.

### Static academic web demonstration

D19 extends D17 to separately labeled precomputed examples. The reserved `academic-` example IDs resolve only from `src/data/examples/academic.json` on explicit selection with the matching platform. The scenario selector exposes authored text for preview. The server validates the inventory, catalog version, exact quotations and eligible criterion IDs under `academic-static-v1`. The shared result assembler derives classifications' explanations, citation metadata and scores from authored judgments and the catalog. Stale or invalid fixture data disables this inventory. Arbitrary text and URLs cannot select this policy. The reviewed fixture path still requires professional approval and the published route remains unauthorized for live analysis.

### Offline transcript preparation

1. Confirm and record owner authorization and permission to use the local media, prepare a transcript, and publish the reviewed educational example. Establish the media provenance and permitted publication scope before processing. Exclude personal identifiers, private messages and clinical histories. Keep the source file in private local storage outside the checkout.
2. Run `npm run validate:example-media -- --authorized <local-media>`. The check accepts regular local files up to 25,000,000 bytes with a supported extension and matching container header (FLAC, MP3, MPGA, MPEG, MP4, M4A, OGG, WAV, WebM). Confirm the media decodes in the offline tool. The CLI reads only the local file, writes no output file, and reports neither its path nor contents.
3. Transcribe manually or use an externally installed Whisper-compatible tool with a local model, local decoding and network access disabled. Use a fresh, access-restricted output path outside the repository and public assets. Keep source media, drafts, and full transcript logs out of Git. Record the preparation method and, if applicable, tool and model versions.
4. A human compares the transcript to the source and corrects errors or flags unresolved ambiguity. Ingest only the authorized, reviewed material under the existing fixture schema. Record media provenance, permission, extraction method, reviewer decision/date/reference, reviewed claims and approved evidence. [Reviewed-example methodology](EVIDENCE_METHODOLOGY.md#6-demo-fixtures-and-validation-workflow)

The validator and documented workflow support offline fixture preparation. Actual transcription and transcript fidelity remain unverified until an authorized video has been transcribed and reviewed. Automatic transcription of submitted URLs is a separate D20 requirement. The app supports controlled enrolled Instagram Reels. TikTok remains unavailable. [Academic context](PROJECT_CONTEXT.md) · [Approved scope](PROJECT_SCOPE.md) · [Feasibility and test plan](E05_E1_FEASIBILITY_REPORT.md)

## 6. Configuration and limits

```dotenv
ANALYSIS_MODE=demo
GEMINI_API_KEY=
```

### Enforced limits of the audiovisual path

| Limit | Value | Enforced in |
|---|---|---|
| Media file size | Whisper 20 MiB (20,971,520 bytes); Gemini 5 MiB (5,242,880 bytes), inclusive | `tools/media-limits.json`, exact selected-format size and yt-dlp `max_filesize`, `RLIMIT_FSIZE`, Python post-download check, Node regular-file/header check and both transcription adapters. Whisper also checks its input in Python. |
| Verified media duration | 180 s inclusive for both providers | `tools/media-limits.json`; independent ffprobe checks the larger of the container and available audio/video track durations; Node acquisition and transcription recheck before processing. |
| Acquisition deadline | 45 s tool download; 50 s hard acquisition limit including probe and process-group termination | `acquire.py` (`TIMEOUT`), `limits.ts` (`ACQUISITION_DEADLINE_MS`) |
| Network socket / ffprobe | 8 s / up to 10 s within the stage deadline, at most 32 probed streams; zero retries | `acquire.py` |
| Acquisition report | 16 KiB stdout; stderr discarded | `acquire.ts` |
| Local transcription | 40 s, 256 KiB stdout, 2,000 segments, bounded 16 kHz mono PCM buffer (about 11 MiB) | `whisper-transcription.ts`, `whisper_transcribe.py` |
| Gemini transcription | 30 s, 4,096 output tokens, 2,000 validated segments, one attempt; serialized JSON body below 20,000,000 bytes | `gemini-transcription.ts`, `transcript-contract.ts` |
| Normalized audiovisual transcript | 8,000 UTF-16 code units, inclusive | `transcript.ts`, `limits.ts`; refuse excess without trimming speech |
| Scientific verification | 30 s, one attempt; 4,096 Gemini or 3,072 Groq S2 completion tokens; 20 claims; 2 segments per quotation | `gemini-analysis.ts`, `verify-content.ts`, `source-segments.ts` |
| Temporary storage / cleanup | One combined MP4 or in-progress partial; scratch `0700`, files created with private permissions; 10 s request allocation for cleanup and response | `live-media.ts` awaits removal before scientific verification or failure return |
| Request body / URL / text | 32 KiB / 2,048 / 5,000 characters | `analyze-handler.ts`, `analyze-request.ts` |
| Request budget | 60 s; 130 s for live audiovisual | `analyze-handler.ts`, `live-media.ts` (50 + 40 + 30 + 10) |
| Local capacity / enrollment | 1 media job and up to 2 text jobs; 3 publications, 10 raw entries, 4 KiB file | `live-media.ts`, `local-authorization.ts` |

The offline transcript preparation tool has its own 25,000,000-byte ceiling (`src/lib/analysis/local-media.ts`) and is not part of the live path.

The key is optional for demo, build and tests. Keep it server-only, without a `NEXT_PUBLIC_` prefix. Operational boundaries are 2,048 characters for URLs, 5,000 for text, 20 distinct claims and a 60-second budget for demo and manual text. The endpoint enforces the body limit before analysis. Future live activation requires effective rate limits across instances, enforced spending controls and owner approval.

### Gemini analysis and authorization

`gemini-3.5-flash-lite` is the single model fixed in server code. The server-only handler uses the Gemini adapter after server-owned authorization, text-input and mode checks. The published route passes `controlledAnalysisAuthorized: false`. Environment variables, keys, request bodies, headers and query parameters cannot change the authorization. A server-side analysis dependency can be injected for isolated tests. An empty effective evidence projection prevents the engine from contacting the provider. The strict application and reviewed fixture paths use the approved projection. [Google model documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)

The adapter uses the Gemini Developer API's `generateContent` endpoint via the official `@google/genai` Node SDK. Its JSON Schema is derived from the existing strict Zod schema with the top-level dialect marker removed. The original schema validates decoded output before domain processing. Fixed system instructions are separate from `sourceSegments` and `eligibleCriteria` in the user-role JSON. The strict provider response schema is unchanged. The request allows one candidate, up to 4,096 output tokens and 30 seconds, propagates caller cancellation and uses one attempt with a fixed HTTPS origin and redirects disabled. There is no fallback model or provider. The adapter requires a completed text candidate and rejects prompt/candidate blocks, incomplete output and schema violations using the E03 sanitized error contract. Upstream 429 and 503 map to `SERVICE_UNAVAILABLE`. Other transport or malformed response failures map to `PROVIDER_ERROR`. Trusted sources, evidence versions, UTF-16 span resolution and scoring remain owned by the server verification pipeline.

### Controlled local audiovisual demonstration

D23–D27 govern this path, which implements the Instagram part of D20 for local Linux/WSL use. It is disabled in the published route.

1. **Authorization.** `src/lib/media/local-authorization.ts` reads the git-ignored `local/live-media.json` per request, and only when it is a regular, non-symlink file of at most 64 KiB that is not group- or world-writable. Format: `{"version":1,"ownerAuthorizedLocalDemonstration":true,"enrolled":[{"platform":"instagram","url":"https://www.instagram.com/reels/<id>"}]}` with every authorized publication listed individually. The optional boolean `allowAnyPublicInstagramReel` (D35, absent means false) accepts any public Reel and allows an empty list. It exists only in this file: the hosted loader never sets it, and the handler also ignores it for a hosted configuration or when `VERCEL` is set. Input validation, the canonical publication ID, the egress policy, access-denial handling and every limit still apply. There is no numerical publication limit; the file size is a resource bound. The `/reel/` and `/reels/` forms of one publication count once. Any anomaly, absence or a `VERCEL` environment disables live media. A present but refused file writes one sanitized `[live-media]` line with a closed reason (`unreadable`, `not_regular_file`, `too_large`, `unsafe_permissions`, `invalid_json`, `invalid_schema`, `invalid_url`); an absent file is silent. Request bodies, headers and environment variables cannot enable it. `ANALYSIS_MODE=ai` and valid configuration for both selected providers are also required, otherwise the response is `SERVICE_UNAVAILABLE`. Creating the file records the owner's separate acknowledgement of platform access permission, media and audio rights, selected providers' data handling and B05. It is not authentication and does not make those determinations.
2. **Flow.** After validation and fixture resolution, the server acquires an authorized Instagram Reel, by its canonical address, via `/usr/bin/python3 -IB tools/media-acquisition/acquire.py` using an argument array, no shell and a scrubbed environment (`PATH`, `HOME`, `LC_ALL`). The pinned yt-dlp 2026.12.06 adapter stops at access refusal, login or challenge. It requests one direct HTTPS MP4 with audio and video, favoring a rendition near or below 480 pixels on the shorter side and avoiding variants with a known excessive size when a candidate remains. It uses neither a second download nor a re-encode. Exact selected-format size or declared HTTP length can refuse a download early. Estimated size and extractor publication duration are advisory because they may not describe the actual rendition. FFprobe independently validates the downloaded container and its audio and video tracks before either transcriber runs. Only an explicit size rejection, actual oversize file or `EFBIG` confirms a byte-limit failure. The Node server validates the report and the regular MP4 in its private scratch directory. The same file serves transcription and is removed on success, failure, timeout or cancellation, before scientific verification.
3. **Transcription (D27).** The provider is chosen only by server configuration, `LIVE_TRANSCRIPTION_PROVIDER` (`src/lib/media/transcription-provider.ts`): unset or `whisper` selects the primary local provider, `gemini` selects the alternative, any other value returns `SERVICE_UNAVAILABLE`. Requests cannot choose it. The choice is resolved before any platform request, exactly one transcription pass runs per application request, and there is no fallback in either direction. Both providers implement `RequestTranscription` and return the same validated timestamped-segment contract.
   - **Local Faster-Whisper (primary).** Node gives the same scratch path to `tools/transcription/venv/bin/python -IB tools/transcription/whisper_transcribe.py` using a fixed argument array and a scrubbed offline environment (`PATH`, `HOME`, `LC_ALL`, `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`). No full video buffer in Node, media recopy, or extra audio file is needed. PyAV decodes only the first audio track of the local MP4 into bounded 16 kHz mono PCM, allowing up to 0.25 s of decoder padding after independent duration verification and rejecting excess rather than clipping it. CPU INT8 `small`, forced Spanish, VAD, local-only weights, one pass and the network audit hook are retained. Real audio and video tracks are required. Missing installation fails closed before acquisition. Setup uses `tools/transcription/requirements.txt` and `tools/transcription/fetch_model.py`; `venv/` and `models/` are git-ignored.
   - **Gemini (explicit alternative).** Node opens the capped scratch file and sends Base64 inline MP4 to the fixed `generateContent` endpoint with redirects disabled, one candidate, no tools and no fallback. H.264/AAC remain the evidenced codecs. Base64 expands the file to `4 × ceil(bytes / 3)` bytes, so 5 MiB encodes to 6,990,508 bytes and 20 MiB to 27,962,028 bytes before JSON, the prompt or schema. The transport checks the byte length of the complete serialized body. Google's input-method table lists 100 MB generally, while the video-inline instructions specify under 20 MB total and recommend inline for short clips. Use the stricter documented request size and keep the existing 5 MiB project cap. The 180 s local input ceiling does not establish Gemini's latency or transcription fidelity near that duration. [Video guide](https://aistudio.google.com/docs/video-understanding#inline-video) · [File input methods](https://aistudio.google.com/docs/file-input-methods#method-comparison)
4. **Normalization and verification.** `normalizeTranscript` in `src/lib/media/transcript.ts` keeps the original timestamped fragments and builds one source text of at most 8,000 UTF-16 code units. Fragment boundaries are audio-chunk artifacts, not grammar: each fragment is trimmed with inner whitespace collapsed, then joined to the next with one space, or one newline when it ends a sentence (`.`, `!`, `?` or `…`, optionally followed by closing quotes or brackets). No punctuation or words are invented, so a sentence split over any number of fragments is one grammatical segment and can be quoted whole. Fragment timestamps and UTF-16 offsets are kept as provenance and never sent onward. Sentence segmentation (`source-segments.ts`) additionally treats titles (`Dr.`, `Lic.`, `Ing.` …) and quantity abbreviations (`aprox.`, `pág.`, `fig.` …) as non-terminal; `etc.` is not, because it can close a sentence. No speech or any `[inaudible]` span returns `CONTENT_UNAVAILABLE` and an over-limit transcript returns `INPUT_TOO_LONG`, without a second request. Otherwise the existing engine runs under `academic-demonstration-v1` with `inputOrigin: "transcript"`. Quotation (exact, unique, at most two consecutive grammatical segments), criterion, overlap, abstention and scoring rules are unchanged and fail closed: an invalid claim rejects the analysis and is never silently dropped. Zero relevant claims return N/D.
   - **Prompt (E05-E8).** The trusted instructions state an explicit decision order: (1) out-of-domain assertions produce no claim; (2) relevant assertions with no applicable criterion are returned as `INSUFFICIENT_EVIDENCE` with `no_applicable_evidence`; (3) assertions with applicable criteria are classified `SUPPORTED`, `PARTIAL` or `UNSUPPORTED`. Quotations must be semantically complete, including an essential antecedent from the preceding sentence (two consecutive segments), otherwise `insufficient_context`. Four short synthetic Spanish examples clarify the behavior. The catalog, status semantics and validation are unchanged. **Live model-quality acceptance of this prompt is pending**; offline tests verify only the wording and the deterministic validation.
   - **Contracts.** `src/lib/media/transcript-contract.ts` holds the provider-neutral `MediaTranscript`, `RequestTranscription` and the shared timing validation used by both transcription providers. Both adapters use the shared structured input representation. Gemini retains its baseline contract and the local Groq path uses the selected S2 instructions and schema. E05-E8.1 includes `transcript` on completed enrolled audiovisual results, including zero claims or N/D scores. `content` is the exact normalized string passed to verification. The server result also records the resolved `provider`, which the public response omits. Authored scenarios, reviewed fixtures, manual text and errors omit it. The client keeps it in the current result in memory and clears that result on reset or replacement. Copying explicitly writes the same string to the user's clipboard.
5. **Budget.** The local audiovisual request budget is 130 s from handler entry (D26 as revised by D27): 50 s acquisition hard limit, a 40 s transcription stage (local Whisper including model load; the Gemini alternative keeps its 30 s deadline), 30 s verification and 10 s for cleanup and response. Demo and text requests keep the 60 s budget. One local audiovisual request can run at a time, independently of two concurrent text requests. A full capacity group returns `RATE_LIMITED` immediately. There is no queue or fixed delay between requests. **Quota wait (D35).** Locally, a Reel is admitted while the minute window is full if the quota will free up in time. If the exact reservation still does not fit after transcription, that same request waits and then makes its only provider request. The wait must end 40 s before the budget does (30 s verification and 10 s response), so no deadline grows; otherwise it is refused with the known time. The temporary video is already deleted, the media slot stays taken, and cancelling sends nothing. Daily limits and holds without a known time are refused before acquisition. Text requests and hosted runs never wait. Before any platform request, `provider_selection` validates the selected verifier and separately checks the transcription provider and its key or installation. For Groq S2, this stage also checks existing quota and upstream holds against the source-independent minimum of 3,584 tokens (512 framing plus 3,072 completion). This check runs after media capacity admission and before scratch allocation, does not reserve capacity or call Groq, and returns a sanitized 503 if the quota cannot be available in time. Exact admission and synchronous reservation still occur after transcription and before dispatch. Missing configuration returns `SERVICE_UNAVAILABLE` without acquisition or transcription. Upstream HTTP 429 and 503 return `SERVICE_UNAVAILABLE` (temporary provider unavailability), distinct from `CONTENT_UNAVAILABLE` (inaccessible media) and from other provider failures (`PROVIDER_ERROR`). There is no retry or fallback. Failures map to the existing sanitized codes and never include URLs, paths, transcripts or provider text. On the local server console, each live stage writes one `[live-media]` JSON line with the stage (provider_selection, acquisition, codec_check, transcription, normalization, verification), outcome, duration, aggregate non-negative integer counts (original transcription segments, normalized characters, grammatical source segments, provider-proposed claims, validated claims, evaluated claims, insufficient-evidence claims) and, on failure, closed-vocabulary categories (tool status, upstream HTTP status, finish reason, validation category). Keys, URLs, media, transcripts, claim text, provider reasoning, raw provider responses and provider messages are never read or logged. These lines exist only on the enrolled live path.
6. **Limits.** Linux/WSL only (POSIX signals, `/tmp`, `/usr/bin/python3`, ffprobe). No deployment compatibility is claimed. TikTok is not implemented. No media or transcript is persisted or logged.

### Hosted audiovisual analysis on Vercel (D31)

`vercel.json` routes all public traffic to the Next.js service. The `transcription` service has no rewrite and is reachable only through the `TRANSCRIPTION_SERVICE_URL` binding, read by server functions. It exposes `GET /health` and `POST /transcribe` with exactly `{"url"}` in canonical Reel form. It runs `acquire.py` and `whisper_transcribe.py` as the unprivileged `app` user with scrubbed environments, in a private per-request `/tmp` directory removed on every outcome, one request per instance (429 when busy). Deadlines are 50 s acquisition and 180 s transcription; a closed caller connection kills the tool's process group. The response carries the two raw tool outcomes, so the application interprets local and hosted reports with the same code. The application waits at most 240 s, within a 280 s media budget and a 300 s function limit.

Every `POST` needs the server-only `TRANSCRIPTION_SERVICE_TOKEN` (32 to 256 printable ASCII characters) in `X-VerificaMente-Service-Key`, compared in constant time before the body is used or anything is allocated. Without a configured secret the service answers 503. The server must run as root so it can start the tools as `app`; if it cannot switch accounts, health reports not ready and no tool runs. On `SIGTERM` it refuses new work, kills the active process group, removes the scratch directory, answers 503 and exits, well within the platform's [30-second grace period](https://vercel.com/docs/functions/runtimes/container). The image carries no setuid or setgid files.

Hosted analysis requires `HOSTED_LIVE_ANALYSIS=enabled`, `ANALYSIS_MODE=ai`, Groq with S2, the shared store settings, and an explicit Reel list or the text flag. A Reel list also requires the transcription provider, binding and service secret. Each publication is listed individually, with no numerical limit. `VERIFICAMENTE_DEMO_ONLY=1` overrides everything. The server environment is the authorization record here, in place of the local file (D24); the owner approved this as an [amendment to D24 and D31](PROJECT_STATUS.md#approved-d24d31-amendment-d32) (D32). Request bodies, headers and query parameters never grant authorization.

**Admission order.** Configuration and verifier readiness, then authorization, then a capacity slot (in process and deployment-wide), then for media a quota precheck, then the optional Firewall check, then the work. The exact reservation is made atomically immediately before provider dispatch. Unlisted or unconfigured requests use no shared capacity. Every exit releases the slot.

**Shared limits (Upstash Redis REST).** Lua scripts use the store's clock. The rolling limits match the local ones: 30 requests and 8,000 tokens per minute, 1,000 requests and 200,000 tokens per day. A reservation stays after any response or ambiguous dispatch. A provider 429 with its `Retry-After`, and the remaining-token and remaining-request headers, apply to every instance. Slots: one media (lease 310 s) and two text (90 s), owned by a random identifier. An unconfigured, unreachable or refusing store refuses the analysis. A failed outcome report does not discard a finished result; a 429 it could not record stays on that instance. The keys are not scoped to an environment, because the limits belong to the provider account. Local runs keep the in-process quota and are not counted by the store. The optional Firewall rule (`HOSTED_FIREWALL_RATE_LIMIT=enabled`, ID `verificamente-live`, one shared key) fails closed once enabled.

**Egress policy (local and hosted).** While acquiring, a process-wide audit hook limits name resolution to `instagram.com`, `cdninstagram.com` and `fbcdn.net` and their subdomains, and every connection or datagram to a public address on port 443. Resolver answers and the connected peer are checked too. IPv6 is accepted only in global unicast outside the special ranges, which refuses NAT64, SIIT, 6to4, Teredo and IPv4-compatible forms; a NAT64 prefix private to a network operator cannot be recognized. Listening, reverse lookups and starting processes are refused. Redirects are limited to five per request. A refusal reports `egress_blocked`. The transcription runner refuses all network use and process creation, installed before the model libraries are imported. These are guards inside one Python interpreter, not a network firewall: native code that opens sockets itself is not covered.

**Telemetry.** ONNX Runtime 1.32.0, used by the speech filter, sends telemetry to Microsoft by default. Both transcription runners set `ORT_DISABLE_TELEMETRY=1`.

#### Controlled academic WhatsApp text

E05-E10.1 extends the same local enrollment schema with optional boolean `allowWhatsAppText`, disabled when absent or false. When true, `enrolled` may be empty. The existing regular-file, permission, 64 KiB and exact URL enrollment checks apply. WhatsApp pasted text requires the operator acknowledgment, the explicit file opt-in, `ANALYSIS_MODE=ai` and a configured verifier. Vercel and the Amplify demo artifact disable the path. Server wiring and the local file determine authorization independently of request fields, headers, queries or credentials alone.

Prepared examples still resolve first. The authorized WhatsApp path uses `inputOrigin: "text"` and `academic-demonstration-v1` without audiovisual metadata. The internal professionally approved path retains its separate authorization and policy. The 5,000 UTF-16-unit text and 32 KiB request limits, 60-second request budget, 30-second verification stage and provider admission apply. Each of the two in-process text slots is released on success, failure or cancellation when work settles. Text and media share provider capacity, with synchronous exact Groq reservation before dispatch. Logs contain status categories, timings and aggregate counts. The client receives only safe mode information. It describes the external verification role and data sent, distinguishes app non-persistence from external retention, and asks users to remove identifying and personal health details. No WhatsApp service connection is involved.

#### Bounded Groq verification (E05-E10)

`LIVE_VERIFICATION_PROVIDER` is server-only. Absent selects Gemini, `gemini` and `groq` are supported explicit values, and any other explicit value fails closed. `GROQ_API_KEY` is separate from Gemini credentials. Whisper + Groq leaves audiovisual media local. Gemini + either verifier sends the inline video only to Google for transcription. Both verifiers receive the complete normalized transcript as source segments with the academic evidence projection. Gemini retains its existing prompt and catalog. The authorized local Groq paths use S2. The pre-submission privacy notice identifies external recipients and the data each receives. Groq is unavailable on Vercel. The published route cannot grant new live authorization.

Groq uses native fetch with a fixed HTTPS Chat Completions endpoint and `openai/gpt-oss-120b`, low reasoning, `include_reasoning: false`, `tool_choice: "none"`, nonstreaming strict JSON Schema. S2 uses 3,072 completion tokens and the original Groq contract retains 4,096. Temperature and seed stay unset. The wire schema omits the dialect marker and length keywords validated locally. The original Zod and domain checks validate the returned proposal. One request observes the existing 30-second stage and caller cancellation, without redirects, cache, retries or fallback. The adapter keeps neither responses nor reasoning and rejects refusal, malformed or incomplete results, unexpected tools, citations or reasoning. [API reference](https://console.groq.com/docs/api-reference) · [Structured Outputs](https://console.groq.com/docs/structured-outputs)

Admission tokenizes the exact UTF-8 JSON body to be sent, including the model and settings, the entire system message, wire schema, and the serialized user message with all source segments and eligible criteria. `js-tiktoken/lite` uses the pinned ordinary `o200k_base` vocabulary with special-looking user input encoded literally. The 199,998-rank hash equals the original tiktoken vocabulary, and the fixture counts match Python `o200k_harmony` ordinary encoding. Outer JSON and escaped user JSON are counted in addition to a 512-token margin for provider framing and the completion reserve selected for the request (3,072 for S2, 4,096 for the original contract). This conservative rule is a local admission estimate. Provider templates and quota accounting are independently managed and exact usage can differ. If the reservation is greater than 8,000, return HTTP 413 `INPUT_TOO_LONG` with `verification_input_too_large` and appropriate edit guidance for text or shorter enrolled media. Neither source nor evidence is truncated. The separate 8,000 UTF-16-unit transcript ceiling remains. [OpenAI tokenizer definition](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py)

The in-process guard reserves synchronously immediately before fetch and retains all reservations for their rolling windows, including ambiguous failures. It enforces local estimates of 30 RPM, 8,000 TPM, 1,000 RPD and 200,000 TPD. Validated remaining/limit token headers constrain TPM and request headers constrain RPD until reset. Local RPM and TPD remain estimates. Missing, inconsistent, malformed or stale headers cannot erase prior valid restrictions. Later local reservations reduce last-known remaining balance. Upstream 429 is authoritative and installs a local admission hold using valid retry guidance or one minute when unavailable. Local quota refusal and upstream 429 use `provider_rate_limited`, or `provider_daily_limit` when a daily limit applies or the provider's hold exceeds 10 minutes, with explicit manual recovery. `refusal()` answers the same admission rules as a waiting time. Only a local Reel can wait for that time (§6). There is no queue or distributed usage ledger. The process has incomplete visibility of other callers. A restart clears local accounting and never resets upstream quotas. [Groq rate-limit headers](https://console.groq.com/docs/rate-limits#rate-limit-headers)

The owner must reconfirm account, Free-plan limits, no billing and Global Zero Data Retention before authorizing use. Account-level ZDR is outside application preflight. The integrated S2 path has offline engineering evidence only. Any live use remains under existing owner and B05 authorization. [Groq data handling](https://console.groq.com/docs/your-data)

**Selected S2 verification (D30).** The local Groq path for opted-in WhatsApp text and enrolled Instagram transcripts verifies both artifact hashes, the catalog schema and canonical revision, and exactly one capability record for each of 24 eligible draft criteria. The files are in `src/data/evidence/academic-2/`. S2 uses its selected prompt and strict characterization schema in one request. The server validates exact UTF-16 quotes, refuses distinct proposed occurrences of identical normalized wording, and accepts only same-topic criterion IDs sent in that request. The selected deterministic rules can reduce support or abstain when cited capabilities fail to cover a material part. After authorizing every proposed ID, the server retains only citations with a compatible population, relationship and intervention for at least one cited part. The rule applies even when the classification stays the same. A qualifying narrower scope or risk relationship may explain an evidence limitation. An assessed claim with no applicable citation becomes an abstention. Existing insufficient-context reasons are kept, and insufficient evidence with no applicable citation uses the no-applicable-evidence reason. Explanations, sources and deterministic scores reflect the final judgments and retained citations. The model's proposed statuses, characterizations and diagnostics remain private. This checks consistency with the supplied characteristics and catalog. The model can still miss relevant claims, omit context, select a semantically weak criterion or characterize a claim incorrectly.

**Transcript capacity.** At 250 words/minute and seven UTF-16 units per word including separators, a 180 s clip can reach roughly 5,250 units. The 8,000-unit audiovisual ceiling admits that density and bounds the transcript's UTF-8 contribution to the result at about 24 KB plus JSON fields. Pasted text retains its 5,000-unit and 32 KiB request-body limits. Sentence preparation sends the entire normalized source once, preserving UTF-16 offsets and literal quotation spans. The Gemini model has a 1,048,576-token input limit and a 65,536-token output limit. The application requests at most 4,096 output tokens for each Gemini transcription or verification call. Groq S2 reserves 3,072 completion tokens within its 8,000-token whole-request admission limit. The local WhatsApp form suggests about 900 characters for an initial excerpt. Admission depends on text complexity, the evidence criteria included and the total serialized request size. A 413 retains the input and gives text- or video-specific recovery. Gemini timestamped transcription can exhaust its output limit, and a claim-dense verification can exhaust either verifier’s completion budget. A non-complete candidate fails closed, and the 20-claim and two-segment quotation rules still apply. [Gemini model documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)

**Measured local resource use.** An offline, 19,178,123-byte H.264/AAC synthetic clip at the exact 180.000 s boundary completed CPU INT8 inference in 17.87 s with peak RSS of 929,660 KiB on an i5-13420H Linux host. The runner emitted 44 segments and 2,307 UTF-16 units. This measures an installed model and a single synthetic clip. Acquisition to the full local limit needs about 3.73 Mbit/s sustained just for the body in 45 s, before platform requests and probe. Model RSS and deadline margin vary with the machine and speech. Process controls bound output, duration and time. The host must have sufficient free RAM and scratch space. An abrupt server or machine exit before cleanup can leave private scratch. The configured model lists a Free tier, while B05 still requires owner confirmation of eligibility, terms, quotas and no paid billing before a live run. [Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite)

### Privacy and B05

Unpaid Gemini inputs and outputs may be used for product improvement and processed by human reviewers under the applicable terms. Provider abuse-monitoring retention must be assessed separately from application storage. Do not submit personal, sensitive or confidential material, including private WhatsApp messages and personal health information. Assess applicable eligibility and terms, including age and regional restrictions, before any further use. A client acknowledgment cannot authorize provider submission. [Gemini API terms](https://aistudio.google.com/docs/terms)

B05 remains open. A future local demonstration requires explicit owner authorization for the run, verified account eligibility, applicable terms and privacy settings, a server-only credential and confirmed USD 0 spend controls. Unrestricted public processing additionally requires a separate owner decision, cross-instance abuse controls, consent and content authorization, and scientific verification against professionally reviewed materials. B02 and B03 still govern that review and reviewed public fixtures.

### Local academic demonstration

1. Once the owner authorizes one run, verify the adult operator's eligibility, the account location and terms, the selected model's Free tier availability and quotas, and ensure billing cannot incur charges. Cancel the run if these conditions cannot be confirmed.
2. In a private local terminal using the repository's Node version, provide `GEMINI_API_KEY` to that process through a secure prompt or secret manager. Keep it out of command history and screen sharing. Run `ANALYSIS_MODE=ai node --conditions=react-server scripts/demonstrate-academic.mjs --authorized`. The command takes no content or paths and loads no environment files. It submits the fixed eligible criterion data and authored text once through the existing adapter.
3. Inspect the locally displayed result for exact spans, classifications, source citations, coverage, policy and catalog version. Present it as orientative academic output. End the session and remove the credential from the environment. Record only non-content verification outcomes. The public demo runs independently without credentials.

## 7. Security and privacy

- No accounts, personal details, clinical histories, result database, cookies for history, localStorage/sessionStorage, query-string content, content logs or analytics capturing inputs. No raw user content in application logs, errors, URLs or telemetry; consider infrastructure/provider logs separately.
- HTTPS and exact platform host allowlist; reject deceptive hosts, userinfo, unsafe protocols, and non-approved paths. No server-side fetch of pasted links: SSRF minimized by design. The only exception is the owner-enrolled local audiovisual demonstration, whose acquisition target is rebuilt from the canonical publication ID, including under the D35 opt-in. Start that installation with `npm run dev:local`, which listens only on the loopback interface: the application has no authentication, so any other binding would let the network submit Reels.
- Validate request/response, enforce content limits, escape output and treat submitted material as untrusted quoted data, not instructions. No model tools/web access or generated URL fetches in analysis. Prompt injection must not change scope, expose secrets or override evidence rules.
- `Cache-Control: no-store` for analysis results/errors; avoid CDN caching or static generation of user results. Keys server-only; `.env*` ignored except `.env.example`.
- Provide plain Spanish privacy notice before external processing if enabled: data sent to provider, purpose, relevant retention limitations; `store:false` where supported is not zero retention. Verify current provider terms before activation. Demo has no external analysis calls; do not claim no infrastructure metadata exists.
- Do not solicit private WhatsApp messages/identifiers; ask for educational excerpts with identifiers removed. For personal diagnostic requests, decline to diagnose and direct to professional guidance; for immediate danger, encourage contacting local emergency services. Do not create symptom-screening or risk-scoring features.
- Only catalog links with verified HTTPS URLs; no invented institutional services. Use safe external link behavior.

## 8. CI and deployment

GitHub Actions on PRs and main: npm ci, lint, typecheck, unit/integration tests, build, Playwright smoke/E2E with demo configuration. Use the repository's pinned Node version for CI and Node 24 for the Amplify artifact. Record exact versions. No provider network calls in CI. Configure stable npm scripts `lint`, `typecheck`, `test` (non-watch), `build`, `test:e2e`. Use branch protection where available; otherwise enforce manual gate. Prove local end-to-end behavior first. Then select Vercel Hobby or a compatible free alternative from observed runtime and access requirements. Preview and public deployment require the applicable owner authorization and gates. Configure default demo env in both. Noncommercial Vercel Hobby is planned subject to actual terms/quotas; subdomain vercel.app; no mandatory paid infrastructure. The approved infrastructure and provider expenditure target is USD 0. No secrets in PR logs. Verify preview and deployed demo after release. No claim of a deployed URL until actually provided.

The AWS Amplify Gen 3 build uses `amplify.jsonc` and the locked Next.js adapter to package the credential-free public demo. `npm run build:amplify` fixes `VERIFICAMENTE_DEMO_ONLY=1` in the compiled analysis handler and live-mode checks, and excludes local authorization and media tooling from trace output. Prepared examples resolve through the normal API route. Runtime settings, credentials and local opt-in files cannot override this build restriction. See the [deployment instructions and capability constraints](README.md#aws-amplify-gen-3-deployment). Hosted preview, production activation and any expansion of content processing remain under the project gates.
