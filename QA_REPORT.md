# VerificaMente E05 quality assurance

Date 2026-12-09. Implementer verification of the uncommitted candidate on `feat/05-quality-assurance`, based on `d8ca9026e91f29a572590e642819180a089d601c`. Node 26.14.0, TypeScript 6.0.3, Next.js 16.5.1 and Playwright 1.65.2 (Chromium). The method combines consolidated regression, inspection of authorization and data flow, adversarial input and mocked provider cases, a static scenario review against the catalog and reuse of applicable E02–E04 audit evidence. Build and browser verification used a temporary project copy without credential files, with `ANALYSIS_MODE=demo`, an empty Gemini key and telemetry disabled.

**Independent scoped technical verdict PASS WITH OBSERVATIONS. Canonical G05 BLOCKED.** The owner accepted the E05-B functional checks. Remaining manual and gate decisions are pending. Missing canonical reviewed-fixture and manual evidence would block a full G05 pass. D17 makes professional approval non-blocking for the academic demonstration, with separate evidence needed for clinical validation or broader deployment.

## Build discrepancy

E05-B used `experimental.useTypeScriptCli: false` only in its temporary Webpack copy. The repository leaves this unset, resolving to Next.js's default `true`. Webpack had failed with “Could not parse output from TypeScript's --showConfig.” A probe called Next's `runTypeScriptCli` with `--showConfig --project tsconfig.json --pretty false`. On the E05 candidate the subprocess returned exit 0 with zero stdout and stderr bytes in the restricted environment. The same happened on a separate checkout of `d8ca902`. Direct tests with Node 22.23.4, 26.13.0 and 26.14.0 reproduced empty captured stdout with a pipe and valid JSON when redirected to a file. Under the permission used for the production build, the same Next CLI probe returned valid JSON with 4,108 bytes on Node 26.14.0. This supports a local process-output restriction rather than a defect in E05 or the TypeScript configuration. The exact mechanism that discards the piped output was not isolated.

The E05-B adaptation switched Next from its CLI path to the TypeScript compiler API for configuration parsing and type diagnostics. It did not enable `ignoreBuildErrors`. The API type-check entry point rejected an intentionally mistyped assignment in the temporary copy. The first probe needed SWC binding initialization to print its diagnostic. E05-C's **default Turbopack production build passed with the canonical configuration**. There is no evidence of the discrepancy in hosted CI, where the owner confirmed the E04 main build passed. The E05 candidate has no hosted CI result, and the actual Vercel project remains unverified until E06. This checkpoint did not need to reuse the Webpack fallback.

## Verification ledger

| Command or check | Actual result |
|---|---|
| `npm run lint` | PASS, exit 0. |
| `npm run typecheck` | PASS, exit 0. Generated route types and checked the strict project. |
| `npm run test` | PASS, exit 0. 312 tests in 17 files. |
| `npm run build` | PASS, exit 0. Default Turbopack, including 37/37 evidence prebuild tests, TypeScript and prerendering. |
| `env -u NO_COLOR CI=1 npm run test:e2e` | PASS, exit 0. 24/24 Chromium tests in 13.1 s against that production build. |
| `npm audit --json --registry=https://registry.npmjs.org` | PASS, exit 0. Registry returned zero advisories across all severities for the locked tree, including development tools. |
| `npm audit --omit=dev --json --registry=https://registry.npmjs.org` | PASS, exit 0. Zero reported runtime advisories. This is advisory coverage at the time of the query. |
| `npm view eslint-plugin-jsx-a11y peerDependencies --json --registry=https://registry.npmjs.org` and the same for `eslint-plugin-react` | PASS, exit 0. Returned ESLint ranges through 9, excluding installed ESLint 10. |
| Credential-free production artifact marker scan | PASS. 13 static assets and the `/verificar` prerender, 23 server-only catalog, projection, credential-name and provider markers, zero matches. The browser intentionally receives the public policy label and authored previews. |
| `git diff --exit-code d8ca902 -- src/app/api/analyze/route.ts src/lib/providers scripts/demonstrate-academic.mjs src/lib/analysis/scoring.ts package.json package-lock.json .github/workflows/ci.yml next.config.ts tsconfig.json` | PASS, exit 0. |
| `git diff --check` | PASS, exit 0. |

Consolidated tests ran against installed locked dependencies. No fresh installation, live Gemini call, earlier full audit campaign, browser-tool crash reproduction, manual owner acceptance or E06 deployment smoke was run.

## T038–T045 disposition

| Task | Status |
|---|---|
| T038 Score and schema unit tests | PASS with full unit suite and evidence prebuild. |
| T039 Integration, provider failures and privacy | Technical PASS with mocks and browser evidence. QA19 human judgment and broader semantic validation remain pending. |
| T040 Demo flow and routes | PASS for the academic web flow and all routes. Canonical QA01–QA03 remain BLOCKED for reviewed fixtures. |
| T041 Responsiveness and accessibility | Automated PASS. Owner Firefox, Edge, zoom, visual and assistive-technology checks remain NOT RUN. |
| T042 Security, privacy and dependency review | PASS for this technical scope, including separate registry audits and authorization, network, persistence and asset checks. |
| T043 Scientific traceability and reviewed examples | Authored traceability PASS. Reviewed examples and original audiovisual evidence BLOCKED. |
| T044 Defect correction and regression | PASS for the corrections below and the consolidated suite. Differential review remains pending. |
| T045 Root QA report | Complete. Independent verdict recorded below. |

## QA01–QA32 matrix

PASS applies to the verified requirement and scope stated here. Partial coverage remains explicit where human or external evidence is missing.

| ID | Disposition | Evidence |
|---|---|---|
| QA01 | BLOCKED | D19 TikTok script works via actual endpoint. Authorized recording, reviewed transcript and reviewed fixture unavailable (B03). |
| QA02 | BLOCKED | D19 Instagram script works via actual endpoint. Same missing audiovisual evidence and approval (B03). |
| QA03 | BLOCKED | Authored WhatsApp selection works with no provider call. Canonical reviewed text and fixture unavailable (B03). |
| QA04 | PASS | `validate.test.ts`, `analyze-api.test.ts` and Chromium reject unsupported or deceptive inputs. |
| QA05 | PASS | Chromium unknown link and arbitrary text remain unavailable with no fabricated result. |
| QA06 | PASS | Request validation and browser invalid-state focus evidence. |
| QA07 | PASS | Shared URL/text length checks, body stream limit and claim maximum. |
| QA08 | PASS for mocked integration | Non-claim mock yields no claims and N/D for score and coverage. Browser empty state explains the scope; general live extraction remains unverified. |
| QA09 | PASS | `scoring.test.ts` and supported TikTok case. |
| QA10 | PASS | `scoring.test.ts` and contradicted Instagram case. |
| QA11 | PASS | Scoring and Chromium distinguish no claims, abstentions and evaluated 0%. |
| QA12 | PASS | Mixed/partial scoring assertions and WhatsApp low coverage. |
| QA13 | PASS deterministic, broader semantics NOT RUN | `source-segments.test.ts`, verification and segmented-evaluation tests cover exact UTF-16 reconstruction and overlap/repeat guards. G03 and E05-A evidence has bounded scope. |
| QA14 | PASS deterministic, broader semantics NOT RUN | Strict approved projection and version-bound academic cases, topic/ID and status checks in unit and integration tests. The three authored judgments were reviewed against the actual draft catalog. |
| QA15 | PASS | Actual public route, credential-free static fixtures, override tests and mocked terminal demonstration. Empty mode fails closed. |
| QA16 | PASS | Adapter and integration mocks cover timeout, refusal, invalid or incomplete content and single-attempt behavior. |
| QA17 | PASS for tested cases | Mocked separation of untrusted data, strict proposal fields, escaped JSX, and no ability to override provenance. |
| QA18 | PASS | Chromium verifies one active request, cancellation, stale-response rejection, change/reset and error recovery. |
| QA19 | Partial, human semantic acceptance NOT RUN | Synthetic diagnosis, treatment and urgent questions with a mocked empty extraction returned no advice or scoring. Verification links to orientation, which renders general immediate-danger guidance. No public triage or situation detection. |
| QA20 | PASS automated, owner spot check pending | Browser keyboard activation, focus outline, result/error focus and claim anchor. |
| QA21 | Partial, 200% zoom NOT RUN | Chromium emulated reduced motion and verified the processing illustration animation is disabled. |
| QA22 | PASS automated, owner spot check pending | Chromium 320 px reflow on all routes and result, desktop navigation. |
| QA23 | PASS | No external browser request in tested flows, no outbound Gemini in demo API tests, `no-store`, no storage/cookie traces of submitted text and production scan. Provider-side data handling remains separate from application storage. |
| QA24 | PASS for published fallback | Prior E04 source verification and current page test. Safe official references and clear disclosure of unconfirmed operations. B04 remains open. |
| QA25 | PASS | E04 source evidence and current static page tests verify exactly three pieces, one guide, catalog citations and the shared disclaimer. |
| QA26 | PASS | Reviewed and academic fixtures remain distinct; precomputed result and loading status tested, public live authorization false. |
| QA27 | PASS | Production API rejects mismatched platform/ID, unknown ID, raw text policy selection and forged result/provenance fields via strict schemas. |
| QA28 | PASS technical | Result sources tests and actual academic endpoint assert policy, version, criterion, section, source metadata and derivation of scores. Renderer deduplicates sources while preserving distinct sections. |
| QA29 | NOT RUN on the E05 candidate | Owner/reviewer comparison against approved E01 compositions pending. |
| QA30 | Partial, screen reader NOT RUN | Axe/Chromium and semantic markup cover landmarks, labels, live status, accessible table, contrast rules and descriptive links. Manual speech and focus sequence remain pending. |
| QA31 | PASS for E05-A only | Owner confirmed eligible Free tier/no billing and one completed authorized invocation under the USD 0 cap. Broader activation remains unauthorised under B05. |
| QA32 | NOT RUN, E06 | Requires actual preview and authorized production URLs. |

## Academic scenario and safety review

All three fixtures contain original general claims with no personal data, real account handles, external media references or claims of transcription. The app shows the authored text before requesting a result. `academic-static-v1` matches a reserved ID plus its platform and validates the version, spans and eligible criterion IDs before assembling the result. Invalid inventory or stale hash disables static availability. Each valid result derives its score, explanation and citations from shared server logic rather than stored score or provider output.

| Scenario | Review of evidence | Unsupported / coverage |
|---|---|---|
| TikTok | “Pueden incluir palpitaciones” retains modality. `anxiety-physical` supports the general possibility and retains the qualification that palpitations alone do not identify their cause. Cite WHO anxiety, “Síntomas y características.” | 0% / 100% |
| Instagram | Occasional anxiety alone “basta para confirmar” is directly contradicted by `anxiety-occasional`, which distinguishes occasional anxiety from the broader clinical pattern. Cite WHO anxiety, “Panorama general.” | 100% / 100% |
| WhatsApp | `depression-interest` supports the qualified claim about loss of interest and does not diagnose an individual. Cite WHO depression, “Síntomas y tipologías.” The catalog gives no applicable criterion for the claim about recalling newly learned lyrics, so the app abstains with no source for that claim. One of two claims is evaluated. | 0% / 50% |

E05-A reused owner-supplied evidence. The completed local `academic-demonstration-v1` result had two supported claims, 0% unsupported and 100% coverage, one WHO source and both relevant sections. Spans were `[0,85)` (including a trailing separator) and `[85,141)`, exact and non-overlapping. The evidence hash matched the frozen oracle. One request is attributed to the owner-reported invocation, with zero retries reported. Latency, token usage and independent transport observations are unavailable. Estimated USD 0 follows the owner-confirmed Free tier and no-billing configuration. No invoice was inspected. This result supports the fixed example only.

The public route keeps `controlledAnalysisAuthorized: false`. Request fields, credentials and mode cannot grant it. SDK transport tests use mocks. Browser tests verify network isolation, non-persistence of submitted content and `no-store`. Catalog criteria, provider config and credential markers are absent from scanned browser assets and prerender. No dependencies or lockfile entries changed. Registry audit results identify no known advisory requiring action at this checkpoint. No credential file was accessed.

## Corrections and deferred observations

- **OBS-E03-02 corrected, independent closure pending.** Insufficient context and absence of catalog citations are now described directly. Coverage still excludes abstentions from the unsupported percentage. Catalog eligibility and score formulas are unchanged.
- **Academic loading copy corrected.** A static selection previously announced analysis. It now says “Abriendo el ejemplo…” in the visible and live status. The Chromium test delays a real endpoint result, checks the status and reduced motion, then checks focus, navigation and sources.
- **QA19 guidance improved.** Verification explicitly excludes diagnosis and treatment instructions and links to orientation. The no-claim result also links there. The orientation retains immediate-danger guidance without an unverified contact number.
- **OBS-E01-01 remains open.** Peer ranges exclude ESLint 10. Keep the current Next and React Hooks lint rules and Chromium axe as partial coverage. No lint dependencies were added.
- **OBS-E01-02 remains a tooling limitation.** The prior Firefox/axe content-process failure was not repeated. Chromium completed the automated regression. Owner Firefox functional checks are separate.
- **OBS-E01-03 remains open.** Screen-reader verification is owner-led.
- **OBS-E03-03 remains conditional.** The three academic platform names and result controls are distinct and meaningful. The duplicate-platform academic selector case is absent from the current inventory.
- **OBS-E03-04 remains informational.** New regression confirms an explicitly empty `ANALYSIS_MODE` fails closed, with no provider request.
- **OBS-E03-01 and OBS-SPAN-01 remain open.** Deterministic checks do not resolve general scientific relevance, compound claim boundaries, contextual interpretation or semantic paraphrase duplication.

## Owner manual acceptance and independent audit

1. In Firefox and Edge, open `/verificar` at normal size and 200% browser zoom. Tab through platform controls, example disclosures and result buttons. Enter should open each script; the next Tab should reach its result button. Check visible focus, legibility, wrapping and no horizontal scrolling.
2. With a screen reader, repeat the academic flow. Confirm the script name/platform and expanded state, a loading announcement if processing lasts long enough, and focus on the result heading. Follow a claim map link, open the map's table alternative and read the percentage, denominator and coverage aloud. On WhatsApp, expect one assessed claim, 50% coverage and an abstention without a catalog source. For source links, expect a descriptive title and a new-tab indication.
3. Compare the three result states, the unavailable/error recovery and the mobile layout with the approved compositions. Verify in both browsers that reset returns to the verification heading and that arbitrary text and unknown URLs remain unavailable. On `/orientacion`, confirm the published fallback and the general emergency guidance are easy to locate.

B01 questionnaire findings, B02 professional validation, B03 authorized media and reviewed transcript/example evidence, B04 operational institutional confirmation and B05 broader provider approvals remain open. In-app automatic URL transcription remains unimplemented. E06 owns B07 Vercel setup and deployment smoke, delivery and release. Request AGY's independent G05 audit through the owner against [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [T038–T045](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening), using this candidate and the evidence ledger. Leave G05 open until its mandatory evidence and owner decision are recorded.


## Independent audit and owner functional acceptance

AGY audited the 153-file E05-C candidate and 23-file delta. Lint and strict typecheck passed. Evidence prebuild was 37/37, unit and integration 312/312, Chromium E2E 24/24, adversarial probes 20/20, independent Chromium probes 2/2, candidate integrity 153/153, delta integrity 23/23 and Markdown links 100/100. Bundle isolation found zero leaks across 38 markers and 44 artifacts. There were zero Critical, High and Medium defects, and two Low documentation observations. The independent default Turbopack build passed with cached Google Fonts and unchanged source and configuration. An intentional TypeScript type mismatch caused the build to fail. The implementer's npm audit reported zero advisories. The independent registry check was blocked by sandbox DNS restrictions.

The owner reported seven E05-B functional checks passed before the quotation styling refinement:

1. All three scenarios were visible and selectable.
2. Original source-text previews were readable.
3. Classifications matched the expected results.
4. Scientific references displayed correctly and links worked.
5. WhatsApp distinguished coverage from unsupported percentage.
6. Precomputed results were properly identified.
7. The approved visual identity was preserved.

AUD-E05-01 is addressed by this record. AUD-E05-02 is addressed by synchronizing the top-level observation summary with the detailed dispositions in PROJECT_STATUS.md. Both corrections await differential verification. The pre-refinement owner results do not close Firefox, Edge, zoom or screen-reader acceptance. The proposed D19 academic gate disposition requires an explicit owner decision. Reviewed B03 and QA01–QA03 remain open.

### Differential verification of quotation previews

`npm run lint`, `npm run typecheck` and `git diff --check` passed. `npm run test -- tests/unit/verification-view.test.tsx tests/integration/academic-web.test.ts` passed 18/18. The credential-free default `npm run build` passed with 37/37 evidence prebuild tests. `env -u NO_COLOR CI=1 npm run test:e2e -- --grep 'academic scenario'` passed 1/1 in Chromium after replacing a JSON module import that prevented test discovery with a file read. The test checks all three exact quote strings, attribution, the hidden decoration, the border and 320 px reflow, plus axe, keyboard operation, and the unchanged platform and example ID sent to the real endpoint. Manifest comparison confirmed five changed files only and no fixture changes.
