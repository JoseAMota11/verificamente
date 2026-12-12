# VerificaMente E05 quality assurance

Historical E05-C checkpoint, 2026-12-09. Implementer verification of the uncommitted candidate on `feat/05-quality-assurance`, based on `d8ca9026e91f29a572590e642819180a089d601c`. Node 26.14.0, TypeScript 6.0.3, Next.js 16.5.1 and Playwright 1.65.2 (Chromium). The method combines consolidated regression, inspection of authorization and data flow, adversarial input and mocked provider cases, a static scenario review against the catalog and reuse of applicable E02–E04 audit evidence. Build and browser verification used a temporary project copy without credential files, with `ANALYSIS_MODE=demo`, an empty Gemini key and telemetry disabled.

**Independent scoped technical verdict PASS WITH OBSERVATIONS. Differential review PASS. Canonical G05 BLOCKED.** The owner accepted the E05-B functional checks. Real audiovisual link processing under D20, reviewed-fixture evidence and manual checks remain pending. D17 makes professional approval non-blocking for the academic demonstration, with separate evidence needed for clinical validation or broader deployment.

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
| T044 Defect correction and regression | PASS for the corrections below and the consolidated suite. The owner-supplied differential verdict is PASS. |
| T045 Root QA report | Complete. Independent verdict recorded below. |

## QA01–QA32 matrix

This matrix records the historical E05-C checkpoint. The focused stabilization re-review did not rerun this matrix.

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

B01 questionnaire findings, B02 professional validation, B03 authorized media and reviewed transcript/example evidence, B04 operational institutional confirmation and B05 broader provider approvals remain open. At this checkpoint, in-app automatic URL transcription was unavailable. The later local Instagram implementation and pending TikTok coverage are recorded below. E06 owns B07 Vercel setup and deployment smoke, delivery and release. AGY was unavailable for the stabilization follow-up. Claude Code performed a focused technical re-review of the stabilization findings. G05 remains open pending its outstanding requirements.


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

### Audited checkpoint and E05-E1 disposition

The owner supplied the independent differential **PASS** and closure of AUD-E05-01 and AUD-E05-02. Local commit `31eb55946db51f75e955ff0b1704a0b807c2b2e7` preserves the verified 153-file candidate and 23-file delta. D20 confirms that D19 is supplementary and B03/QA01–QA03 remain mandatory. See [E05-E1 findings and proposed experiment](E05_E1_FEASIBILITY_REPORT.md) for the outstanding real-link requirement. Owner manual acceptance and canonical G05 remain open.

### D22 acceptance clarification

The owner now accepts reliable local end-to-end verification for selected authorized original TikTok and Instagram Reels videos. The tooling policy permits bounded evaluation of official APIs and unofficial acquisition tools under applicable access and content permissions. This clarification changes the eligible methods and coverage, while historical verdicts and recorded test outcomes retain their original scope. Live acquisition remains unverified and B03/QA01–QA03 remain outstanding.

### Consolidated owner acceptance checkpoint — 2026-12-11

The owner reported integrated acceptance on the unchanged candidate `31eb559` plus the uncommitted working tree. Results are owner-reported and were not re-executed here. WhatsApp text through Groq: W1 PASS (2 claims, 0% unsupported, 100% coverage), W2 PASS (2 claims, 100% unsupported, 100% coverage), W3 PASS WITH OBSERVATIONS (2 claims, N/A, 0% coverage; the second claim showed the no-applicable-evidence explanation instead of the expected `insufficient_context`). Instagram: R1 (3 claims), R2 (0 claims) and R3 (5 claims) reached the result interface. Eight claims were extracted and none received an assessed classification, which is a limitation of this sample and not an accuracy estimate. An oversized Reel was rejected with edit recovery and a temporary quota rejection returned 503 `provider_rate_limited`. The privacy-notice inconsistency is recorded as an unresolved observation. Details, observations OBS-E05-01 to OBS-E05-03, remaining blockers and unauthorized proposed work are in [PROJECT_STATUS.md](PROJECT_STATUS.md#e05-consolidated-owner-acceptance-checkpoint--2026-12-11). No clinical validation is claimed. B02, B03, QA01–QA03, TikTok and canonical G05 remain open.

### Final S2 product integration — 2026-12-12

E05 implementer verification on `feat/05-quality-assurance` at `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, approved main `d8ca9026e91f29a572590e642819180a089d601c`, with the integrated working tree uncommitted. Node 26.13.0 and npm 11.20.0. The selected S2 candidate was tested through mocked WhatsApp and Instagram routes. Owner-reported historical outcomes retain their original scope. No integrated live provider or platform request, media acquisition, dependency installation or deployment occurred.

| Check | Command and actual result |
|---|---|
| Lint | `npm run lint` passed, exit 0. |
| Typecheck | `npm run typecheck` passed, exit 0. |
| Targeted tests | `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER unshare -Urn npm test -- tests/integration/live-media.test.ts tests/unit/academic-safeguards.test.ts tests/unit/evidence.test.ts tests/unit/verification-view.test.tsx tests/unit/ux-refinement.test.tsx --reporter=dot` passed, exit 0, 205/205 across five files. One first-pass test expected older disclosure wording. Its assertion was updated to the current professional-review disclosure. |
| Full offline suite | `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER unshare -Urn npm test -- --reporter=dot` passed with subprocess permission, exit 0, 704/704 across 33 files. The initial restricted attempt had 32 failures in two pre-existing synthetic acquisition and transcription subprocess suites, with empty reports, timeouts and an FFmpeg permission error. |
| Default production build | `npm run build` with demo mode, disabled telemetry and cached-font mock resources failed, exit 1, due to Turbopack worker socket binding. The isolated retry with loopback reproduced the binding restriction. |
| Production build and Chromium | `unshare -Urn bash -c 'ip link set lo up && export ANALYSIS_MODE=demo GROQ_API_KEY= GEMINI_API_KEY= NEXT_TELEMETRY_DISABLED=1 NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/verificamente-final-s2-fonts/responses.cjs && npm run build -- --webpack && env -u NO_COLOR CI=1 npm run test:e2e -- --workers=2'` passed, exit 0. Evidence prebuild passed 40/40 and Chromium passed 31/31. The temporary font responses reused the previously downloaded Fraunces and Geist assets. No checked-in build settings changed. |
| Integrity and privacy | `git diff --check`, `git diff --cached --quiet` and byte comparisons of the S2 catalog and capability JSON against the handoff passed, exit 0. Historical catalog and fixtures match HEAD. The production route trace includes both S2 artifacts. Chromium scanned delivered assets and rendered demo markup for private provider, catalog, prompt and capability markers. |

Targeted evidence covers the selected wire prompt and schema, 24 draft criteria, tamper refusal before verification dispatch, UTF-16 quotation validation, repeat rejection, final safeguards and scoring, and the exact 7,999, 8,000 and 8,001 serialized request budget boundary. The existing provider privacy copy, transcript disclosure and single-attempt protections remain in effect. Browser coverage includes demo isolation, result and error states, mobile reflow and automated accessibility probes.

**Canonical G05 remains BLOCKED.** Focused independent review is requested through the owner under the Audit Standard. No new independent verdict is recorded. Pending owner evidence includes Firefox and Edge, 200% zoom, keyboard, screen reader and visual comparison for the changed states. B03/QA01–QA03 reviewed fixtures, D20/D22 TikTok original-link capability and missing integrated S2 live evidence require resolution or explicit disposition. B02 remains pending for clinical validation or broader deployment under D17. No experimental comparisons were reopened.

### E05 final stabilization — 2026-12-12

Implementer verification of H-01 and M-01–M-03 on `feat/05-quality-assurance` at `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, approved main `d8ca9026e91f29a572590e642819180a089d601c`. Initial and final Git status: 44 modified tracked files, 69 untracked files, no staged changes. No live verification, acquisition, deployment or new research occurred.

| Check | Actual result |
|---|---|
| Lint and strict typecheck | `npm run lint && npm run typecheck` passed, exit 0. The initial typecheck and build found a widened string literal in a new test. Its type was corrected before the passing reruns. |
| Targeted offline unit and integration | `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER unshare -Urn npm test -- tests/unit/academic-safeguards.test.ts tests/unit/groq-quota.test.ts tests/unit/groq-analysis.test.ts tests/unit/gemini-analysis.test.ts tests/unit/ux-refinement.test.tsx tests/integration/live-media.test.ts tests/unit/privacy-notice.test.tsx tests/unit/public-result.test.ts tests/integration/academic-web.test.ts tests/integration/analyze-api.test.ts --reporter=dot` passed, exit 0, 308/308 across ten files. |
| Offline production build and focused Chromium | `unshare -Urn bash -c 'ip link set lo up && export ANALYSIS_MODE=demo GROQ_API_KEY= GEMINI_API_KEY= NEXT_TELEMETRY_DISABLED=1 NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/verificamente-final-s2-fonts/responses.cjs && npm run build -- --webpack && env -u NO_COLOR CI=1 npm run test:e2e -- --workers=2 --grep "production verification assets\|explains typed failures\|academic scenario previews"'` passed, exit 0. Evidence prebuild passed 40/40, and the asset isolation, error recovery and academic demo tests passed 3/3. The established cached-font Webpack procedure was used due to the previously reproduced Turbopack socket restriction. |
| Integrity | `git diff --check` and `git diff --cached --quiet` passed, exit 0. Historical catalog and fixtures verified against HEAD. The S2 catalog and capabilities verified byte-for-byte against the selected handoff, and the existing exact wire prompt and schema hash checks passed. |

H-01 coverage includes local-mode hints, provider-neutral recovery and the exact 7,999/8,000/8,001 boundary. M-01 cases verify filtering for unchanged statuses, abstention after the last applicable citation is removed, and the effect on public explanations, sources and scoring. M-02 cases include a prior text reservation, an upstream 429 hold, window recovery, and a preliminary pass followed by exact refusal after scratch cleanup. Mocked Gemini, opt-in text, enrolled Reels and hosted demo isolation remain covered. M-03 was checked against the implemented runtime and tests.

The full unrelated regression suite and owner manual checks were not rerun in this stabilization pass. Claude Code completed the focused technical re-review, and the owner accepted the stabilization findings with the final copy and documentation corrections. G05 remains BLOCKED pending affected browser and assistive-technology checks and owner disposition of reviewed fixtures, TikTok original-link coverage and integrated live evidence. B02 professional review and the existing B05 constraints retain their recorded scope.

## E05 V1 scheduling and Amplify readiness — 2026-12-12

Branch `feat/05-quality-assurance`, tested working-tree changes above baseline `e9dcfd891e10f8daba2d2a1e91d890f70835e256`. The expected untracked capability audit was preserved. Local development checks used Node 26.14.0 and Amplify packaging and artifact execution used Node 24.24.0, both with npm 11.21.3 on Linux.

| Criterion | Result | Evidence |
|---|---|---|
| Consecutive and overlapping requests | PASS | Mocked HTTP tests exercise immediate reuse, separate media and text capacity, contention, cancellation, shared quota and recovery on a simulated clock. |
| Canonical inputs and controlled denial | PASS for existing scope | Route tests validate canonical input syntax independently of acquisition, reject unsafe inputs and keep prepared scenarios isolated. The existing Python suite replays redirects, access denial and media boundaries offline. |
| General acquisition without per-video enrollment | BLOCKED | A permitted access method, authorized asset scope and enforced redirect, DNS and connected-peer validation across the extractor are required. TikTok original-link integration and YouTube coverage remain unavailable. |
| S2 and public result contracts | PASS offline | Runtime prompt/schema fingerprint, catalog revision bindings, exact content, citation filtering, class and score regressions, and allowlist checks passed. Protected source and data match HEAD. |
| Amplify Gen 3 demo | PASS for local artifact | Packaged Next.js SSR/API and 59,702,907 compute bytes. A local Node 24 launch served four pages, packaged CSS and three catalog revision 1 scenarios. Scenario JSON sizes were 1,223, 1,140 and 1,509 bytes. An enrolled synthetic link and unknown text returned unavailable despite conflicting runtime configuration. All tested API responses contained `Cache-Control: no-store`. |
| Hosted QA32 and live processing | NOT RUN for AWS preview; BLOCKED for live operation | The 130-second media budget exceeds the documented 60-second invocation cap. Native toolchain, egress containment, platform rights, live provider reachability and cross-instance quota enforcement are unqualified. |
| G05 | BLOCKED | Independent review passed the implemented subset with observations. QA01–QA03, integrated authorized live S2 and owner manual evidence remain open. |

All final commands below exited 0. The first isolated standard build exited 1 because the temporary workspace linked `node_modules` outside Turbopack's workspace root. Copying the installed dependencies into that workspace resolved the fixture setup problem. The final standard build used the default Turbopack configuration.

```bash
fnm exec --using 26.14.0 npm run lint
fnm exec --using 26.14.0 npm run typecheck
fnm exec --using 26.14.0 npm test -- tests/integration/live-media.test.ts tests/integration/academic-web.test.ts tests/integration/analyze-api.test.ts tests/unit/groq-quota.test.ts tests/unit/groq-analysis.test.ts tests/unit/evidence.test.ts tests/unit/academic-safeguards.test.ts tests/unit/public-result.test.ts tests/unit/validate.test.ts tests/unit/instagram-url.test.ts tests/unit/local-authorization.test.ts tests/unit/privacy-notice.test.tsx tests/unit/ux-refinement.test.tsx
fnm exec --using 26.14.0 npm run test:acquisition
fnm exec --using 26.14.0 npm audit --json
fnm exec --using 26.14.0 npm run build
fnm exec --using 26.14.0 npm run test:e2e -- --workers=2 -g 'production verification assets|valid but unknown link|production demo sends content|academic scenario previews|cancels one active request|recoverable server failure'
fnm exec --using 24.24.0 npm ci --no-audit --no-fund
fnm exec --using 24.24.0 npm run build:amplify
fnm exec --using 24.24.0 node preview-smoke.mjs
git diff --check
git diff --cached --exit-code
```

Focused Vitest passed 392/392 in 13 files. The Python acquisition command passed both offline suites. The registry audit reported zero advisories. Each production build passed 40/40 prebuild evidence tests. The targeted Chromium run passed 6/6 against the standard production build. The adapter validated its manifest and bundle. A temporary local harness launched the packaged server on loopback with conflicting synthetic live settings and blocked outbound fetches. The artifact's static files contained no configured provider endpoints or key markers. No live provider requests or real platform acquisition were made.

The independent reviewer reran 168/168 tests across four files and separately ran the packaged server with conflicting runtime settings. Six overlapping historical responses matched independent score and coverage calculations. The reviewer reported a test-strength observation about proving cancelled-slot reclamation with another slot occupied. The final focused run covers that regression and adds quota contention when a second text slot is available. Firefox, Edge, 200% zoom, manual visual comparison, keyboard and assistive-technology acceptance, AWS preview and real-link acceptance await the owner or the applicable gate.

## Vercel Preview pre-deployment review — 2026-12-12

The owner reported AGY's independent verdict of **APPROVED WITH CONDITIONS** for a credential-free Vercel Preview. The [Preview instructions](README.md#vercel-preview) describe demo-only setup and the hosted smoke checks. The preparation uses the existing E05 QA evidence above. The Vercel deployment URL and hosted QA32 results are pending verification. G05 remains **BLOCKED**.

## Vercel Services targeted remediation re-review — 2026-12-12

The owner reported AGY's final targeted remediation verdict of **PASS WITH CONDITIONS**: the offline implementation defects F-01 to F-06 are resolved. The verdict is recorded as reported. G05 remains **BLOCKED** pending actual hosted validation.

Approved offline evidence, run by the implementer on the working tree based on `51aa19e` and reused without repetition for this commit:

| Check | Result |
|---|---|
| `TEST_REDIS_PORT=<local> npx vitest run` | 783/783, including the Lua scripts on a disposable local Redis |
| `npm test` without Redis | 772 passed, 11 Redis tests skipped |
| `npm run test:e2e` | 31/31 |
| `npm run lint`, `npm run typecheck`, `npm run build`, `VERCEL=1 npm run build` | Passed |
| `npm run test:acquisition`, `npm run test:transcription` | Passed |
| Rebuilt container, offline | Egress, acquisition and service suites passed; refusal without a secret or as a non-root server; SIGTERM stopped an active job in under 1 s; transcription runner completed on a synthetic tone with its network block |

Not run: Vercel build or deployment, Upstash, Vercel Firewall, platform acquisition, provider inference, and the owner's manual checks of the privacy notice.

Hosted conditions still to verify: the container starts as root; both services receive the service secret and the binding forwards its header; the Lua scripts behave the same on Upstash; a client disconnect cancels the function; transcription fits the time limit on Hobby CPU; platform access from Vercel and a real download pass the egress guard.
