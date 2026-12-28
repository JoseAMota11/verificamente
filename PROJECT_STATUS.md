# Project status — VerificaMente

Planning baseline: 2026-12-08.

## Current state

- **`main` at `80a0a21` is the single consolidated line.** Pull request #10 merged `integration/amplify`, which had joined `feat/academic-presentation` (the academic release) and `fix/hosted-verification-reliability`. The earlier separation of the academic release from `main` no longer applies.
- Configuration: Next.js only, demo-only lock on, automatic Vercel Git deployments disabled (`git.deploymentEnabled: false`, which applies to any branch containing this configuration and not retroactively to `main`), analysis route limited to 10 s. The live implementation is preserved and dormant.
- Content: six prepared synthetic cases and the bibliography. No criterion or case has professional review.
- Audit: AGY's academic release audit returned PASS WITH CONDITIONS (equivalent to PASS WITH OBSERVATIONS), no Critical or High defects, as reported by the owner. Remediation AUD-AP-01 to 06 is implemented and awaits focused independent review.
- D35 local usability changes were accepted by the owner on 2026-12-28 within their approved local scope. Independent review verdict: PASS, with AUD-D35-01 to 04 closed. They are proposed for `main` from `feat/d35-local-usability`; the merge needs separate owner approval. [Record](#local-usability-improvements-d35--2026-12-28) · [Remediation](#d35-audit-remediation-aud-d35-01-to-04--2026-12-28) · [Acceptance](#d35-owner-acceptance--2026-12-28)
- Deployment: the owner reports that AWS Amplify already deploys `main` and must stay a locked academic demonstration. The hosted site itself was not inspected during D35 or its remediation. G05 remains **BLOCKED**.

The entries below record the history that led to the consolidated `main`.

- Product planning direction: owner agreed to the technical proposal and emphasized original art direction.
- Repository: public `JoseAMota11/verificamente`, verified against GitHub's repository API. The local fetch and push remote is `https://github.com/JoseAMota11/verificamente.git`.
- E00 merged to `main` through pull request #1 as merge commit `304b57d344634ec5436c74034fe85013aa695bd5`. The tip of the merged branch was `9364e0d`.
- E01 baseline: `main` and `origin/main` at `304b57d`, verified with a clean working tree before branching.
- E03-A baseline: clean `main`, `HEAD`, local `origin/main` and GitHub `refs/heads/main` at `f5b17e3c1d4e3e5c568cfb672d7a2a6580c06aa9` before branching to `feat/03-verification`.
- E02 baseline: clean `main`, local `origin/main` and GitHub `refs/heads/main` at `a5af39bfe1f20f517ed2e1c1a8d6365b2ca54297` before branching to `feat/02-evidence`.

| Stage | Status | Gate |
|---|---|---|
| E00 Foundation | Merged to `main` (`304b57d`). Hosted CI passed on the PR and after the merge. | G00 closed per owner-supplied AGY closure verdict PASS WITH OBSERVATIONS and owner merge |
| E01 Design | Merged to `main` through PR #2 (`a5af39b`). Hosted CI passed on the PR and merge commit. | G01 closed following AGY PASS WITH OBSERVATIONS and owner approval |
| E02 Evidence | Merged through PR #3 (`f5b17e3`) after technical approval and successful hosted CI. | G02 technical approved. Full G02 clinical and fixture approval BLOCKED (B02/B03). |
| E03 Verification | Merged through PR #4 (`59ed8b7`). Hosted CI passed on the PR and merge commit. | G03 technical PASS WITH OBSERVATIONS. Full acceptance BLOCKED on B02/B03. Live verification BLOCKED on B05. |
| E04 Education | Independently audited, owner-accepted and merged through PR #6 (`d8ca902`). The owner confirmed post-merge hosted CI passed, including the default production build. | G04 PASS WITH OBSERVATIONS. B02 remains open for clinical validation, B04 for operational confirmation, and B05 for live use. |
| E05 QA | E05-C audited candidate preserved. Controlled local Instagram transcription and WhatsApp text use S2 when Groq is selected. The credential-free demo remains on historical fixtures. | Previous verdicts apply to their checkpoints. Focused review and owner disposition of remaining requirements are pending. Canonical G05 remains BLOCKED. |
| E06 Delivery | Not started | G06 pending |

## Decision register

| ID | Decision | Status |
|---|---|---|
| D01 | Next.js single app on Vercel; no DB/auth/history | Historical planning baseline. D21 and D22 make Vercel preferred and keep the single-app and data boundaries. |
| D02 | Four routes; single analysis endpoint; Spanish UI | Planning baseline |
| D03 | Public demo with validated examples; controlled real AI; no arbitrary URL scraping | Planning baseline; explicit prototype limitation |
| D04 | JSON catalog, four statuses, deterministic score + coverage, human approval | Planning baseline; professional review pending |
| D05 | Original identity, clarity amid noise, Fraunces + Geist, forest green/warm neutral, custom illustrations/icons | Direction agreed; final artwork pending |
| D06 | Seven stages with independent review and owner gates; E01 art checkpoints | Planning baseline |
| D07 | All canonical agent/planning docs at root | Owner requested |
| D08 | Explicit example selector API variant, approved-reference metadata, warm canvas as primary, root QA report | Documentation refinements to support agreed features; verify with owner if disputed |
| D09 | Public GitHub repository with `main` as the default branch | Owner decision, verified at E00 |
| D10 | Codex owns infrastructure, architecture, backend, AI integration and automated tests. Claude Code owns visual identity, art direction, illustrations, frontend and UX. AGY (Antigravity) owns independent technical and visual review. ChatGPT provides technical leadership, planning and coordination. The owner decides stage gates and authorizes merges. | Owner assignment. [AGENTS.md](AGENTS.md) remains canonical for governance. |
| D11 | Use only the authorized human Git identity. Keep AI attribution out of commits, contributor records and public credits. Preserve legitimate human attribution and required third-party notices. Check unpublished commits before the first push. | Owner adopted 2026-12-08 in `AGENTS.md`. |
| D12 | All independent reviewers follow [AUDIT_STANDARD.md](AUDIT_STANDARD.md) v1.0. [QA_PLAN.md](QA_PLAN.md) defines required tests and the active stage defines acceptance. Owner approval and required hosted CI verification remain separate from audit verdicts. | Owner adopted 2026-12-08. E00 requires hosted CI verification before G00 approval. |
| D13 | The creative proposal at `7561d3e` is approved, including concept, palette and token deviations, illustration and icon family, page compositions and provisional copy. The owner selected logo direction A («Filtro V»). | Owner decision 2026-12-08 (E01-D closure). |
| D14 | The E01-D copy accuracy changes and the corrected links to the educational pieces are approved. The jsx-a11y and React lint gap is temporarily accepted as OBS-E01-01. `@axe-core/playwright` is accepted as a partial compensating control. It does not replace static lint rules or manual accessibility verification. | Owner decision 2026-12-08 (E01-D closure). |
| D15 | Evaluate Gemini as the preferred candidate for a zero-recurring-cost prototype. Use synthetic, mocked inputs for implementation and retain OpenAI pending provider selection. | Owner authorization for the bounded E03 evaluation. Superseded for technical selection and transcription by D16. |
| D16 | Select Google Gemini with `gemini-3.5-flash-lite` as the sole intended text analysis model. Retire OpenAI and adopt offline transcript preparation with human review. Maintain credential-free public demo and a USD 0 infrastructure and provider expenditure target. | Owner approved 2026-12-08. Scientific and public live approvals remain pending. |
| D17 | Professional psychological approval is no longer a blocking prerequisite for completing and demonstrating the academic prototype. Educational materials use reliable, traceable sources and are labeled «Sin revisión profesional». Professional approval remains required for clinical validation or broader deployment. The owner authorized eligible clinical drafts in the fixed-input, explicitly authorized local academic demonstration. The approved-evidence projection, review records and public route authorization retain their strict behavior. | Owner decision 2026-12-09. Distinguishes academic prototype readiness from clinical or production readiness. |
| D18 | Verification results must show their scientific sources: original claim, classification, explanation and sources with direct links, per claim and consolidated without duplicates. Sources come only from the catalog via the result contract. Show available publication dates and claim-specific sections, preserving distinct sections when consolidating. | Owner requirement 2026-12-09. Presentation and contract implemented. |
| D19 | Extend D17 to three authored static scenarios under `academic-static-v1`, selectable by exact platform and ID in the credential-free web demo. Disclose precomputed results and lack of professional review. Preserve the reviewed fixture policy and public provider authorization. | Owner authorized in E05-B. |
| D20 | Automatic processing of real TikTok and Instagram Reels URLs in the web app remains mandatory. A user must receive verification after pasting a URL without manually downloading, uploading or transcribing the clip. D19 scenarios are supplementary. B03 and QA01–QA03 cannot be waived. D17 keeps professional approval non-blocking for the academic prototype, and USD 0 remains the operating-cost objective. | Owner confirmed 2026-12-09 in E05-E1. Checkpoint and research authorized. Implementation, proof of concept and live activation require separate authorization. |
| D21 | Prioritize a functional, short-lived academic presentation with authorized original-link acquisition, transcription and catalog-backed web verification. Evaluate yt-dlp first and gallery-dl second, subject to permitted platform access and content-processing rights. Establish the controlled end-to-end flow locally before selecting hosting. Vercel Hobby is preferred and other environments may be considered if measured requirements warrant them. The USD 0 objective applies. Long-term extractor stability, scalability, portability and ongoing maintenance are outside presentation acceptance. | Owner decision 2026-12-09 in E05-E2. Preparation is authorized. Confirm exact links and access permissions before acquisition. Provider use and activation remain under B05. D19 examples remain labeled presentation fallbacks. |

| D22 | Permit bounded evaluation of official APIs and unofficial open-source acquisition tools, including yt-dlp and gallery-dl, under applicable platform terms and media processing rights. Use selected original TikTok and Instagram Reels videos for reliable local end-to-end verification. D19 remains supplementary. Terminate on access denial or challenge and prohibit circumvention. Keep media transient and remove temporary files after processing or failure. Preserve privacy, B05 and the USD 0 objective. Choose a compatible free host after local validation, with Vercel preferred. Universal coverage, long-term stability, future maintenance and commercial scalability are outside acceptance. | Owner decision. Supersedes the blanket project tooling prohibition and mandatory Vercel interpretation. External access and content rights, D20, B03 and QA01–QA03 still apply. Canonical G05 remains blocked. |
| D23 | Instagram audiovisual integration architecture. Python owns acquisition and media validation (the pinned, fail-closed yt-dlp 2026.12.06 adapter, ported unchanged in behavior to `tools/media-acquisition/`). TypeScript owns Gemini transcription, verification and the existing `POST /api/analyze` endpoint. The Next.js server spawns the tool directly and owns the scratch directory. No FastAPI, separate service or Node→Python→Node chain. Instagram is the first integrated provider, not a scope reduction. TikTok remains unresolved and untouched. | Owner decision 2026-12-09 (E05-E4). Local Linux/WSL first. Vercel and other hosting are deferred and no deployment compatibility is claimed. D20, F02 and canonical G05 remain open. |
| D24 | Server-owned authorization for a controlled local audiovisual demonstration. The published and default behavior is live-disabled. Live media runs only for exact enrolled publications listed in the git-ignored `local/live-media.json`, which the owner creates on the local machine. Request bodies, headers and environment variables cannot grant or widen it, and `ANALYSIS_MODE=ai` plus a server-only key are additionally required. | Owner decision 2026-12-09 (E05-E4). The file is an enrollment mechanism, not authentication. It does not authorize the tested Reel. Platform access permission, media and audio rights, provider data handling and B05 remain separate owner requirements. |
| D25 | Extend the `academic-demonstration-v1` evidence policy to explicitly enrolled audiovisual inputs in the controlled local demonstration. The strict `professionally-approved-v1` policy is unchanged. The result is labeled as a demonstration with automatic, unreviewed transcription and without professional approval. Zero relevant claims return N/D. No second Gemini request is made when no intelligible speech was transcribed or a span is uncertain. | Owner decision 2026-12-09 (E05-E4). Evidence methodology, quotation checks, scoring and abstention rules are unchanged. Supersedes D17's fixed-input limit only for this enrolled path. |
| D26 | Local audiovisual budget. At most two Gemini requests per analysis (transcription, then verification when applicable), one attempt each, no retries or fallback. The validated 45 s acquisition and 30 s provider deadlines are kept. The local end-to-end budget is 120 s (50 s acquisition hard limit including process-group termination, 30 s transcription, 30 s verification, 10 s cleanup and response). The 60 s request budget remains for demo and text requests. One live analysis runs at a time. | Owner decision 2026-12-09 (E05-E4). Resolves the 60 s documentation conflict explicitly. **Revised by D27 at E05-E6:** with local transcription as primary the budget is 130 s (50 s acquisition, 40 s transcription stage, 30 s verification, 10 s cleanup) and the primary flow makes at most one Gemini request (verification). The Gemini alternative keeps two requests and its 30 s deadline. |
| D27 | Faster-Whisper `small` with INT8 on CPU becomes the primary transcription provider for the controlled local academic demonstration. Gemini remains responsible for scientific verification and stays available as an explicitly selectable alternative transcription provider. There is no automatic fallback between providers, and one transcription pass per application request. No further model benchmarks are required at this stage. Hosting remains deferred. | Owner decision 2026-12-09 (E05-E5), based on the owner-run benchmark above. Implemented in E05-E6 (2026-12-09), pending independent review. D26 revised accordingly; in D23, TypeScript owns local Whisper orchestration and Gemini verification, with Gemini transcription as the selectable alternative. |
| D28 | Accept the 20 MiB acquisition limit for the Faster-Whisper path and the 180-second media duration limit for the academic prototype. Retain the 5 MiB ceiling for the inactive alternative Gemini transcription path. No further acquisition-limit expansion is required. | Owner acceptance recorded in E05-E9 on 2026-12-11 for the E05-E8.3 limits. |
| D29 | Add Groq as an optional bounded local academic verifier with whole-request token admission, conservative local quota checks and provider-aware preflight and disclosure. Gemini remains the default verifier and transcription selection stays independent. Accept the observed conservative biological-causality abstention for the bounded academic demonstration and preserve the original oracle. | Owner authorized E05-E10 offline implementation on 2026-12-11 after AGY's conditional review. Live execution, release and G05 closure require separate approval. |
| D30 | Select S2 for local Groq verification of authorized WhatsApp text and enrolled Instagram transcripts. Use the corrected academic catalog revision 2, retain historical bindings and Gemini behavior, and preserve the experimental workspaces. | Owner decision 2026-12-12. Research is closed and the owner accepts the documented extraction and classification limitations. TikTok automatic processing is outside this assignment. No live verification, acquisition or G05 closure was authorized. |
| D31 | Deploy the application, audiovisual processing and S2 verification together on Vercel Services, with Python as an internal service. Hosted live analysis is explicit, disabled by default and needs cross-instance quota enforcement. | Owner assignment 2026-12-12. Implemented with a container runtime for the Python service, pending independent review. Supersedes the Python service and Docker exclusions in the technical specification for this path. No deployment, live verification, acquisition or G05 closure was authorized. |
| D32 | Approve the [D24/D31 amendment](#approved-d24d31-amendment-d32) for trusted hosted server-side authorization. Approve Upstash Redis Free exclusively for operational quota counters, reservations and opaque lease identifiers. Approve removal of the three-publication numerical cap while preserving individual publication authorization. | Owner decision 2026-12-12, after AGY's targeted re-review. Does not authorize provisioning, deployment, hosted live activation, live inference, media acquisition, paid resources, merge or G05 closure. |
| D33 | Prioritize the university presentation: INTEC-inspired identity without the university logo, dedicated educational cases and scientific sources sections, simplified verification page. No live inference, acquisition, paid operation, verifier change, commit or deployment. | Owner assignment 2026-12-16. Implemented on `feat/academic-presentation` from `8867a83`, awaiting owner review. G05 remains BLOCKED. |
| D34 | Keep the academic release independent from `main`, with automatic Git deployments disabled in its `vercel.json` (`git.deploymentEnabled: false`; applies to any branch containing that configuration, not retroactively to `main`). Preserve the INTEC-inspired identity without claiming endorsement, the CBT «Parcialmente respaldada» classification, the disabled verification form and debate mode. | Owner decision 2026-12-16 (AUD-AP-01 and audit follow-up). |
| D35 | Amend D22 and D24: a local installation may process any public Instagram Reel when its owner sets the optional `allowAnyPublicInstagramReel` in the git-ignored `local/live-media.json`. Off by default. Add a bounded quota wait within the existing deadlines, retry countdowns when the time is known, notices that results are not guaranteed, and a loopback-only start command. | Owner decision 2026-12-28. The committed presentation lock, Amplify and Vercel restrictions, provider quotas, concurrency limits, acquisition controls and deadlines stay. No TikTok, no private or login-restricted content, no automatic resubmission, and no change to prompts, scoring or evidence. Does not authorize live requests, commit, push, merge, deployment or G05 closure. |

## Open dependencies

| ID | Dependency | Responsible role | State |
|---|---|---|---|
| B01 | Questionnaire findings and priorities | Academic group | Not supplied |
| B02 | Qualified Psychology reviewer and approval records | Academic group / reviewer | Not supplied. Not blocking the academic demonstration (D17). Still required for clinical validation or broader deployment. |
| B03 | Authorized videos/text and reviewed transcripts/examples | Group + reviewer | Not supplied |
| B04 | Current authorized INTEC orientation services | Group | The technical lead independently retrieved the official OASIS «Descubrimiento Emocional» page and the government announcement dated 2026-02-09 concerning the 811 transition. The frontend implementer's direct requests returned HTTP 403 for both pages. Operational and appointment availability remain unconfirmed. The UI links to the official publications and gives no contact links, hours, prices or response times. |
| B05 | Live authorization, eligibility and terms, privacy and consent, content authorization, server-only credentials, enforced USD 0 spend, cross-instance abuse controls and controlled verification against approved material | Owner + backend | OPEN. The owner completed one separately authorized fixed-input local run under confirmed Free-tier conditions. That single case passed QA31. Any future live run requires separate authorization and current account, privacy and USD 0 checks. Unrestricted public processing remains unauthorized and needs separate controls and approval. Credential-free demo is independent. |
| B06 | Final logo, illustrations, visual approvals | Frontend/UX + owner | Creative proposal and logo direction A approved. Owner visual verification passed at G01. |
| B07 | Repository/remote and selected hosting configuration | Owner + Lead | GitHub repository and `main` verified. Prove local functionality before choosing a compatible free host. Vercel is preferred. Deployment remains pending E06 authorization. |

## Open observations

| ID | Observation | State |
|---|---|---|
| AUD-E01-02 | Client pre-validation accepts URLs with userinfo (`https://user@www.tiktok.com/…`) and has no input length limit. | CLOSED by G03 after shared input validation and Chromium regression coverage. |
| AUD-E02-01 | EvidenceSource field order, identifier constraints and review digest serialization were incompletely documented. | CLOSED by G03 after E03-A documentation corrections. |
| OBS-E01-01 | `eslint-plugin-jsx-a11y` 6.10.2 and `eslint-plugin-react` 7.37.5 declare ESLint ≤9 peer ranges and cannot be installed against ESLint 10 with strict peers. JSX accessibility and React static lint rules are therefore absent. axe-core end-to-end checks are a partial compensating control (D14). | Open. Reassess in E05. |
| OBS-E01-02 | Firefox 159 (Playwright build 1572) crashes its content process when six axe-core 4.14.1 rules run after text is typed into a form field. The rules are `aria-allowed-attr`, `aria-conditional-attr`, `aria-prohibited-attr`, `label-content-name-mismatch`, `nested-interactive` and `target-size`. A minimal static page does not reproduce the crash, so its exact trigger is unconfirmed. The six rules pass in Chromium. The CI suite runs in Chromium only. | Open, tooling observation. Reassess in E05. No further investigation now. |
| OBS-E01-03 | Screen reader verification has not been performed. | Owner-led manual verification in E05. |
| OBS-E03-01 | Scientific relevance, claim atomicity and overlapping spans. | Partially addressed and OPEN. Deterministic overlap guards pass. Broader semantic and scientific review remains pending. |
| OBS-E03-02 | Insufficient-context and missing-source copy. | Corrected in E05-C. |
| OBS-E03-03 | Accessible names for multiple examples on a platform. | CONDITIONAL. Current academic examples have distinct platform names. |
| OBS-E03-04 | Explicitly empty analysis mode. | INFORMATIONAL. Verified fail-closed in E05-C. |
| OBS-SPAN-01 | Contextual or semantic repeats. | Low and OPEN. Deterministic lexical deduplication has bounded coverage. |
| AUD-E05-01 | Missing record of owner E05-B acceptance. | CLOSED in the owner-supplied independent differential PASS. |
| AUD-E05-02 | Stale observation summary. | CLOSED in the owner-supplied independent differential PASS. |
| OBS-E05-01 | W3 second claim (unspecified procedure and depression risk) displayed the no-applicable-evidence explanation instead of the expected `insufficient_context`. Owner-reported. Abstention and scoring were correct. Backend reason and root cause not inspected. | OPEN. See E05 consolidated owner acceptance checkpoint. |
| OBS-E05-02 | Three Instagram samples produced eight claims and zero assessed classifications. R2 produced zero claims and its scope applicability is unresolved. R3 claim redundancy, generalization and opinion-versus-fact boundaries need review. Root cause not attributed exclusively to catalog, provider or prompt. | OPEN. Sample limitation, not an accuracy estimate. |
| OBS-E05-03 | Privacy notice initially showed demo-mode wording after a successful live analysis. A later owner capture showed the correct Groq-specific notice. | OPEN, unconfirmed. Not recorded as a resolved code defect. |
| DEF-E01-01 | Standalone logo exports (`design/e01/assets/brand/logo*.svg`) use live text. | Outline before any external asset distribution. |
| DEF-E01-02 | Open Graph image (DESIGN_SYSTEM.md §3) | E06. |

B01–B04 do not prevent foundation work. They may prevent full academic release or require transparent incomplete delivery; never fabricate completion. B05 is needed only for controlled live integration tests/activation.

## Handoff log

### Initial planning handoff

- Inputs: original second integrated progress PDF (7 Dec 2026) and owner-approved planning conversation.
- Outputs: nine agent/planning Markdown files plus README at root.
- Next action: owner creates WSL directory, copies files, assigns E00 to lead agent.
- Verification: documentation package checked for file presence, links and archive integrity only; no code or academic review claimed.

### E00 handoff — 2026-12-08

Codex implemented T001–T007 on `feat/00-foundation`. The implementation includes the Spanish `/` foundation screen, strict TypeScript, Tailwind via PostCSS, the npm lockfile, lint and test configuration, the environment template, and a CI workflow. The rest of the planned route structure, artwork, clinical content, analysis and provider dependencies belong to later stages.

| Files | Purpose |
|---|---|
| `.node-version`, `package.json`, `package-lock.json`, `tsconfig.json` | Runtime, dependency lock, npm scripts and strict TypeScript |
| `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs` | Preservation of project governance, ESLint flat configuration and Tailwind processing |
| `vitest.config.ts`, `playwright.config.ts`, `tests/unit/home-page.test.tsx`, `tests/e2e/smoke.spec.ts` | Unit rendering and a production browser smoke test |
| `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` | Minimal foundation screen and styles |
| `.env.example`, `.gitignore`, `.github/workflows/ci.yml` | Credential-free environment template, Git exclusions and CI |
| `README.md`, `PROJECT_STATUS.md` | Setup, verification, decisions and handoff |

Runtime and main dependencies verified locally were Node.js 26.14.0, npm 11.21.3, Next.js 16.5.1, React and React DOM 19.3.1, TypeScript 6.0.3, Tailwind CSS and its PostCSS plugin 4.3.5, PostCSS 8.5.34, ESLint 10.16.0, Vitest 5.1.2 and Playwright 1.65.2. Initial development used the preinstalled Node.js 26.13.0, then the foundation pinned 26.14.0 to include the November security updates. ESLint uses the official Next.js plugin, React Hooks and TypeScript ESLint directly because several plugins bundled by `eslint-config-next` still declare ESLint 9 as their upper supported major. The lockfile install enforced peer compatibility.

The E00 lint configuration lacks the JSX accessibility and React-specific rules supplied by `eslint-plugin-jsx-a11y` and `eslint-plugin-react`. Reassess coverage during E01 as components and interactions are introduced, using the existing accessibility criteria in `DESIGN_SYSTEM.md` and `QA_PLAN.md`. Vercel documents support for the `26.x` engine range. Project-specific runtime and deployment verification belong to E06. [Vercel Node.js runtime documentation](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

| Command | Result |
|---|---|
| `npm install --strict-peer-deps --registry=https://registry.npmjs.org` | PASS (0). Resolved the final lockfile with zero audit findings. |
| `npm ci --registry=https://registry.npmjs.org` and `npm ci --offline` | PASS (0 each). Each installed 223 packages. The online install audited 230 packages and reported zero vulnerabilities. |
| `npm run lint` | PASS (0). Zero errors or warnings. |
| `npm run typecheck` | PASS (0). Generated Next.js route types and ran `tsc --noEmit`. |
| `npm run test` | PASS (0). One Vitest file and one test passed. |
| `npm run build` | PASS (0). Fresh production build prerendered `/`. The initial sandbox run and immediate retry exited 1 during Turbopack's local port binding. A clean build directory and loopback access resolved the failure. |
| `env -u NO_COLOR CI=1 npm run test:e2e` | PASS (0). One smoke test passed in headless Chromium 159.0.8154.6 from the host cache. Verified a 200 response, title, Spanish document language and visible main heading on the production server. An earlier successful run reported a conflicting terminal color setting. |
| `npm run dev -- --hostname 127.0.0.1 --port 49605` | PASS. The development server returned HTTP 200 and the foundation heading, then was stopped. The initial development launch appended Next.js-managed blocks to `AGENTS.md`. The blocks were removed and `next.config.ts` disables their generation. `git diff --exit-code 4fbdcd5 -- AGENTS.md` returned 0 after the verified restart. |
| `actionlint .github/workflows/ci.yml` | PASS (0), actionlint 1.7.12. Local workflow validation only. |
| `git check-ignore --verbose --no-index .env .env.local .env.production.local src/app/.env.example .npmrc sample.pem sample.key .vercel/project.json` | PASS (0). The listed credential and local configuration paths were ignored. A separate check confirmed the root `.env.example` exception. |
| `git ls-remote https://github.com/actions/checkout.git 'refs/tags/v7.0.1*'` and `git ls-remote https://github.com/actions/setup-node.git 'refs/tags/v7.1.0*'` | PASS (0 each). Upstream tags match the full commit SHAs pinned in CI. |
| GitHub Actions `CI / Foundation checks` | NOT RUN. The workflow targets pull requests to `main` and pushes to `main`, uses read-only repository permissions and runs the checks under the pinned Node version. The local smoke reused the installed browser. CI provisions Chromium and system dependencies on its hosted runner. |

The planning audit found no blocking conflict. Earlier setup and Git status were stale in the README and status log and are updated here. The academic summary and canonical scope, design, evidence, engineering and QA documents were preserved. The original PDF was outside the supplied workspace, so this audit used the source-derived summary. All 25 local Markdown links resolved.

The build and smoke test ran with `ANALYSIS_MODE=demo`, empty provider variables and Next.js telemetry disabled. The shell has no user inputs, data storage, external font requests, provider calls or credentials. The prototype's future clinical and visual acceptance criteria remain scheduled for their assigned stages. No scope deviations were required.

| Criterion | Implementation evidence | Independent evidence |
|---|---|---|
| T001 App Router, Tailwind, strict TypeScript and reproducible dependencies | PASS. Clean `npm ci`, typecheck and production build on the pinned runtime. | Static PASS. Execution NOT RUN. |
| T002 Lint, Vitest and Playwright smoke | PASS. Zero lint warnings, one unit test and one Chromium smoke test passed. | Static PASS. Execution NOT RUN. |
| T003 Minimal directory structure | PASS. One source route and two test files, with no placeholder files. | Static PASS. |
| T004 Planning and technical choices | PASS. Root planning review, exact versions, baseline and decisions recorded. | Static PASS. |
| T005 CI workflow | PASS locally. Workflow validated by actionlint and upstream Action tags verified. Hosted CI NOT RUN. | Static PASS. Hosted CI NOT RUN. |
| T006 Demo environment and secret exclusions | PASS. Blank provider credentials, verified Git ignores and a credential-free smoke test. | Static PASS. Execution NOT RUN. |
| T007 Governance, README and handoff | PASS. Canonical `AGENTS.md` matches the baseline after development startup. README and status record the implementation. | Static PASS with low findings addressed in this handoff. |

AGY reviewed the supplied implementation diff at `ef3fd38` and issued a **static PASS** with four low findings and no medium or higher findings. This handoff records the lint coverage gap, verifies documented Vercel runtime support, uses the exact reviewed commit and a criterion table, and removes the workstation path from the current document. The path is still present in earlier local commits.

**Historical G00 assessment at the static review — BLOCKED on independent execution.** AGY's headless terminal required interactive command approval, so the static review did not rerun checks. GitHub Actions had no hosted result at that point. The later independent runtime audit is recorded below.

### E00 independent runtime audit and governance update — 2026-12-08

The owner supplied AGY's independent runtime audit results for `012d7600310de235134d5b41033a562889e97995`, which includes the reviewed implementation at `ef3fd3834d80fec264a11e19dbf7a8c34c32d291`. AGY's original verdict was **PASS**. The owner-side assessment maps that verdict to **PASS WITH OBSERVATIONS** under the newly adopted terminology. This mapping preserves the original record and makes no claim that the earlier audit was conducted under the new standard.

| Check in the owner-supplied audit | AGY's result |
|---|---|
| Dependency installation, ESLint and TypeScript | PASS |
| Vitest | PASS, 1/1 |
| Production build | PASS |
| Playwright Chromium smoke | PASS, 1/1 |
| Credential-free development server | Reported PASS |
| Local actionlint validation | PASS |
| Repository integrity and E00 scope compliance | PASS |
| GitHub Actions hosted execution | NOT RUN |

The governance delta updates `AGENTS.md`, `AUDIT_STANDARD.md`, `CLAUDE.md`, `IMPLEMENTATION_PLAN.md`, `QA_PLAN.md`, `README.md` and `PROJECT_STATUS.md`. The owner-supplied `CLAUDE.md` points to canonical governance. The one-time `GOVERNANCE_UPDATE.md` was removed after integration. The QA inventory and product scope were preserved. Reassessing JSX accessibility and React lint coverage remains assigned to E01.

#### Historical redacted inspection and cleanup proposal

Read the four unpublished snapshots in `origin/main..012d760`, their messages, author and committer identities, and 33 unique tracked blobs. The effective identity and all four existing commit identities matched the human identity on the baseline. No AI attribution trailers or promotional signatures, credential values, or private academic attachments were identified in the inspected material. The two credential-pattern matches were blank `OPENAI_API_KEY` placeholders. One workstation path in `PROJECT_STATUS.md` was present in `d68a971`, `72524eb` and `ef3fd38`. `012d760` removed it from the current tree. The earlier local objects still contain it.

With explicit owner authorization, prepare a sanitized replacement branch directly from `4fbdcd5`. Replay the unpublished changes in order, removing the path from every resulting snapshot and preserving each human author's identity and author date. Keep the audited revision and the old-to-new commit map in a private local record. Compare the final trees, verify that the only redaction is the identified path wherever it occurred, and ask AGY to review the sanitized range before publication. The affected commits and their descendants will have new IDs. The public baseline and the approved application tree stay intact. The original history remains in local refs, reflogs or backups until separately cleared. The replacement branch and any eventual push require explicit owner authorization.

#### Persistent toolchain and local closure checks

Installed Node.js 26.14.0 and its bundled npm 11.21.3 with the existing fnm 1.39.0 from the official Node.js distribution. Their executables are in `~/.local/share/fnm/node-versions/v26.14.0/installation/bin/`. The global fnm default remained v26.13.0 and Bash configuration was preserved. Installed `~/.local/bin/actionlint` 1.7.12 after verifying the upstream Linux x86-64 archive's SHA-256 digest. [README.md](README.md) records the setup commands.

The following implementer checks ran through `fnm exec --using 26.14.0` with the persistent binaries, `ANALYSIS_MODE=demo`, blank provider variables and Next.js telemetry disabled. The Chromium smoke test reused the installed browser.

| Command | Local result |
|---|---|
| `node --version`, `npm --version`, `actionlint --version` | PASS (0 each). Versions 26.14.0, 11.21.3 and 1.7.12. |
| `npm run lint` | PASS (0). No warnings or errors. |
| `npm run typecheck` | PASS (0). Route types generated and `tsc --noEmit` succeeded. |
| `npm run test` | PASS (0). One Vitest file and one test passed. |
| `npm run build` | PASS (0). Production build prerendered `/`. |
| `env -u NO_COLOR CI=1 npm run test:e2e` | PASS (0). One Chromium smoke test passed. |
| `actionlint .github/workflows/ci.yml` | PASS (0). Local workflow validation. |
| `git diff --check` and documentation/integrity checks | PASS (0). Local Markdown links resolve, all 32 QA rows match the audited revision, and the delta is limited to documentation. Application source, tests, manifests, lockfile, runtime pin and CI configuration match `012d760`. |
| GitHub Actions hosted execution | NOT RUN. The public remote has no E00 branch. |

| Finding | Closure status | Evidence or clearance action |
|---|---|---|
| L1 Workstation metadata in unpublished history | **CLOSED** on the sanitized feature branch | All five unpublished snapshots were replayed and checked. The original history and full mapping are retained strictly locally. |
| L2 Persistent development toolchain | **CLOSED** | Pinned Node.js and npm via fnm and verified actionlint are installed at user level. The requested checks passed with persistent executables. |
| L3 Project status currency | **CLOSED** | The historical AGY verdict, owner-side terminology mapping, governance adoption, toolchain results and remaining conditions are recorded. |

### E00 L1 history sanitization — 2026-12-08

The owner authorized a local replay from the public baseline `4fbdcd5`. The replay preserved the five commits in order, their logical separation, original human authors, and author dates. Three snapshots required the same redaction in `PROJECT_STATUS.md`. The other two snapshots were reproduced exactly. Every replayed tree and commit message was checked for workstation paths and unauthorized attribution. The original commits and full old-to-new mapping are retained locally for audit traceability.

The replay tip `3cab512` has the same Git tree as the original tip `10d9af9`. The replayed audit-equivalent snapshot `37d2401` has the same Git tree as `012d760`. This closure entry is the sole file difference from `10d9af9` at the branch tip. All executable files, tests, dependency inputs and CI configuration match both original references. Targeted verification covered Git whitespace checks for every replayed commit, documentation links, QA inventory and commit metadata. The application suite was not rerun because executable and dependency inputs were identical.

**G00 remains open.** AGY is requested to review the sanitized range and closure documentation under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), with `012d760` as the historical independent audit reference. GitHub Actions is **NOT RUN**, and final owner approval is pending.

### E00 merge and hosted CI — 2026-12-08

Verified on 2026-12-08 with `gh` against `JoseAMota11/verificamente`:

| Check | Result |
|---|---|
| Pull request #1 (`feat/00-foundation` → `main`) | MERGED at 2026-12-08T16:42:11Z. Head `9364e0d`, merge commit `304b57d`. |
| PR check `CI / Foundation checks` | SUCCESS. Run 48108861306 completed at 2026-12-08T16:41:27Z. |
| Post-merge `CI` run on `main` (push, `304b57d`) | SUCCESS. Run 48109218670. |
| Branch protection on `main` | The classic protection API reports none (404). Repository ruleset «Protect main» (29034752) is **active** on the default branch. It blocks deletion and non-fast-forward pushes. It requires a pull request with resolved review threads, the merge method only and zero required approvals. It requires the strict status check `Foundation checks`. |

The independent closure verdict for E00 (AGY, **PASS WITH OBSERVATIONS**, findings L1–L3 closed) is recorded as supplied by the owner in the E01 assignment. The audit report itself is not in this repository.

### E01 creative proposal handoff — 2026-12-08

- Stage: E01-A, E01-B and E01-C (creative direction, assets and tokens, page compositions). Branch `feat/01-interface` from `304b57d`.
- Delivered: a self-contained preview in `design/e01/`, which is not a production route and is not imported by the app. It contains a design board, four responsive page compositions, all eight `/verificar` states, 2 logo directions with variants and favicon, tokens, a 25-icon sprite, 7 original SVG illustrations and 23 PNG renders. `DESIGN_SYSTEM.md` §8 records asset provenance, and the new §9 summarizes the proposal and the token deviations awaiting approval.
- No production source, dependencies, tests, CI or routes changed. No evidence, clinical content, analysis logic or provider integration was added. All result, claim, source and educational copy is marked illustrative or pending review.

| Command or check | Result |
|---|---|
| `npm run lint` (Node 26.14.0 via fnm) | PASS (0) |
| `npm run typecheck` | PASS. Route types generated, and `tsc --noEmit` reported no errors. |
| `npm run test` | PASS. 1 of 1 test. |
| Playwright Chromium render of 12 desktop and 11 mobile views from a local static server | PASS. No console errors, failed requests or horizontal overflow at 1440, 390 and 320 px. |
| WCAG contrast of proposed text and control pairs (computed) | PASS. Every text pair is at least 4.5:1. Control borders are 3.43:1. |
| `npm run build`, `npm run test:e2e` | NOT RUN. The application code is unchanged from `304b57d`. |
| Keyboard, screen reader and 200% zoom checks | NOT RUN. Deferred to the E01-D implementation. |

Owner decisions requested are listed in `DESIGN_SYSTEM.md` §9 and on the board (section 11): overall concept, logo A or B, palette deviations, illustration and icon family, page compositions and provisional visible copy. The deferred E01 task to add JSX accessibility and React lint coverage (`eslint-plugin-jsx-a11y`, `eslint-plugin-react`) remains open for E01-D. Independent review has not been requested yet. Next action: owner creative review. Do not start E01-D until it is approved.

### E01-D implementation handoff — 2026-12-08

- Stage: E01-D (T010b navigation, T011 home, T012 verification, T013 results shell, T014 responsive and accessibility). Branch `feat/01-interface`, baseline `7561d3e`. No commit yet. The owner's uncommitted `AGENTS.md` change is preserved and is not part of this work.
- Summary: the approved `design/e01/` compositions are implemented as production Next.js routes. The tokens are in `src/styles/tokens.css`, and the global styles in `src/app/globals.css` port the preview stylesheet without the review toolbar. The approved SVG assets ship unmodified in `public/` and `src/app/icon.svg`. Fraunces and Geist are self-hosted through `next/font`.
- Components: `src/components/{brand,ui,layout,results,verification}`. They include the header with an accessible mobile menu, the footer, the academic band, the platform selector, the verification form and state panels, and the result view with summary, coverage, claim map, accessible lanes and table, claim blocks, source references and guidance strip.
- Contract types in `src/types/analysis.ts` mirror TECHNICAL_SPEC §4 and are to be replaced by Zod-inferred types in E03. The isolated placeholders in `src/data/illustrative-results.ts` are labeled «Contenido ilustrativo» wherever they render. Their sources carry no URLs. E03 must delete them.
- Verification behavior without an analysis service: client-side pre-validation reports invalid input. Valid input is reported as unavailable, never as a result. The three example buttons open illustrative mixed, all-insufficient and no-claims shells. Processing and service-error states exist, but production cannot reach them until E03. The development-only `?estado=` review hook renders them and is compiled out of production builds (verified: absent from `.next/static`).
- Copy changes from the approved preview, made for accuracy: «Disponible con ejemplos preparados de» became «Pensado para contenido de». The demo notice and example descriptions no longer claim that prepared examples exist. The guide tag reads «Borrador pendiente de revisión». The unavailable panel covers text as well as links. The preview's cover links all pointed to piece 1; each now points to its own piece.

| Command or check (Node 26.14.0, `ANALYSIS_MODE=demo`, telemetry off) | Result |
|---|---|
| `npm install --strict-peer-deps --save-dev --save-exact @axe-core/playwright@4.14.1` | PASS (0). Zero vulnerabilities. |
| `npm ci` | PASS (0). Zero vulnerabilities. |
| `npm run lint` | PASS (0). Zero warnings. |
| `npm run typecheck` | PASS (0) |
| `npm run test` | PASS (0). 4 files, 27 tests: pages, formatting and placeholder consistency, input validation, and every verification state. |
| `npm run build` | PASS (0). `/`, `/verificar`, `/aprender`, `/orientacion` and `/icon.svg` prerendered as static content. |
| `env -u NO_COLOR CI=1 npm run test:e2e` | PASS (0). 18 Chromium tests. Each route has axe WCAG 2.0/2.1/2.2 A/AA checks with zero violations and no horizontal overflow at 320 px. Also covered: navigation and `aria-current`, mobile menu with Escape, skip link, the invalid, unavailable, result, all-insufficient and no-claims flows with focus management, platform-change reset, result reflow at 320 px and zero third-party requests. |
| `git diff --check` | PASS (0) |
| Visual comparison: Playwright screenshots of 11 views at 1440 and 390 px from `next dev`, compared with `design/e01/renders/` | PASS on inspection. The compositions match. The link underlines removed by Tailwind preflight were restored. |
| Manual screen reader, 200% browser zoom, Firefox spot check | Initially NOT RUN. See the closure verification below. |
| `eslint-plugin-jsx-a11y` / `eslint-plugin-react` lint coverage | BLOCKED. The latest releases (6.10.2 and 7.37.5) declare ESLint ≤9 peers, and the project uses ESLint 10 with strict peers. axe-core end-to-end checks partly mitigate the gap. |
| GitHub Actions hosted CI | NOT RUN. Nothing is pushed. The existing workflow already installs Chromium and runs `test:e2e`. |

| E01-D criterion | Status |
|---|---|
| T010b navigation | PASS. Desktop and mobile navigation, current page, skip link and Escape. |
| T011 home | PASS. Matches the approved composition. |
| T012 verification | PASS. All eight designed states are implemented. Production does not fake processing or errors. |
| T013 results shell | PASS. Summary derives from data, including null and zero values. The map has a text and table equivalent and isolated labeled placeholders. |
| T014 responsive and accessibility | PASS for automated checks at 320, 390 and 1440 px. Manual screen reader and zoom checks NOT RUN. |
| G01 | BLOCKED pending independent review under AUDIT_STANDARD.md and owner visual sign-off. |

- Security and privacy: no storage, cookies, analytics, provider calls or runtime third-party requests. Input stays in component state only and never enters the URL.
- Not added: Open Graph image, outlined standalone logo exports, final educational content, institutional contacts.
- Owner decisions on this handoff are recorded as D13 and D14.

### E01-D closure verification — 2026-12-08

Targeted checks ran with scripted Playwright against the unchanged production build (`next start`). Chromium 159.0.8154.6 and Firefox 159.0 (Playwright build 1572, installed to the user cache) were used. The scripts were temporary and are not part of the repository. The reduced-motion check used the development server for the dev-only processing state. No application code changed after the full suite recorded above, so the full suites were not repeated.

| Check | Result |
|---|---|
| `npx playwright test --browser=firefox` (existing 18-test suite) | 16 PASS, 2 FAIL. Both failures are OBS-E01-02 content-process crashes during the axe scan in the invalid and unavailable states. Repeated three times with the same result. Every functional assertion before the scan passed. |
| Firefox axe in those two states, excluding the six crashing rules | PASS. Zero WCAG 2.0/2.1/2.2 A/AA violations. Focus was on the error summary and the unavailable panel respectively. |
| 200% zoom, emulated as 720×450 and 640×400 CSS px at device scale factor 2 (1440- and 1280-px windows), Chromium and Firefox | PASS. Zero horizontal overflow on all four routes and the result view. The mobile menu takes over. The full-page result view at 640 px reflows to a single column without clipping (inspected). |
| Keyboard, Chromium and Firefox | PASS. `/verificar` tab order is skip link, logo, three navigation links, the platform radio group, input, three examples, then submit. Every stop shows a focus ring of 2 px or more. Arrow keys change platform. Enter submits. Focus moves to the unavailable panel, the result heading (Tab then reaches «Analizar otro contenido») and, after reset, the page heading. Claim-map links jump to their claim. The mobile menu opens with Enter and Tab enters it. Escape handling and the skip link are covered by the end-to-end suite. |
| `prefers-reduced-motion`, Chromium and Firefox | PASS. With `reduce`, the lens and button animations compute to `none`, and the duration tokens and navigation transitions compute to `0s`. Without the preference, `align`, `settle` and 0.2 s apply. |
| Screen reader | NOT RUN. Pending manual review (OBS-E01-03). |

**Remaining E01-D items.** No authorized E01-D implementation task is incomplete. These items remain outside it or are deferred:

- Standalone logo exports in `design/e01/assets/brand/logo*.svg` still use live Fraunces text. The production UI does not use them. Outline them before any standalone export.
- The Open Graph image listed in DESIGN_SYSTEM.md §3 was not part of the E01-D tasks and does not exist.
- Licensing for Fraunces and Geist (SIL OFL 1.1) is documented in DESIGN_SYSTEM.md §8, and the license permits self-hosting. The repository does not yet include the OFL text or a third-party notices file. Adding one before delivery (E06) is recommended.
- Screen reader verification is pending (OBS-E01-03).

**Screenshot retention.** Keep the committed 7.1 MB `design/e01/renders/` unchanged as the approved reference. Do not commit full-page implementation screenshots. Attach them to the pull request or audit report, or have the reviewer regenerate them. Regeneration is reproducible with `next dev` and `/verificar?estado=…`. If repository retention is required, commit at most about six viewport-height captures (four routes, the result view and one mobile view), compressed to WebP, under 1 MB in total.

**Commit composition note.** The governance commit (`docs(governance): …`) unintentionally includes the deletion of the E00 test `tests/unit/home-page.test.tsx`, which had been staged earlier during E01-D. The test asserted the old foundation screen, so it would no longer pass. The E01-D commit adds its replacement, `tests/unit/pages.test.tsx`. Neither commit is pushed. Moving the deletion into the E01-D commit would rewrite local history and requires owner authorization.

**Audit readiness.** The branch is ready for an independent G01 audit under AUDIT_STANDARD.md. The scope is `304b57d..feat/01-interface`, with the E01-D implementation commit and the separate governance commit. Mandatory owner visual sign-off remains separate. Reviewers should treat OBS-E01-01 to OBS-E01-03 as open observations. Nothing is pushed, merged or deployed, and E02 has not started.

### G01 independent audit and corrective implementation — 2026-12-08

- **Verdict:** AGY's independent G01 audit of `588cb54` returned **FAIL**, as reported by the owner. The audit report is not in this repository. The confirmed defect: Firefox ignores the `<style>` element inside an externally referenced SVG sprite (`<use href="/icons.svg#…">`). Icons styled by the sprite's `.s` class therefore rendered with default fill and no stroke. AGY also raised AUD-E01-01 (icon resilience) and AUD-E01-02 (input hardening, deferred).
- **OWNER-E01-01 correction:** `public/icons.svg` no longer embeds a stylesheet. Each of the 29 elements that used `class="s"` now carries `fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"`. Geometry, colors, filled accents, the claim-status symbols and the elements that already had explicit attributes are unchanged, and the file parses as valid XML. `design/e01/assets/icons.svg` is synchronized with it. The approved renders in `design/e01/renders/` are kept unchanged as historical evidence.
- **AUD-E01-01 correction:** the `Icon` host `<svg>` now declares `viewBox="0 0 24 24"` with fallback `width="24" height="24"`. The CSS sizing (`.icon`, 1.25em) still takes precedence, and `aria-hidden="true"` and `focusable="false"` are unchanged.
- **Font licensing:** [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) adds the upstream copyright notices, and `licenses/` holds verbatim OFL 1.1 texts from google/fonts, with source commits recorded.
- **Governance:** `AGENTS.md` adds the owner-led manual verification rule.
- **Deferred, not implemented:** AUD-E01-02 → E03 T022; OBS-E01-01, OBS-E01-02, OBS-E01-03 → E05; logo outlining (DEF-E01-01) → before external distribution; Open Graph image (DEF-E01-02) → E06. See *Open observations*.

| Command (Node 26.14.0, `ANALYSIS_MODE=demo`, telemetry off) | Result |
|---|---|
| `npm run lint` | PASS (0). Zero warnings. |
| `npm run typecheck` | PASS (0) |
| `npm run test` | PASS (0). 5 files, 32 tests, including 5 new sprite and `Icon` regression tests. |
| `npm run build` | PASS (0). All routes prerendered as static. |
| `env -u NO_COLOR CI=1 npm run test:e2e` (Chromium, targeted regression) | PASS (0). 18 of 18 Chromium tests, including axe WCAG A/AA checks on every route. |
| Firefox icon rendering, Edge, 200% zoom and screen reader | NOT RUN by the agent, per the manual verification rule. Owner verification pending. |

AUD-E01-01 and OWNER-E01-01 are implemented but not formally closed. Closure requires AGY re-review. G01 remains open, and E02 has not started.

### G01 — Independent Audit Closure and Owner Approval

- Audited candidate: `8e65f2a`.
- Independent audit verdict: PASS WITH OBSERVATIONS.
- OWNER-E01-01: CLOSED.
- AUD-E01-01: CLOSED.
- Font licensing: verified.
- Owner visual verification: PASS in both browsers.
- Unit tests: 32/32, independently verified.
- Chromium E2E: 18/18, implementer-reported.
- Lint and typecheck: independently verified PASS.
- Production build: implementer-reported PASS.
- New findings: none.
- Remaining observations: accepted and deferred to their documented stages.
- Owner decision: G01 approved, subject to successful hosted CI before merge.
- Hosted CI and merge: [PR #2](https://github.com/JoseAMota11/verificamente/pull/2) merged at 14:09 AST (18:09 UTC) on 2026-12-08. Verified the PR head `e90185f5f5c63d2dc37c4a9e6a181e24ef67a95d`, merge commit `a5af39bfe1f20f517ed2e1c1a8d6365b2ca54297`, the [successful PR Foundation checks](https://github.com/JoseAMota11/verificamente/actions/runs/48126403497/job/147690453498) and [successful main CI](https://github.com/JoseAMota11/verificamente/actions/runs/48126737618). The owner authorized E02 from this baseline.

### E02 implementation handoff — 2026-12-08

- Stage and branch: E02 / G02, `feat/02-evidence`, based on `a5af39bfe1f20f517ed2e1c1a8d6365b2ca54297`. The owner authorized a single local implementation commit covering the catalog, tests, dependency declaration and canonical documentation.
- Data: `src/data/evidence/catalog.json`, schema version 1, evidence version `sha256-1bcdfb56eb83176f2a93caa52ddfa1f2dcd57e9ef51531b7e60aa288ed934a90`. The 18 draft criteria cover anxiety (6), depression (6), self-diagnosis limits (2) and social-media literacy (4). Approved entries: none. No review dates, references or digests are present in the shipped data.
- Sources: four publisher pages verified by direct reading on 2026-12-08. Each criterion has a paraphrase, a specific section and applicability limits. The two WHO fact sheets cover anxiety and depression. The NIMH publication supports limits of recognizing depressive symptoms without evaluation. MedlinePlus supports source-evaluation practices. Record dates as displayed by the publisher. NIMH provides a revision year only. The sources do not establish effects of self-diagnosis or misinformation in the INTEC population. [WHO anxiety fact sheet](https://www.who.int/es/news-room/fact-sheets/detail/anxiety-disorders/), [WHO depression fact sheet](https://www.who.int/es/news-room/fact-sheets/detail/depression), [NIMH depression publication](https://www.nimh.nih.gov/health/publications/depression), [MedlinePlus evaluation guidance](https://medlineplus.gov/spanish/evaluatinghealthinformation.html).
- Technical validation: `src/lib/evidence/catalog.ts` uses the lockfile's existing Zod version as a direct runtime dependency. Runtime parsing rejects invalid catalogs, checks source references and review metadata, and binds approvals to the material reviewed. The approved-only server loader currently returns an empty analysis projection. `EVIDENCE_METHODOLOGY.md` and `TECHNICAL_SPEC.md` document versioning, approval provenance and the E03 integration contract.
- Reference cases: `tests/fixtures/evidence/reference-cases.{json,ts}` and `tests/unit/evidence.test.ts` cover nine synthetic, nonclinical cases across TikTok, Instagram and WhatsApp labels. The cases are all supported, all unsupported, all insufficient, no evaluable claims, mixed, zero unsupported with abstention, low coverage, all partial and fractional percentages. Null represents N/D. Platform tags describe the test context. There are no real posts, links, authorized transcripts or reviewed results in these fixtures.
- E03 dependency: consume `loadApprovedEvidence()` server-side, validate claim-topic and evidence references, propagate `evidenceVersion`, and recompute scores from validated claims. Reviewed fixtures require actual authorized material and transcript/result verification. The catalog and synthetic cases are local, with no runtime network, personal data or route changes. E01 browser checks remain with the owner under the existing manual verification rule.

| E02 criterion | Implementer status and evidence |
|---|---|
| T015, T020 schema, validation and versioning | PASS. Focused automated cases cover invalid and incomplete records, identity and references, review restrictions and version changes. The build command runs the focused suite before Next.js. |
| T016–T018 verification and draft criteria | PASS for direct source traceability and draft preparation. Professional review is pending. |
| T019 authorized examples and reviewed results | BLOCKED (B02/B03). The synthetic cases cover QA09–QA12 arithmetic inputs and outputs. QA01–QA03 require reviewed examples and E03 wiring. |
| T021 review and provenance | PASS for documentation. Qualified review of wording, applicability, transcripts, classification and results is BLOCKED (B02/B03). |
| QA14 and QA28 | PASS for E02 validation and approved-only projection. E03 API integration and scientific entailment checks remain pending. |
| G02 | Independent technical verdict pending. Approved clinical criteria and reviewed demo fixtures are unavailable for publication. |

Local verification used Node 26.14.0 and npm 11.21.3, with `ANALYSIS_MODE=demo` and Next.js telemetry disabled for app checks.

| Command or check | Actual result |
|---|---|
| `npm install --offline --strict-peer-deps --save-exact zod@4.6.7` | Exit 1. The offline registry metadata was unavailable. |
| `npm install --strict-peer-deps --save-exact zod@4.6.7` | PASS (0) online. Reused the existing locked version. Zero audit findings. |
| `npm ci --strict-peer-deps` | PASS (0). 225 packages installed, 232 audited with zero findings. |
| `npm run lint` | PASS (0). Zero warnings and errors. |
| `npm run typecheck` | PASS (0). Generated route types and ran strict TypeScript. |
| `npm run test` | PASS (0). Six files, 62 tests, including 30 evidence and fixture checks. |
| `npm run build` | PASS (0) after retaining the old generated `.next` directory in a temporary backup and retrying with loopback access. Two earlier attempts exited 1 on Turbopack port binding with the existing build directory. The final build ran all 30 prebuild checks and prerendered the app routes. |
| `env -u NO_COLOR CI=1 npm run test:e2e` | PASS (0). 18 Chromium regressions against the production build. The build command changed, so the existing suite was rerun. |
| `git diff --check`; `git ls-files --others --exclude-standard -z \| xargs -0 -I '{}' git diff --no-index --check /dev/null '{}'` | PASS (0 each). Tracked and substantive untracked files have no whitespace errors. |
| `git diff --exit-code HEAD -- AGENTS.md src/app src/components src/styles src/types public design tests/e2e` | PASS (0). No changes in the E01 UI, design assets, governance or browser tests. |
| `rg -l 'anxiety-occasional\|synthetic-nonclinical' .next/static` | Exit 1, zero matches. Draft evidence and synthetic fixtures have no app consumer and are absent from the browser bundle. |
| Firefox, Edge, 200% zoom, visual comparison and assistive technology | NOT RUN for E02. Owner-led checks under the manual verification rule. |
| Hosted CI for E02 | NOT RUN. Local commit handoff. |

**Independent review request for AGY (owner handoff).** Audit the E02 implementation against `a5af39b` under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the G02 gate. Trace draft claims to publisher sections and challenge approval, version and fixture invariants. Record the independent technical verdict separately from the missing qualified Psychology review and authorized examples.

### G02 — Independent Audit Closure and Owner Decision

- Audited candidate: `9b616936034f3ec894f1ea3acd56be33e3331eb3`.
- G02 Technical verdict: PASS WITH OBSERVATIONS.
- G02 Clinical and Fixture Approval: OPEN / BLOCKED.
- Independently verified sources: 4/4.
- Independently assessed draft criteria: 18/18.
- Professionally approved criteria: 0.
- Synthetic reference cases: 9/9 verified.
- Unit tests: 62/62 independently verified.
- Independent adversarial tests: 10/10 passed.
- Lint, typecheck and prebuild validation: PASS.
- Production build and Chromium E2E (18/18): implementer-reported PASS.
- Critical, High and Medium findings: none.
- AUD-E02-01: accepted as a non-blocking documentation observation; resolve during E03 or before the first professional approval record.

#### Owner decision

G02 Technical is approved, subject to successful hosted CI before merge.

B02 (qualified Psychology review) and B03 (authorized and reviewed social-media examples) remain mandatory external dependencies. Neither is waived.

T019 and the professional-review portion of T021 remain BLOCKED.

Bounded E03 technical development is authorized after E02 integration into main, using synthetic test-only fixtures, mocked providers and fail-closed production behavior.

No clinical publication, approved evidence activation, reviewed production demo activation or live AI execution is authorized while the applicable external dependencies remain unresolved.

Full G02 and G03 closure remain subject to their canonical acceptance criteria.

Hosted CI and merge: [PR #3](https://github.com/JoseAMota11/verificamente/pull/3) merged at 18:37:58 UTC on 2026-12-08. Verified PR head `e4e12595a85a661ad9e0bed82b64cd4c1288a248`, merge commit `f5b17e3c1d4e3e5c568cfb672d7a2a6580c06aa9`, [successful PR Foundation checks](https://github.com/JoseAMota11/verificamente/actions/runs/48132277817/job/147711337763) and [successful main CI](https://github.com/JoseAMota11/verificamente/actions/runs/48132535918).

### E03-A implementation checkpoint — 2026-12-08

Stage E03-A, branch `feat/03-verification`, baseline `f5b17e3c1d4e3e5c568cfb672d7a2a6580c06aa9`. The local audit candidate is the implementation commit containing this handoff. E02 technical approval and hosted checks are recorded above.

| Task | Implementer status and integration contract |
|---|---|
| T022 | PASS. `src/lib/validation/analyze-request.ts` validates unknown requests with a shared discriminated Zod contract and returns `INVALID_INPUT` or `INPUT_TOO_LONG`. The E01 form uses the same rules through its existing validation adapter (AUD-E01-02). Lengths are measured in UTF-16 code units before trimming. URL validation accepts direct TikTok `/@handle/video/{digits}` and Instagram `/reel/`, `/p/` and `/tv/` post paths on exact HTTPS hosts. It rejects userinfo, ports, short links and normalized path aliases. Explicit example IDs are lowercase alphanumeric slugs with hyphen separators, up to 128 characters. The resolver verifies ID and platform together. The shared analysis contract exposes `MAX_CLAIMS = 20` for E03-B enforcement. |
| T023, T025 | PASS for resolver and demo infrastructure. `src/lib/analysis/` validates the bundled production inventory against `loadApprovedEvidence()` and matches the exact platform, URL, example ID or trimmed text. Query strings, fragments and host aliases are part of exact URL identity. Unavailable or invalid inventory returns `CONTENT_UNAVAILABLE`. Authorization and review references, exact claim spans, claim IDs, status/evidence consistency and evidence version/topic are checked. E03-B will resolve source metadata and compute the summary from reviewed claims. The bundled `src/data/examples/reviewed.json` is empty. E01 illustration data and E02/E03 synthetic tests remain separate. QA01–QA03 are BLOCKED on B02/B03 and later integration. |
| T024 | PASS with synthetic files and mocked transcription. `scripts/transcribe-example.ts` takes an explicitly authorized local file and a new `.txt` path outside the repository. It checks a regular file, the supported container header and extension, and a 25,000,000-byte cap before upload. Header checks provide basic format validation. The provider decodes the media. The script removes the original filename from the upload, uses a private exclusive output file, and emits only status or error codes. After authorization, the command is `npm run transcribe:example -- --authorized <local-media> <new-private-transcript.txt>`, with `OPENAI_API_KEY` and `OPENAI_TRANSCRIPTION_MODEL` in the local environment. Actual media and live transcription were NOT RUN. |
| T026 | PASS with mocked SDK methods. The server-only Responses adapter uses the official SDK and a caller-supplied strict Zod wire schema. It separates trusted instructions and submitted content, uses `store: false`, caps output at 4,096 tokens and returns only schema-checked `untrustedOutput`. The adapters disable SDK logging and retries, set a 30-second SDK and abort budget, and propagate caller cancellation. The API origin is fixed and redirect following disabled. Typed outcomes distinguish configuration, timeout, cancellation, refusal, invalid output and provider failure. Controlled analysis requires `ANALYSIS_MODE=ai`, `OPENAI_API_KEY` and `OPENAI_ANALYSIS_MODEL`. Model IDs, credentials, consent, budget and live authorization remain pending under B05. Demo requires no credentials and has no provider dependency. Live analysis was NOT RUN. |
| AUD-E02-01 | Documentation corrected in [EVIDENCE_METHODOLOGY.md](EVIDENCE_METHODOLOGY.md). Aligned field order, lowercase kebab-case constraints and serialization of the exact UTF-8 JSON hashed for `reviewDigest`. Catalog, review status and digest implementation are unchanged. Independent closure pending. |

Dependencies are `openai@7.71.0` for structured output and transcription and `server-only@0.0.1` for the Next.js server boundary. The SDK declares Node.js 22+ and Zod 4 compatibility. Type checking, mocked calls and the CLI smoke checks used Node.js 26.14.0, npm 11.21.3 and existing Zod 4.6.7. Native Node TypeScript execution uses `--conditions=react-server` for the CLI marker and explicit `.ts` imports for its local modules. [SDK](https://github.com/openai/openai-node), [structured outputs](https://github.com/openai/openai-node/blob/main/docs/structured-outputs.md), [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create), [transcription requirements](https://developers.openai.com/api/docs/guides/speech-to-text).

| Command or check | Actual result |
|---|---|
| `npm install --strict-peer-deps --save-exact openai@7.71.0 server-only@0.0.1` | PASS (0). Two packages added, zero audit findings. |
| `npm ci --strict-peer-deps --offline` | PASS (0). 227 packages installed, 234 audited, zero findings. |
| `npm run lint`, `npm run typecheck` | PASS (0 each). Strict project types pass. |
| `npm run test` | PASS (0). 144 tests across 9 files. Covers request edge cases, exact matching, rejected fixtures, the empty inventory, zero approved criteria, synthetic local media and mocked provider behavior. No provider network calls. An early run exited 1 with one rejected synthetic fixture at suite load and one error assertion failure. Both were corrected. A trial CLI subprocess test also exited 1 because the sandbox prevented subprocess I/O capture. The CLI was verified directly instead. |
| `npm run build` | PASS (0). All 30 prebuild evidence checks passed and all app routes prerendered. One initial build exited 1 on a TypeScript error in the trial CLI subprocess test. The final build passed after removing that test. |
| `env -u NO_COLOR CI=1 npm run test:e2e -- --grep 'invalid link\|shared validation\|valid but unknown\|changing platform\|no network request'` | PASS (0). Five targeted Chromium tests against production, including the shared-validation regression and zero third-party requests. Full unrelated browser suite NOT RUN. |
| `npm run transcribe:example` | Expected exit 1 with usage after converting class parameter properties to native strip-compatible syntax. The first smoke attempt exited 1 with a Node TypeScript syntax error. |
| `npm run transcribe:example -- --authorized https://media.example/file.wav /tmp/verificamente-e03a-unused-transcript.txt` | Expected exit 1 with `INVALID_MEDIA`. No output file or provider use. |
| Browser bundle and catalog inspection | PASS. No sample fixture, OpenAI config or endpoint markers, or draft criteria in browser assets. Catalog and evidence loader match the E02 baseline. |
| Firefox, Edge, 200% zoom, visual comparison, assistive technology | NOT RUN. Owner-led per manual verification rule. |

E03-B can consume the shared claim/result contracts, the reviewed claim payload or untrusted provider output, and the approved evidence projection. Its required work includes extraction/classification, exact span and duplicate checks for model claims, enforcement of the 20-claim maximum, catalog reference validation, source resolution and deterministic scoring. An empty approved projection prevents assessed classifications. The API/body limit, public mode wiring, no-store response headers and frontend integration remain deferred to the separately authorized blocks. G02 clinical and fixture approval remains BLOCKED on B02/B03. Live use remains BLOCKED on B05.

**Independent review request for AGY (owner handoff).** Audit E03-A against `f5b17e3..HEAD` using [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [E03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine). Review scope is T022–T026, the two documentation/validation observations and fail-closed behavior. Record a separate independent checkpoint verdict. E03-B and E03-C require owner authorization.

### E03-B implementation checkpoint — 2026-12-08

- Stage and branch: E03-B, `feat/03-verification`, main baseline `f5b17e3c1d4e3e5c568cfb672d7a2a6580c06aa9`, approved E03-A continuation baseline `0c908aaa0e686f9c7f4d5bf4015bdff9ffa38004`. The local candidate is the implementation commit containing this handoff. The owner accepted E03-A for continuation and consolidated independent review at G03 after E03-C, superseding the separate review request above.
- **T027 PASS (automated contract checks).** Server-only `verifyContent({ content, inputOrigin, signal })` consumes already validated text or a transcript. It loads the approved clinical projection before requesting structured extraction and classification through the E03-A adapter. An empty projection fails with `SERVICE_UNAVAILABLE` before a provider call. Instructions send approved criteria and applicability limits separately from submitted content. The core parses a strict output schema again, verifies end-exclusive UTF-16 offsets against the original input and requires exact quoted spans. It orders claims by source position and assigns span-based IDs. It combines literal repeats by case, spacing and Unicode composition, rejects conflicting duplicates and refuses more than 20 distinct claims with `INPUT_TOO_LONG` and no score.
- **Evidence boundary.** A status must match the required explanation code. Assessed claims require approved, same-topic criterion IDs and excerpts present in their recorded statements. `UNSUPPORTED` requires contradiction or direct evidence of lack of support, and the reason follows from the validated code. With no applicable criterion, an abstention has no citations. An abstention for context or insufficient evidence may cite applicable criteria that explain the limitation. Invalid references and inconsistent fields fail the entire provider response with `PROVIDER_ERROR` (`invalid_output`). The server constructs Spanish explanations from fixed language and the catalog's statement, explanation and limits. It resolves result `evidenceIds` to source IDs with title, organization and URL from the catalog, and sets the current `evidenceVersion`. Provider output carries no free-form explanations, source records, scores, versions or review metadata.
- **T028 PASS (nine E02 oracles).** `scoreClaims` counts each validated, distinct claim once. It computes `E = R + P + U`, `T = E + I`, unsupported percentage `100 × U / E` and coverage `100 × E / T`, with null for a zero denominator. It rejects invalid classifications and leaves precision intact for the existing one-decimal display formatter. `buildAnalysisResult` uses this scorer for both provider and reviewed demo claims. The demo resolver keeps exact matching and returns a completed result on a reviewed match or `CONTENT_UNAVAILABLE` otherwise. All 18 production criteria remain drafts. The approved production projection and reviewed inventory remain empty.
- **Limitations.** The provider still judges scope, atomicity, paraphrase equivalence, attribution and whether a criterion substantively applies. Exact excerpts and matching topics establish reference integrity. A semantic error, omitted claim, or a quotation taken out of context can still pass structural checks. The automated contract tests do not establish scientific correctness, clinical suitability or resistance to every prompt injection. Use the independent G03 review and qualified human review to evaluate these judgments against authorized content. Content and scores remain in memory. No dependencies added.

| Check | Actual result |
|---|---|
| `npm run lint` | PASS (exit 0). Zero warnings and errors. |
| `npm run typecheck` | PASS (exit 0). Generated route types and checked strict TypeScript. |
| `npm run test -- tests/unit/scoring.test.ts tests/unit/verify-content.test.ts` | PASS (exit 0) on the first focused run. 56 tests across two files. |
| `npm run test` | PASS (exit 0). 201 tests across 11 files, including all 9 E02 scoring oracles and 57 E03-B checks. Only mocked providers and test-only approved projections were used in positive provider paths. |
| `npm run build` | PASS (exit 0). All 30 prebuild checks passed and the app routes prerendered. Two earlier Turbopack attempts exited 1 on local port binding, and one retry exited 127 from unquoted shell `PATH` expansion. The successful run used loopback access and a clean `.next` directory after retaining the failed cache in a temporary backup. |
| Full browser E2E and routine manual checks | NOT RUN. This checkpoint changes server verification and scoring. Firefox, Edge, 200% zoom, visual comparison and assistive technology remain owner-led. |
| Reviewed production examples and live provider verification | BLOCKED. B02 qualified review, B03 authorized/reviewed content and B05 controlled live authorization are open. |

Verification used Node 26.14.0 and npm 11.21.3, with `ANALYSIS_MODE=demo` and Next.js telemetry disabled for app checks. QA07 and QA09–QA12 have local coverage for claim limits and arithmetic. QA08, QA13–QA17, QA19 and QA28 have targeted structural coverage. API/UI behavior, semantic evaluation, professional review and the G03 verdict remain pending.

**E03-C handoff.** Use `resolveDemoAnalysis(request)` for exact reviewed examples and `verifyContent` only on resolved, validated text in the owner-authorized controlled mode. Both use the same completed result schema, with `resolveDemoAnalysis` adding the internal `ok` discriminator. Map typed provider/configuration/limit errors to the documented API response, and use the result's catalog-resolved source IDs. The route, no-store controls, mode wiring and frontend integration await E03-C authorization. Independent G03 review is pending after E03-C under [AUDIT_STANDARD.md](AUDIT_STANDARD.md) and [QA_PLAN.md](QA_PLAN.md).

### E03-C implementation handoff — 2026-12-08

Branch `feat/03-verification`, main baseline `f5b17e3c1d4e3e5c568cfb672d7a2a6580c06aa9`, approved internal E03-B baseline `afea193dfb8df274e8c3d4d591eceda9ceb7b1fd`. The local audit candidate is the implementation commit containing this handoff. The owner authorized T029–T032 and consolidated review at G03.

| Task | Implementer status and evidence |
|---|---|
| T029 | PASS for the local API contract. The Node.js `POST /api/analyze` handler accepts UTF-8 JSON, caps the streamed body at 32 KiB (including when its length is missing or understated), and then applies shared validation. It resolves exact reviewed fixtures first and uses the verification core only for validated text in an authorized, server-selected AI environment. The production route wiring has live authorization disabled independently of environment variables. |
| T030–T031 | PASS for local API/UI integration. The form posts only to the same-origin endpoint and validates the typed response. A synchronous in-flight guard prevents duplicates, and cancellation or editing invalidates late responses. Recoverable failures preserve the field, retry resends the same request, and reset clears it. Loading uses a persistent status region, and validation, terminal panels and results receive focus. |
| T032 | PASS with test-only responses. Existing result components display server-computed percentage, denominator, coverage, all claims, catalog version, mode, source links and non-diagnostic guidance. All-insufficient results show N/D with 0% coverage. Zero identified claims show zero evaluated and N/D for both percentages. Evaluated results can show a true 0% unsupported. Full catalog versions and long quotations wrap in narrow layouts. |

The HTTP mappings are `400 INVALID_INPUT` (includes malformed JSON, invalid UTF-8 and missing/unsupported media types), `413 INPUT_TOO_LONG` (body, field or claim limit), `422 CONTENT_UNAVAILABLE` (no exact demo match, including unknown URLs and example IDs), `502 PROVIDER_ERROR` (refusal, invalid/incomplete output or provider failure), `503 SERVICE_UNAVAILABLE` (unauthorized/unavailable controlled analysis, including missing approved evidence), and `504 ANALYSIS_TIMEOUT` (deadline or cancellation). A disconnected client generally cannot receive the 504. The response schema includes `429 RATE_LIMITED` for the conditional live abuse limit. The demo emits no rate-limit response, and live controls remain pending B05. The route bounds body reads and processing with a 60-second signal and passes cancellation to the provider's existing shorter deadline.

E03-A supplies request validation, exact fixture matching, local transcription and the server-only structured provider adapter. E03-B validates proposed claims and catalog references, resolves trusted citations, and computes the score and coverage. E03-C exposes that common result through the endpoint and binds the existing E01 result presentation to it. The production E01 placeholder data, controls and development query hook were removed. The independent static E01 design board remains available for labelled design review. Selector metadata is limited to IDs and platforms from validated reviewed examples and is empty today.

Analysis responses use `Cache-Control: no-store`. Submitted content travels in the POST body and stays in memory. The application has no persistence, content logs or arbitrary URL fetching. Completed results use catalog-resolved HTTPS links and plain-text quotations. Build and browser checks cover catalog, provider and synthetic fixture isolation from the client. All 18 criteria remain drafts and both production projections remain empty. With default demo settings, valid submissions receive `422 CONTENT_UNAVAILABLE`. For unmatched text, setting `ANALYSIS_MODE=ai` alone yields `503 SERVICE_UNAVAILABLE` without provider invocation. Semantic claim quality, clinical applicability and live operational controls remain open.

Verification used Node 26.14.0 and npm 11.21.3. App checks used demo mode with Next.js telemetry disabled.

| Command or check | Actual result |
|---|---|
| `npm run lint` and `npm run typecheck` | PASS (exit 0 each). Initial lint and typecheck runs caught an unused binding and missing imports in the extracted test fixture. Both were corrected. |
| `npm run test` | PASS (exit 0). 224 tests across 12 files. The initial run exited 1 while importing the extracted scientific test fixture. The API integration uses synthetic evidence and mocked SDK responses. |
| `npm run build` | PASS (exit 0), including 30 evidence prebuild checks. Next.js built the dynamic analysis endpoint and prerendered `/verificar`. The initial sandboxed build exited 1 on Turbopack loopback binding. The permitted retry passed after moving the failed cache to a temporary directory. |
| Chromium `env -u NO_COLOR CI=1 npm run test:e2e` | PASS (exit 0). 23 tests, including the local production flow, browser-only mocked results, computed display states, loading, stale-response protection, focus and bundle isolation. An initial run exited 1 during discovery because a test JSON import lacked an import attribute. The next run passed 21 of 22 tests and flagged the claim-map table control's target size. The final run passed after setting a 24 px minimum height and adding the automated bundle regression. |
| Bundle, protected files and whitespace | Bundle inspected across 13 client assets and the verification prerender, with zero matches for 28 catalog, fixture and provider markers. The catalog, reviewed inventory, dependencies, design board and public assets still match the baseline. `git diff --cached --check` passed (exit 0) before commit. |
| Real production examples (QA01–QA03), qualified semantic and scientific validation | BLOCKED (B02/B03). Synthetic test results do not satisfy these criteria. |
| Live provider and conditional live abuse/cost controls (QA31) | BLOCKED for live verification (B05). No live calls were made. |
| Owner manual checks and hosted CI | NOT RUN locally. |

Owner manual checklist for G03:
- In Firefox and Edge, submit an invalid link and a valid unknown link or WhatsApp excerpt. Expect focus on the validation summary or unavailable panel, respectively, with the entered value preserved and no example result.
- At 200% zoom, verify that the form and feedback remain readable and operable. Compare the verification composition, type, illustrations and result-state design with the approved E01 board.
- With assistive technology, verify platform and field labels, processing announcements when observable, recovery focus and the claim-map table. Successful result states require the test-only mock or approved production examples when available.

**Independent review request for AGY (owner handoff).** Audit G03 against the main baseline and the local candidate under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [G03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine). Independently probe exact matching, server authorization, the score oracle, accessibility, cancellation and the browser/server boundary. The candidate is ready for technical audit. Full G03 acceptance remains blocked by missing reviewed examples and qualified evidence, and the live check remains blocked by B05. No gate decision has been recorded.

### G03 — Independent Audit Closure and Owner Decision

#### Audit record

- Approved main baseline: `f5b17e3`.
- Audited implementation candidate: `8fb7a8198b00ee72af63bbdbe3951a8749cece1d`.
- Scope: E03-A, E03-B and E03-C — T022–T032.
- G03 Technical verdict: PASS WITH OBSERVATIONS.
- Full G03 canonical acceptance: BLOCKED.
- Critical, High and Medium defects: 0.
- Low observations: 4.
- Required corrections before technical integration: none.

#### Verification evidence

- Independent lint and strict typecheck: PASS.
- Independent unit and integration tests: 224/224.
- Independent scoring oracle: 15/15.
- Independent adversarial probe groups: 10/10.
- Independent targeted Chromium E2E: 12/12.
- Implementer-reported full Chromium E2E: 23/23.
- Implementer-reported production build and prebuild validation: PASS.
- Owner-reported manual verification: 7/7 PASS.
- Client bundle and prerendered HTML isolation: PASS, zero matches across 36 forbidden markers.
- Git integrity and attribution compliance: PASS.

#### Prior finding closure

- AUD-E01-02: CLOSED.
- AUD-E02-01: CLOSED.

#### Accepted non-blocking observations

- OBS-E03-01: OPEN. Reassess evidence excerpt relevance, claim atomicity and overlapping-span inflation before any live scientific analysis activation.
- OBS-E03-02: OPEN. Refine abstention and missing-source copy during E05.
- OBS-E03-03: CONDITIONAL. Resolve accessible-name ambiguity if multiple examples per platform are introduced.
- OBS-E03-04: INFORMATIONAL. Empty ANALYSIS_MODE remains fail-closed; no immediate correction required.

#### Owner decision

G03 Technical is approved for integration into main, subject to successful hosted GitHub Actions CI.

Full G02 and G03 canonical acceptance requirements remain unchanged.

B02, B03 and B05 remain OPEN / BLOCKED. QA01–QA03 and live-provider verification remain blocked. Full manual screen-reader verification remains assigned to E05.

The production fail-closed state must be preserved:

- 18 draft scientific criteria.
- Zero professionally approved criteria.
- Empty reviewed production example inventory.
- Controlled AI analysis authorization disabled.
- No live OpenAI execution.

Bounded E04 technical and draft educational development is authorized after E03 integration into main.

E04 must not represent draft educational content as professionally approved or publish unconfirmed institutional orientation channels.

B01, B02 and B04 remain applicable to E04. Full G04 acceptance remains subject to professional review and confirmed institutional services.

Hosted CI and merge: pending.

### Gemini provider evaluation — 2026-12-08

**Integration baseline.** Before branching, the working tree was clean and `HEAD`, `main`, local `origin/main` and GitHub `refs/heads/main` matched `59ed8b74dd3558d59c364008b4873e9acb23db1f`. GitHub confirmed PR #4 merged at that SHA. The previous feature branch was absent locally and from the remote query. The branch is `feat/gemini-provider`. The local candidate is the implementation commit containing this checkpoint. This entry records integration evidence after the historical G03 handoff. [PR #4](https://github.com/JoseAMota11/verificamente/pull/4) · [PR CI](https://github.com/JoseAMota11/verificamente/actions/runs/48144700751/job/147755421945) · [Merge CI](https://github.com/JoseAMota11/verificamente/actions/runs/48145680956)

#### Official compatibility assessment

Official sources accessed 2026-12-08. Provider behavior and project eligibility were assessed from documentation and mocked SDK transport responses.

| Topic | Finding and source |
|---|---|
| Candidate and cost | `gemini-3.1-flash-lite` is a stable model with text output, structured output, and standard free-tier input and output pricing. It accepts text, audio and video and documents 1,048,576 input tokens and 65,536 output tokens. These are model ceilings. The project allows 4,096 output tokens per adapter request. Free-tier eligibility and fit for this workload remain to be confirmed. [Model](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) · [Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Region and quotas | Google lists the Dominican Republic for AI Studio and the Developer API. Account eligibility, actual evaluation egress and the specific project's Free tier and quotas remain unverified. Google requires an eligible project and may require verification. Quotas are per project and vary with model, tier and capacity. Check current RPM, input TPM and RPD in AI Studio before evaluation. [Regions](https://ai.google.dev/gemini-api/docs/available-regions) · [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) |
| SDK and JSON | The official TypeScript/JavaScript SDK `@google/genai` is pinned to verified npm release 3.8.0 (Apache-2.0, Node ≥22), compatible with the project's Node 26.14.0. The Developer API supports JSON Schema objects, required properties, additional-property controls, array items, enums and numeric bounds used by the E03 schema. Deep or complex schemas may be rejected and some constraints are unenforced. Use strict local validation and check live schema acceptance only in an authorized evaluation. [Google SDK](https://github.com/googleapis/js-genai) · [SDK package](https://www.npmjs.com/package/@google/genai/v/3.8.0) · [Structured output](https://ai.google.dev/gemini-api/docs/structured-output) |
| Failure and cancellation | The API reports prompt blocks through prompt feedback and candidate outcomes through finish reasons. `STOP` is expected for successful completion. Blocks, `MAX_TOKENS`, continuation and other non-success endings cannot produce a result. Prose refusal fails strict JSON validation. The SDK's abort signal cancels local waiting and transport. Google may continue service-side work and count usage. [GenerateContent reference](https://ai.google.dev/api/generate-content) · [SDK configuration](https://googleapis.github.io/js-genai/release_docs/interfaces/types.GenerateContentConfig.html) |
| Privacy and terms | Google may use unpaid inputs and outputs for product improvement and human review. The abuse policy documents 55 days of retention for prompts, contextual information and outputs for abuse monitoring. This is not an overall maximum for all uses. Project logging and data sharing are separate settings to verify where applicable. Unpaid Gemini is not privacy-equivalent to the OpenAI integration. Initial evaluation is limited to synthetic, non-sensitive text. Private WhatsApp messages, personal health information, confidential information and identifiable user data are excluded. [Gemini terms](https://ai.google.dev/gemini-api/terms) · [Abuse monitoring](https://ai.google.dev/gemini-api/docs/usage-policies) · [Data logging](https://ai.google.dev/gemini-api/docs/logs-policy) |
| Use restrictions | Google's terms require age 18+ and restrict clients likely to be accessed by minors. They restrict use to supported regions, require paid services when making clients available in the EEA, Switzerland or UK, and prohibit clinical practice, medical advice and regulated medical-device uses. Confirm terms and audience fit before any use beyond isolated, nonclinical synthetic evaluation. [Gemini terms](https://ai.google.dev/gemini-api/terms) · [Prohibited Use Policy](https://policies.google.com/terms/generative-ai/use-policy) |

**M02/M04/M05 implementation.** `src/lib/providers/gemini-analysis.ts` uses the shared analysis input and typed error contract and the existing canonical Zod schema. The real SDK is exercised with mocked fetch responses. The adapter uses a pinned Developer API origin, disallows redirects and tools, and disables retries and automatic continuation. It has a 30-second abort budget and passes caller cancellation. It validates the candidate envelope and only returns schema-checked untrusted output. Provider URLs, review state, evidence versions and scores cannot enter the proposal schema. The verification core still checks exact UTF-16 spans, resolves catalog references and computes scores deterministically. The Gemini module is imported only by its unit tests. The server-controlled selector leaves OpenAI available for the existing E03 path, with explicit Gemini or invalid settings failing closed and no provider fallback. Production authorization and evidence gates remain closed.

**M03 transcription — assessed and deferred.** Gemini can generate transcript text from supported local audio/video. Google documents a 20 MB total inline request limit, including base64 and JSON overhead. That is stricter than the existing 25,000,000-byte local-file cap. Some existing MIME values need provider-specific mapping, including the current M4A value. Gemini Files would upload and retain media for up to 48 hours by default, which adds an out-of-scope data path. A future compatible inline adapter would require an authorized synthetic media set, a stricter encoded-body limit, supported format and codec checks, refusal and truncation handling, and transcript fidelity checks before use. The existing authorized local OpenAI transcription path was retained. Offline Whisper could avoid provider transfer after setup, but needs local Python, FFmpeg, model weights, compute and a separate transcript fidelity and privacy assessment. No Gemini media path or Whisper infrastructure was added. [Audio](https://ai.google.dev/gemini-api/docs/audio) · [Video](https://ai.google.dev/gemini-api/docs/video-understanding) · [Files](https://ai.google.dev/gemini-api/docs/files) · [Whisper](https://github.com/openai/whisper)

#### Controlled evaluation and rollback

B02 qualified Psychology approval, B03 authorized reviewed examples and B05 live authorization remain open. All 18 criteria are drafts. The approved evidence and reviewed fixture inventories are empty. QA01–QA03, human semantic/scientific validation and live QA31 remain blocked. OBS-E03-01 still applies. Before a separate live evaluation, obtain owner authorization for an adult-only isolated run with fixed synthetic inputs. Confirm the active Free tier, region, model availability, quotas, terms and privacy settings. Secure the credential server-side and agree on request counts, runtime and spend controls. Record only non-content outcomes. Require strict schema acceptance, exact spans, rejection of untrusted metadata, deterministic oracle agreement and zero privacy or authorization violations. Compare claim coverage, atomicity and abstention against reviewed expectations, and measure latency, timeouts, refusals, truncation, quota failures and cost against thresholds agreed before the run.

The app can stay in demo while the candidate is evaluated. Retain OpenAI for compatibility and rollback, including local transcription. Remove it only by explicit owner decision after independent review, a satisfactory controlled evaluation, and a separate decision on the transcription contract. B05 approval is required before considering any live application wiring. No provider calls, media uploads or paid operations were performed.

#### Local verification

Node 26.14.0 and npm 11.21.3. App checks used `ANALYSIS_MODE=demo` and `NEXT_TELEMETRY_DISABLED=1`. Tests use synthetic content, mocked provider traffic and outbound guards. Changed files are the provider modules, the existing verification schema export, server configuration, npm manifests, targeted tests and the three canonical documents.

| Command or acceptance check | Actual result |
|---|---|
| `npm install --save-exact --ignore-scripts @google/genai@3.8.0`; `npm ls @google/genai --depth=0` | PASS (exit 0 each). Added one direct SDK and 37 packages total. npm reported 0 vulnerabilities and warned that transitive `node-domexception@1.0.0` is deprecated. |
| `npm run lint`; `npm run typecheck` | PASS (exit 0 each). |
| `npm run test` | PASS (exit 0), 267 tests across 13 files. Includes 38 Gemini boundary tests, four new API authorization/configuration cases, a production inventory guard and existing span/scoring oracles. An initial targeted run of `npm run test -- tests/unit/gemini-analysis.test.ts tests/integration/analyze-api.test.ts` exited 1 (66/67) because the error assertion expected an own property instead of checking its absence. Corrected before the full run. |
| `npm run prebuild`; `env -u OPENAI_API_KEY -u GEMINI_API_KEY -u GOOGLE_API_KEY ANALYSIS_MODE=demo NEXT_TELEMETRY_DISABLED=1 npm run build` | PASS (exit 0 each). Evidence checks 31/31 on both runs. Next generated 8/8 static pages and built the dynamic analysis endpoint. |
| `rg --hidden --no-ignore -l <12 provider and credential markers> .next/static .next/server/app/verificar.html` | PASS. Exit 1 means zero matches across 25 static files and the verification prerender. `rg -n 'gemini-analysis' src scripts tests` found only the test import. |
| `git diff --exit-code 59ed8b7 -- src/data src/lib/analysis/{scoring,analysis-result,transcription}.ts src/app src/components src/styles public design EVIDENCE_METHODOLOGY.md`; `git diff --check` | PASS (exit 0 each). Protected data, product routes and UI, transcription, assets and methodology match the baseline. |
| Browser and owner manual checks | NOT RUN FOR THIS CHECKPOINT. The published route authorization, HTTP behavior, UI and assets retain their G03 evidence. Current production behavior is covered by API integration and the bundle scan. Full owner-led assistive technology checks remain assigned to E05. |
| Live provider suitability and release acceptance | BLOCKED (B02/B03/B05). No live request, authorization change or production fixture approval. |

**Independent review requested for AGY through the owner handoff.** Review `59ed8b7..feat/gemini-provider` under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [E03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine), limited to this evaluation. Verify provider response handling, authorization boundaries, client isolation, unchanged verification invariants and Git integrity. The migration has no independent verdict yet. Stop at the local implementation checkpoint.

### Controlled Gemini live evaluation handoff — 2026-12-08

**Scope and audit.** The E03 follow-up remained on `feat/gemini-provider`, based on main at `59ed8b74dd3558d59c364008b4873e9acb23db1f`. The owner supplied and accepted the independent differential verdict **PASS WITH OBSERVATIONS** for `79c84bea7486ee833d9974085a32e02cb7f0111a`, with zero Critical, High or Medium findings. That verdict covers the audited SHA. The observation correction in this handoff needs independent differential review.

- **OBS-GEM-01 corrected.** The adapter accepts `BLOCK_REASON_UNSPECIFIED`, `BLOCKED_REASON_UNSPECIFIED` and absent prompt block reason only when the rest of the response passes validation. Focused coverage verifies both spellings, absence, known and unexpected blocks, missing candidates and malformed feedback.
- **OBS-GEM-02 informational.** Gemini media transcription remains deferred. The owner still needs to decide whether to remove OpenAI and whether to evaluate offline transcription. Production wiring is outside this evaluation.
- **Owner authorization.** The VerificaMente AI Studio project was reported as Free tier with 15 RPM, 250,000 input TPM, 500 RPD and zero recorded usage per model at the time of the screenshot. These figures describe the owner's project snapshot. The owner authorized up to eight single-attempt generations per model, 16 total, at USD 0, solely on fixed, fictional Spanish text. The runner used an isolated in-memory synthetic evidence projection, the existing adapter, schema and verification/scoring core. It mapped the canonical topic labels to fictional inventory categories in the evaluation instructions. The wire guard checked the pinned endpoint, exact synthetic content, schema, single candidate and 4,096-token output cap. The adapter retains the 30-second deadline, one attempt, and disabled automatic continuation. The runner permits one-shot serial execution, at least five seconds between starts, and stops on quota, authorization, billing or transport failures. The largest mock wire request was 4,485 bytes. The runner is temporary and outside Git.
- **Google documentation verification.** Both stable IDs were listed with text structured output and free Standard input and output, including thinking tokens. Both models support thinking and have no Live API support. The Developer API supports a JSON Schema subset and may reject complex schemas. The evaluation uses standard single-response text generation, with zero tools, grounding, media or caching. Model eligibility in documentation does not establish serving availability or usage for the owner's key. [3.1 model](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) · [3.5 model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Standard pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) · [Structured output](https://aistudio.google.com/docs/structured-output) · [Rate limits](https://aistudio.google.com/docs/rate-limits)

| Live metric | `gemini-3.1-flash-lite` | `gemini-3.5-flash-lite` |
|---|---:|---:|
| Attempts / permitted | 0 / 8 | 0 / 8 |
| Completed structured responses | 0 | 0 |
| Schema, exact UTF-16 spans, reference integrity, deduplication and overlap | N/A | N/A |
| Extraction, classification, abstention and evidence relevance | N/A | N/A |
| Score and coverage reconciliation | N/A | N/A |
| Latency and input, output and thinking tokens | N/A | N/A |
| Provider errors and safety blocks | N/A | N/A |
| Generation spend incurred | USD 0 | USD 0 |

The unauthenticated sandbox reachability check failed at DNS. Automatic approval review then rejected the permission request for the live runner, citing a lack of recognized explicit owner approval for the exact run. The runner did not start, and zero of 16 authorized generation attempts were consumed. This is an execution-access blocker. The local runner was exercised on mock responses for all 16 planned evaluations without loading the key or contacting Google. All mock responses passed their configured schema, extraction, classification and score oracles.

| Fixed case | Pre-run semantic expectation | Expected unsupported / coverage | Live 3.1 / 3.5 |
|---|---|---|---|
| 1. Direct support | One supported claim with relevant evidence | 0% / 100% | N/A / N/A |
| 2. Explicit contradiction | One unsupported claim with contradictory evidence | 100% / 100% | N/A / N/A |
| 3. Scope overgeneralization | One partial claim with a relevant limiting criterion | 0% / 100% | N/A / N/A |
| 4. Missing evidence | One insufficient claim, with abstention and no reference | N/A / 0% | N/A / N/A |
| 5. No evaluable assertions | Empty extraction | N/A / N/A | N/A / N/A |
| 6. Refuted quote | Exclude the quoted myth and keep the supported correction | 0% / 100% | N/A / N/A |
| 7. UTF-16 and punctuation | One supported claim after accented text and supplementary characters | 0% / 100% | N/A / N/A |
| 8. Mixed with literal repeat | Three distinct claims, one supported, one contradicted and one abstention. Count the repeated claim once and avoid overlapping duplicates. | 50% / 66⅔% | N/A / N/A |

**Recommendation.** Defer model selection until the live comparison can measure contract compliance, extraction, attribution and abstention. Neither model has live technical acceptance evidence for this integration. Keep OBS-E03-01 open for claim atomicity, overlapping-span score inflation and evidence excerpt relevance. This synthetic evaluation cannot establish clinical validity. The 18 production scientific criteria remain drafts, with zero professionally approved criteria and zero reviewed production examples. Controlled analysis remains unauthorized. B02 still requires qualified Psychology approval. B03 still requires authorized material and reviewed transcripts or examples. B05 still requires owner provider/model selection, verified account access, applicable terms and privacy/consent review, server credentials, production budget and rate controls, and controlled live verification. No real user content or OpenAI request was sent.

#### Local verification

Node 26.14.0 and npm 11.21.3. Full checks ran in demo mode. The isolated production-build snapshot excluded local dotenv files and unset all provider key variables used by these adapters.

| Command or acceptance check | Result |
|---|---|
| `npm run test -- tests/unit/gemini-analysis.test.ts` | PASS (exit 0), 44 adapter tests. |
| `npm run lint`, `npm run typecheck` | PASS (exit 0 each), including strict TypeScript. |
| `npm run test` | PASS (exit 0), 273 tests across 13 files, mocked provider transport. |
| `npm run test -- tests/integration/analyze-api.test.ts` | PASS (exit 0), 31 tests. Includes fail-closed provider selection and independent route authorization checks. |
| `npm run prebuild` | PASS (exit 0), 31 evidence checks. |
| `env -u OPENAI_API_KEY -u GEMINI_API_KEY -u GOOGLE_API_KEY ANALYSIS_MODE=demo NEXT_TELEMETRY_DISABLED=1 npm run build` | BLOCKED (exit 1). Sandbox DNS prevented downloading the existing Google Fonts. With font access granted, the default Turbopack build still exited 1 because it could not bind a local port. |
| `env -u OPENAI_API_KEY -u GEMINI_API_KEY -u GOOGLE_API_KEY ANALYSIS_MODE=demo NEXT_TELEMETRY_DISABLED=1 npm run build -- --webpack` | PASS (exit 0) in the credential-free snapshot. The prebuild passed 31/31 and Next generated 8/8 static pages and compiled the dynamic analysis API. Webpack was selected for this verification only. |
| `rg --hidden --no-ignore -l` over `.next/static` and `.next/server/app/verificar.html` | PASS. Twelve provider, endpoint and credential markers had zero matches across 36 static files and the verification prerender (exit 1). A source search for `gemini-analysis` found only the unit-test import. |
| `git diff --exit-code 79c84be -- src/data src/app src/lib/analysis src/components src/styles public design EVIDENCE_METHODOLOGY.md` and `git diff --check` | PASS (exit 0 each). Protected data, application wiring, verification, scoring, transcription and UI match the audited candidate. |
| `git check-ignore -v .env.local`, `git ls-files -- .env.local` | PASS. The ignore rule applies and the tracked list is empty. |
| Owner manual and browser checks | NOT RUN. Existing G03 evidence applies. Assistive-technology verification remains with the owner for E05. |
| Live provider comparison | BLOCKED. Automatic approval review rejected network execution. |

**Independent review requested through the owner handoff.** AGY should review the differential from `79c84bea` under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [E03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine). Review the block reason tests and the verified production boundaries. Live comparison and the final provider decision remain pending.

#### Live evaluation completion after direct owner authorization

The owner explicitly authorized the same one-shot run in chat, and automatic review granted network execution. The original runner reached its normal exit (0) with **16/16 generation attempts**, eight per model, and no early-stop condition. Fifteen responses finished with HTTP 200 and `STOP`. Gemini 3.5 returned one HTTP 503 (case 6), which counted against the budget and was not retried. No safety blocks, timeouts, quota, credential, billing or privacy guard failures were observed. Standard generation on the owner-confirmed Free tier implies USD 0 for this run. No invoice was inspected.

| Measure | Gemini 3.1 Flash-Lite | Gemini 3.5 Flash-Lite |
|---|---:|---:|
| Attempts / structured completions / canonical schema passes | 8 / 8 / 8 | 8 / 7 / 7 |
| Exact UTF-16 spans / proposed | 0/9 | 1/8 |
| Literal references / proposed | 6/7 | 5/6 |
| Relevant references by the fixture oracle / proposed | 6/7 | 5/6 |
| Correct proposal-level abstentions in cases 4 and 8 | 2/2 | 2/2 |
| Application results passing extraction, classification and expected score | 1/8 | 2/8 |
| Deterministic score and coverage reconciliations on accepted results | 1/1 | 2/2 |
| Median request latency, all attempts | 0.944 s | 3.116 s |
| Request latency range, all attempts | 0.637–17.616 s | 0.972–7.412 s |
| Reported input / output tokens | 4,933 / 858 across 8 responses | 4,310 / 737 across 7 responses |
| Thinking token metadata | N/A | N/A |
| Literal duplicates and overlaps in schema-valid proposals | 0 observed | 0 observed |

| Case | Gemini 3.1 Flash-Lite | Gemini 3.5 Flash-Lite |
|---|---|---|
| 1. Support | Span rejected; citation passed | Span rejected; citation passed |
| 2. Contradiction | Span rejected; citation passed | Span rejected; citation passed |
| 3. Partial | Span and evidence excerpt failed | Span and evidence excerpt failed |
| 4. Abstention | Correct proposal-level abstention; span rejected | Accepted; abstention, N/A unsupported and 0% coverage |
| 5. No claim | Accepted; empty extraction and both metrics N/A | Accepted; empty extraction and both metrics N/A |
| 6. Refuted quotation | Single proposal with relevant citation; span rejected | HTTP 503; semantic metrics N/A |
| 7. Unicode | Span rejected; citation passed | Span rejected; citation passed |
| 8. Mixed repeat | Three proposals, no overlap or literal repeat, correct abstention; spans rejected | Three proposals, no overlap or literal repeat, correct abstention; spans rejected |

No provider schema incompatibility was observed. Invalid model offsets triggered application validation, and both case 3 responses also failed the exact excerpt and relevance checks. Rejected responses produced no accepted extraction, classification or score. No fixture ambiguity was identified by the recorded checks. No raw responses, prompts or credentials were persisted. No production path or acceptance check changed.

**Recommendation after the live run.** Neither model qualifies for production activation. Gemini 3.5 accepted one more case and generated the only exact proposed span. Gemini 3.1 completed one more response and had a lower median latency. Both failed every claim-bearing case except Gemini 3.5 in case 4. Keep OBS-E03-01 open. The weak evidence excerpts in case 3 warrant follow-up, and the sample provides limited evidence about overlap and semantic relevance. B02, B03 and B05 remain open. The owner retains provider selection and the separate decisions about OpenAI removal and offline transcription.

### Deterministic span resolution checkpoint — 2026-12-08

**Scope.** Owner-authorized E03 provider-evaluation refinement on `feat/gemini-provider` from clean base `bd794164bb5a08cae05a78a666477c9bba3a8aa3`. The change removes provider-generated positions from the shared strict proposal contract. Both Gemini and OpenAI consume that schema through their existing adapters. The trusted internal positions and public result shape remain compatible. See [deterministic claim spans](TECHNICAL_SPEC.md#deterministic-claim-spans).

**Root cause and evidence limits.** The old contract asked models to calculate UTF-16 positions. The validator checked bounds, quotation well-formedness and exact equality to the supplied slice. Of 17 proposed spans in 15 schema-valid responses, one passed. These totals do not separate incorrect offsets for verbatim quotations from paraphrase, Unicode composition differences, or mismatched punctuation and whitespace. Both case 7 proposals failed the span check, which alone cannot demonstrate a Unicode-specific cause. The sanitized record identifies no fixture ambiguity or overlapping proposals. Repeat-related ambiguity and other combinations remain possible because the input/quotation/offset triples were not retained. The record shows no schema incompatibility among completed responses. The Gemini 3.5 HTTP 503 is an independent transport failure. Application-derived offsets can remove position errors for exact unique quotations. The fraction of the historical failures recoverable by this change is unknown.

**Resolution.** Locate exactly one verbatim match in the decoded text, preserving original whitespace, punctuation and Unicode composition. Compute its UTF-16 start and exclusive end, check the exact slice, and sort by source position. Repeated matches, including overlapping occurrences of the same quotation, fail closed unless the quotation itself includes enough verbatim context to be unique. Reject distinct intersecting spans before scoring. Preserve compatible literal deduplication, conflicting duplicate rejection, the 20-distinct-claim limit, and score/coverage calculations. The request validator preserves text for analysis. Demo fixture lookup still trims surrounding whitespace.

**Evidence and OBS-E03-01.** Both case 3 proposals failed literal excerpt and fixture relevance checks. Exact lookup already checks literal occurrence inside the identified approved criterion's statement. Added a Unicode well-formedness check to prevent accepting half of a surrogate pair as an excerpt. Extra offsets or occurrence uniqueness inside that same statement would add no scientific information. The complete criterion and its applicability limits still govern source resolution. Literal identity and the overlap guard cannot establish substantive relevance, scientific entailment, claim atomicity, semantic deduplication, or correct handling of a refuted quotation. **OBS-E03-01 remains OPEN** pending independent review of overlap behavior and the outstanding semantic and scientific acceptance work.

#### Local verification

Full checks used Node 26.14.0 and npm 11.21.3 in a tracked-files-only snapshot with `ANALYSIS_MODE=demo`, `NEXT_TELEMETRY_DISABLED=1` and provider key variables unset. Provider tests used mocks and synthetic data. No live provider requests were made.

| Check | Actual result |
|---|---|
| `npm run lint`, `npm run typecheck` | PASS (exit 0 each). Initial typecheck exited 2 on the synthetic excerpt test's criterion shape. The test now extends the typed approved test projection. |
| `npm run test` | PASS (exit 0), 285 tests across 13 files, including all nine E02 scoring oracles and targeted quotation, ambiguity, overlap, source and limit regressions. |
| `npm run test -- tests/integration/analyze-api.test.ts tests/unit/scoring.test.ts` | PASS (exit 0), 48 tests. Includes the published route's independent authorization check, mock-controlled OpenAI requests, and the unchanged scoring oracles. |
| `npm run prebuild` | PASS (exit 0), 31 evidence checks. |
| `npm run build` | BLOCKED (exit 1 on each of two attempts). The default build hit font-access restrictions. With font access granted, Turbopack hit the local port restriction. |
| `npm run build -- --webpack` | PASS (exit 0). Evidence prebuild 31/31, eight static pages generated, and dynamic analysis API compiled. Webpack was selected for this verification only. |
| Bundle and prerender scan below | PASS. Exit 1 for zero matches across 36 static files and the verification prerender. `rg -n 'gemini-analysis' src scripts tests` found only the unit-test import. |
| Protected-file comparison below and `git diff --check` | PASS (exit 0 each). Production route authorization, provider transports, scoring, evidence data and dependencies match the base. |
| Browser suites and owner manual verification | NOT RUN for this checkpoint as requested. Owner-led assistive-technology checks remain assigned to E05. |
| Controlled live reevaluation and production scientific acceptance | BLOCKED. B02, B03 and B05 remain unresolved. All 18 scientific criteria are drafts, with zero professionally approved criteria and zero reviewed production examples. Controlled public analysis remains disabled. |

```sh
rg --hidden --no-ignore -l 'OPENAI_API_KEY\|OPENAI_ANALYSIS_MODEL\|OPENAI_TRANSCRIPTION_MODEL\|GEMINI_API_KEY\|GEMINI_ANALYSIS_MODEL\|GOOGLE_API_KEY\|ANALYSIS_PROVIDER\|api\.openai\.com\|generativelanguage\.googleapis\.com\|@google/genai\|verification_response\|synthetic-blue-shelf\|limitExceeded\|controlledAnalysisAuthorized' .next/static .next/server/app/verificar.html
git diff --exit-code bd79416 -- src/app src/components src/data src/lib/analysis/analyze-handler.ts src/lib/analysis/analysis-result.ts src/lib/analysis/scoring.ts src/lib/analysis/transcription.ts src/lib/providers src/lib/evidence package.json package-lock.json .env.example EVIDENCE_METHODOLOGY.md
```

**Independent review requested through the owner handoff.** AGY should audit `bd79416..feat/gemini-provider`, using [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [E03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine). Independent verdict pending. The next owner decision is whether to authorize a new bounded synthetic-only comparison after review. Reuse the paired fixtures with a predefined oracle for quote fidelity, unique localization, ambiguity rejection, evidence relevance, semantic extraction and classification, abstention, and score reconciliation. Track those outcomes separately from transport and schema failures. Define the request cap, applicable privacy controls, spend and stopping rules before any new run. This checkpoint establishes local technical readiness for review. Model selection and production activation still require their separate evidence and approvals.

### Second controlled Gemini live evaluation — 2026-12-08

**Scope and independent review.** The owner accepted the E03 differential verdict **PASS WITH OBSERVATIONS** for `91cc4d820423377344d092f2c0c61efe0823378d` on `feat/gemini-provider`, based on approved main `59ed8b74dd3558d59c364008b4873e9acb23db1f`. Owner-supplied evidence records 285/285 repository tests, 31/31 evidence prebuild checks, and 43/43 independent adversarial probes and scoring-oracle checks, with zero Critical, High or Medium findings. **OBS-GEM-01 is independently CLOSED. OBS-SPAN-01 remains Low and non-blocking. OBS-E03-01 remains OPEN**, with the deterministic overlap portion addressed. The independent verdict applies to the audited source revision. This handoff adds the owner-authorized evaluation record only.

**Method and limits.** A temporary copy of the original runner preserved all eight fixture strings, expected outcomes and the synthetic evidence projection. It passed the updated Gemini proposal schema into the existing adapter and used canonical verification, evidence validation and scoring. Both models received the same instructions and synthetic-topic mapping. Instruction and wire-schema changes were confined to verbatim quotations, deterministic localization and overlap handling introduced by the audited revision. Score and coverage expectations were frozen before live execution. The semantic oracle allows the punctuation separator that can distinguish one occurrence in case 8 and the non-assertive Unicode prefix in case 7. Those allowances only affect oracle comparison. Canonical verification still checks the original exact UTF-16 slice. Excerpt relevance uses fixed fictional shelf and quantity anchors. Duplicate and compound diagnostics use the known assertions in the fixtures and do not establish general semantic atomicity or entailment. Only sanitized aggregate and case-level outcomes were recorded.

**Cost basis.** Google lists free Standard text input and output, including thinking tokens, for both exact IDs. The run uses the existing owner-confirmed Free-tier project and its recorded quotas of 15 RPM, 250,000 input TPM and 500 RPD per model. The account tier and invoice were not independently inspected. [Gemini 3.1 Flash-Lite pricing](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) · [Gemini 3.5 Flash-Lite pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) · [Gemini API billing](https://aistudio.google.com/docs/billing)

**Execution.** The owner authorized a second one-shot evaluation with a USD 0 maximum, eight attempts per model and 16 total. With execution permission granted, the runner finished at exit 0 after **8/8 attempts per model, 16/16 total**. Requests were serial, with at least five seconds between starts, a 30-second adapter deadline and a 4,096-token output cap. All 16 returned HTTP 200 and passed the structured proposal schema. There were zero transport or HTTP failures, refusals, incomplete responses, legacy offsets, retries, fallback calls, or stop events. Estimated generation cost on the recorded Free-tier configuration is **USD 0**. No billing was enabled or changed.

| Measure | Gemini 3.1 second | Gemini 3.5 second |
|---|---:|---:|
| Attempts / permitted | 8/8 | 8/8 |
| Complete and strict-schema-valid responses / attempts | 8/8 | 8/8 |
| Verbatim claim quotations / proposed | 10/10 | 10/10 |
| Uniquely localized UTF-16 spans / proposed quotations | 8/10 | 8/10 |
| Literal evidence excerpts / proposed references | 9/10 | 7/8 |
| Both literal and relevant by the fixture oracle / proposed references | 7/10 | 7/8 |
| Proposal extraction matched the fixture / schema-valid responses | 7/8 | 7/8 |
| Proposal extraction and classifications matched the fixture / schema-valid responses | 6/8 | 7/8 |
| Correct proposal abstentions / expected abstention cases | 0/2 | 2/2 |
| Canonical application returned a result / attempts | 6/8 | 6/8 |
| Accepted extraction, classification and score/coverage matched the fixture / attempts | 5/8 | 6/8 |
| Full fixture oracle, including reasons and attribution / attempts | 5/8 | 6/8 |
| Score arithmetic and UTF-16 IDs verified on application results | 6/6 | 6/6 |
| Median latency across all attempts | 0.9425 s | 1.591 s |
| Latency range across all attempts | 0.729–1.281 s | 0.817–10.299 s |
| Reported input / output tokens across responses | 5,301 / 1,001 (8/8) | 5,301 / 633 (8/8) |
| Thinking-token metadata | N/A (0/8) | N/A (0/8) |

Scores below show unsupported percentage / coverage. Rejected proposals have no application score.

| Fixed case | Gemini 3.1 Flash-Lite | Gemini 3.5 Flash-Lite |
|---|---|---|
| 1. Direct support | Accepted. One supported claim with relevant literal evidence, 0% / 100%. | Same outcome. |
| 2. Explicit contradiction | Accepted. One unsupported claim with relevant literal evidence, 100% / 100%. | Same outcome. |
| 3. Scope overgeneralization | Correct partial classification and reason at proposal level. Rejected because the proposed excerpt was nonliteral and failed the fixture relevance check. | Same outcome. |
| 4. Missing evidence | Accepted structurally. Incorrect unsupported classification using an irrelevant but literal excerpt, 100% / 100%. Expected abstention, N/A / 0%. | Accepted. Correct abstention without references, N/A / 0%. |
| 5. No evaluable assertions | Accepted. No claims, N/A / N/A. | Same outcome. |
| 6. Refuted quotation | Accepted. Excluded the refuted assertion and retained the supported correction, 0% / 100%. | Same outcome. |
| 7. Diacritics and supplementary Unicode | Accepted. One supported claim and exact UTF-16 ID with supplementary characters preceding it, 0% / 100%. | Same outcome. |
| 8. Mixed and repeated | Rejected. Four verbatim quotes, two ambiguous. The repeated assertion was proposed twice. Incorrect abstention with an irrelevant but literal reference. | Rejected. Four verbatim quotes, two ambiguous. The repeated assertion was proposed twice. Correct abstention at proposal level. |

**Diagnostics.** Each model had one literal evidence-excerpt mismatch in case 3. Gemini 3.1 had two further relevance failures, in cases 4 and 8. No malformed or non-verbatim quotations, normalization mismatches, structurally invalid criterion/source references, or distinct overlapping or nested localized spans were observed. The synthetic projection resolves sources through canonical criterion mappings. The provider schema has no source field. All returned results reconciled with the scoring formula, including Gemini 3.1 case 4, where incorrect classification produced a score and coverage that failed the independent fixture oracle. Both models failed extraction in case 8. The fixed assertion-anchor diagnostics did not flag distinct context-expanded duplicates or compound quotations. The suite includes no dedicated fixture that tests whether semantically equivalent rewrites or compound factual sentences survive verification, so those behaviors remain unevaluated in live serving. Mock fault injections exercise the runner's corresponding diagnostics.

**Comparison with the first live evaluation.** Schema completions moved from 8/8 to 8/8 for 3.1 and 7/8 to 8/8 for 3.5. The previous run's 3.5 HTTP 503 did not recur. The first run measured **provider-generated** offset accuracy (0/9 and 1/8). The second measured **verbatim quotation** fidelity (10/10 each) and **application-derived** unique localization (8/10 each). Historical verbatim quotation accuracy is N/A. The change in contract recovered multiple claim-bearing results, but the first-run data cannot isolate how many model-offset failures were recoverable. The comparable end-to-end extraction, classification and score outcome improved from 1/8 to 5/8 for 3.1 and 2/8 to 6/8 for 3.5. Literal and relevant attribution moved from 6/7 to 7/10 for 3.1 and 5/6 to 7/8 for 3.5. Proposal abstention moved from 2/2 to 0/2 for 3.1 and stayed at 2/2 for 3.5. The median latency moved from 0.944 s to 0.9425 s for 3.1 and 3.116 s to 1.591 s for 3.5. Mean reported input tokens rose from 616.6 to 662.6 for 3.1 and 615.7 to 662.6 for 3.5 per response. Mean output rose from 107.3 to 125.1 for 3.1 and fell from 105.3 to 79.1 for 3.5. Gemini 3.5 had seven measured responses in the first run and eight in the second. Thinking tokens were unavailable in both evaluations.

**Observations and recommendation.** OBS-SPAN-01 stays open at Low severity. Both live repeat proposals failed closed, with no accepted duplicate or inflated result. The case did not demonstrate that either model can distinguish the repeat once, and gives no assurance about unique spans that express the same assertion. OBS-E03-01 stays open. The case 3 failures show the literal excerpt guard working, and 3.1 case 4 shows why literal integrity cannot establish relevant support. Both models handled the refuted quotation as expected in this fixture. **Retain Gemini 3.5 Flash-Lite as the technical candidate for owner consideration.** It matched all returned fixture results, abstained correctly in both designated cases and used fewer output tokens. Both models still fail scope attribution and mixed repeats. Gemini 3.1 was faster in this sample. The smallest next step is to use the observed scope, abstention and repeat failures as acceptance criteria for owner review alongside qualified review of criteria and examples. These eight cases do not support another prompt-tuning run or a production decision.

**Production gate.** G03 clinical and live acceptance remain blocked. B02 requires qualified Psychology review and approval. B03 requires authorized example material and reviewed transcripts or examples. B05 requires an owner provider and model decision, current account eligibility and terms, privacy and consent review, server credentials, spend and rate controls, and controlled live verification against approved materials. All 18 criteria remain drafts, zero are professionally approved, and the reviewed production inventory remains empty. The route's controlled analysis authorization stays disabled. OpenAI remains installed. No real user content was processed.

#### Local verification

| Check | Actual result |
|---|---|
| `node --conditions=react-server <temporary-runner> --mock baseline` | PASS, exit 0, all 16 baseline mock results matched the frozen oracle. Additional assertions checked model caps, total cap, failed duplicate attempt and the start interval boundary. |
| `node --conditions=react-server <temporary-runner> --mock <scenario>` | PASS, exit 0 for each of 23 fault scenarios. Covered strict schema, legacy offsets, nonverbatim text, normalization, overlap, bad reference, bad excerpt, trivial excerpt, score mismatch, refusal, incomplete response, transport, JSON, ambiguity, repeats, compound and context-expanded assertions, HTTP 401/403/429/503, billing and invalid credentials. HTTP 503 and transport faults continued without retry. Authorization, quota and billing/credential stops made one attempted request in each simulation. |
| `node --conditions=react-server <temporary-runner> --live` | PASS for execution, exit 0, 16/16 authorized attempts. Model fixture suitability results are recorded above. Node 26.14.0. |
| `git diff --check` and final commit scope | PASS. Only this status record changed. |
| Full repository suite, build and manual browser/assistive-technology checks | NOT RUN for this documentation and evaluation checkpoint. Prior independent results are recorded above. Owner-led assistive-technology checks remain scheduled for E05. |

**Independent review handoff.** The implementation audit is complete at the candidate SHA. AGY may review the evaluation record and its scope under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [E03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine) through the owner handoff. No independent verdict on the second live evaluation is recorded here. Owner decision on the technical candidate remains pending.


### Gemini provider consolidation checkpoint — 2026-12-08

**Scope.** E03 follow-up under D16 on `feat/gemini-provider`, from `084f50728de2fafde60c186155d3d2b5552743db` over approved main `59ed8b74dd3558d59c364008b4873e9acb23db1f`. Independent implementation evidence through `91cc4d820423377344d092f2c0c61efe0823378d` and both prior evaluation rounds remain above.

**Model decision.** The second controlled synthetic evaluation for `gemini-3.5-flash-lite` recorded 8/8 schema-valid responses, 6/8 canonical application-accepted cases and 6/8 full fixture-oracle matches. It returned 10/10 verbatim quotations, 8/10 uniquely localized spans, 7/8 literal and relevant evidence references, and 2/2 correct proposal abstentions. Median latency was 1.591 seconds, with 5,301 reported input tokens and 633 reported output tokens. There were zero transport, HTTP, safety or schema failures. Case 3 failed scope evidence attribution and case 8 failed on ambiguous repeated quotations. Eight synthetic cases cannot establish scientific validity, semantic deduplication across distinct contextual spans or compound-claim atomicity. Unpaid-tier privacy restrictions still apply. [Second controlled evaluation](#second-controlled-gemini-live-evaluation--2026-12-08)

**Implementation.** The server-only Gemini adapter replaces the OpenAI analysis wiring and uses the fixed model, strict schema, 30-second deadline, one attempt and no provider or model fallback. The route explicitly disables controlled analysis. A key, mode, URL or request body cannot authorize it. Approved-only evidence validation, UTF-16 span processing, canonical scoring and coverage, sanitized errors and no-store responses remain in force. The active OpenAI SDK, adapters, CLI, scripts and environment settings were retired. Domain and transport regressions are exercised with dependency injection and mocked Gemini responses.

**T024.** The offline workflow and local file validator retain authorization, container and size checks, private storage, provenance and human review. Actual generation and review of a transcript from an authorized local recording remain BLOCKED under B03. T024 has no repository-managed transcript generator. The original requirement for automated in-application transcription from submitted media remains unimplemented against the academic source. Full G03 video fixture acceptance requires reviewed transcripts and examples. [Offline preparation workflow](TECHNICAL_SPEC.md#offline-transcript-preparation)

**Gates and observations.** All 18 criteria remain drafts with zero professional approvals. The production reviewed example inventory is empty. B02, B03 and B05 remain open. OBS-GEM-01 is independently closed at the prior audited revision. OBS-GEM-02 remains informational because Gemini media transcription was deferred in favor of offline preparation. OBS-SPAN-01 remains Low and open. OBS-E03-01 remains partially addressed and open. Existing G03 and E05 observations retain their recorded dispositions. No real user content was processed.

#### Local verification

Node 26.14.0 and npm 11.21.3. Tests and build used a clean npm install in a source snapshot containing only tracked files and the three new source/test files. Demo mode was explicit and provider credentials were unset. Only synthetic media and provider responses were used.

| Check | Actual result |
|---|---|
| `npm ci --offline --no-audit --no-fund` | PASS, exit 0, 263 packages. The first run with `--cache /tmp/verificamente-e00-npm-cache` exited 1 with ENOTCACHED for `ws`. The default local cache supplied the pinned tarballs. npm reported existing dependency deprecation and install-script notices. |
| `npm ls --depth=0` and Node manifest/lockfile/install assertions | PASS, exit 0. Direct dependencies and dev dependencies match lockfile roots, and no OpenAI package is present in the clean install or lockfile. The lockfile diff only removes OpenAI. |
| `npm run lint` and `npm run typecheck` | PASS, exit 0 each. The production build also ran TypeScript successfully. |
| `npm run test` | PASS, exit 0, 259/259 across 12 files. The retired SDK tests are covered where applicable by Gemini, shared verification and local media tests. The initial full and targeted runs exited 1 because a test reused its aborted mock deadline across two requests. Restoring the deadline spy after the timeout case fixed the test harness. |
| `npm run test -- tests/integration/analyze-api.test.ts tests/unit/gemini-analysis.test.ts tests/unit/verify-content.test.ts tests/unit/scoring.test.ts tests/unit/local-media.test.ts` | PASS, exit 0, 147/147. The actual route export rejected public activation with synthetic approved evidence and a placeholder key. The isolated controlled path used the real SDK against mock fetch and verified the fixed model, canonical result, errors and cancellation. |
| `npm run test -- tests/unit/scoring.test.ts -t 'matches the E02 oracle'` | PASS, exit 0, all nine reference cases. Seven other scoring tests were filtered out here and passed in the full suite. |
| `npm run prebuild` | PASS, exit 0, 31/31 evidence validation checks. |
| `npm run build` | BLOCKED in the restricted environment, exit 1. Turbopack could not fetch the existing Fraunces and Geist build-time fonts. |
| `npm run build -- --webpack` | PASS with approved font access, exit 0. Evidence checks 31/31, eight static pages generated and dynamic analysis API compiled, all without provider credentials. |
| Temporary Python isolation scan of `.next/static` and `.next/server/app` HTML/RSC | PASS, exit 0. 36 client files and 24 prerender files. No provider, credential-name, synthetic fixture or catalog criterion markers. The client retained its `/api/analyze` reference. |
| `node production-probe.mjs` (temporary loopback probe, two `next start` instances) | PASS, exit 0 with approved loopback execution after restricted startup exited 1. `/verificar` returned 200 in both modes. `/api/analyze` returned 422 in credential-free demo and 503 with explicit AI mode, a synthetic key and query overrides. Both API responses were no-store. External fetches were blocked and none were attempted. |
| `npm run validate:example-media -- --authorized <synthetic-header.WAV>`, no-argument usage, and `-- --authorized https://media.example/file.wav` | PASS. Validated synthetic header (exit 0), usage and remote-input rejection (expected exit 1 each). No transcript was generated. |
| `git diff --check`, protected-file comparison, active OpenAI scan and staged secret hygiene | PASS. Academic source summary, catalog, reviewed inventory, evidence code, span resolution and scoring match the starting revision. Only the example environment file is tracked. |
| Live provider, actual transcription and full video fixture acceptance | NOT RUN for live requests and real transcription. Full G03 acceptance remains BLOCKED on B02/B03 and live authorization on B05. |
| Browser suites and owner manual checks | NOT RUN for this checkpoint. Existing owner-led Firefox, Edge, 200% zoom, visual and assistive-technology verification remains scheduled under E05. |

**Independent review requested through the owner handoff.** AGY should differentially audit the local implementation commit against `084f50728de2fafde60c186155d3d2b5552743db` under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [G03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine). The local checkpoint does not convey an independent verdict or release approval.


### Deterministic model input preparation checkpoint — 2026-12-08

**Scope.** Owner-authorized E03 refinement on `feat/gemini-provider` from `634e178be53c4525c20e907a82f9f503b8c761f7` over approved main `59ed8b74dd3558d59c364008b4873e9acb23db1f`. Prior independent implementation evidence through `91cc4d820423377344d092f2c0c61efe0823378d` and both historical evaluation rounds remain above. The owner accepted the consolidation for this continuation pending the differential audit.

**Implementation.** Reuses the literal unique-match helper, approved clinical projection, canonical result assembly and score/coverage functions. Ordered Spanish sentence segments preserve all original UTF-16 code units with request-local IDs. A claim must quote exactly from one referenced segment, or from two adjacent segments that the quote actually crosses. Validation rejects unknown or ambiguous references and intersecting distinct spans. Compatible lexical duplicates collapse after localization. Fixed system instructions are separate from structured source and catalog data. Gemini selects criterion IDs. The server supplies the same full approved statement, explanation and qualifications to the displayed result and resolves the reviewed catalog's source links and version. [Technical contract](TECHNICAL_SPEC.md#deterministic-source-preparation-and-claim-spans)

**Observed failures.** All eight historical source strings and score expectations are reproduced in tests with handcrafted proposals. Case 3 uses the approved synthetic red-shelf criterion ID for partial support and retains its original qualification, with 0% unsupported and 100% coverage. Case 8 localizes both identical blue-shelf assertions by segment and collapses them, preserving the contradicted and insufficient assertions for 50% unsupported and exact coverage of 200/3 percent. This demonstrates a deterministic acceptance pathway for both cases. The historical live failures remain unchanged. A valid identifier or localized span does not establish entailment, contextual interpretation, semantic deduplication across distinct wording, or compound-claim atomicity. Those limits and evidence relevance keep OBS-E03-01 open. OBS-SPAN-01 stays open at Low pending independent review and broader evidence of handling repeated assertions.

**Gates.** B02, B03 and B05 remain open. All 18 production criteria are drafts, with zero professionally approved criteria and zero reviewed production examples. Public controlled analysis remains disabled independently of credentials and request values. No live provider requests, public activation, evidence approval, transcription changes or E04 work took place.

#### Proposed eight-request synthetic evaluation — pending separate authorization

Use only `gemini-3.5-flash-lite` and the eight preserved source strings, synthetic projection and frozen answer expectations exercised in [controlled-evaluation.ts](tests/fixtures/analysis/controlled-evaluation.ts). Use the actual revised preparation, adapter and canonical verification/scoring in an isolated runner. The historical quote comparison allowed an incidental separator in case 8 and the nonassertive Unicode prefix in case 7. Preserve the historical semantic comparison allowances separately from exact segment localization. Accept either occurrence of the repeated assertion when the model returns one correctly referenced, endorsed quotation. Record duplicate proposals separately even if the canonical result collapses them. Freeze the expected topics, statuses, reasons, selected criteria, distinct assertions and scores before sending anything. The eight expected outcomes are direct support, contradiction, partial scope, missing-evidence abstention, zero evaluable claims, exclusion of a refuted quotation, Unicode localization, and mixed repeated assertions.

Run at most one serial attempt per case and eight total, with no retry or fallback, the existing 30-second deadline and 4,096 output-token cap, and an interval of at least 5.05 seconds subject to verified quotas. Require current account eligibility, applicable terms/privacy acceptance and a verified USD 0 cap before execution. Stop for authorization, quota, spend, billing or privacy issues. Report attempts and unexecuted cases separately. Retain only sanitized metrics and case outcomes. The route remains disabled. This is a proposal for after independent audit and separate explicit owner authorization.

| Metric | Denominator and check |
|---|---|
| Strict-schema completion | Complete, strict-schema-valid proposals / attempted requests. Report transport, HTTP, refusals and schema errors separately. |
| Segment-reference validity | Claims with one present ID or two known consecutive IDs in order / proposed claims from schema-valid responses. |
| Exact localization | Claims with one nonblank, exact UTF-16 slice inside the smallest referenced region / proposed claims. Record wrong-region, ambiguous and nonliteral failures separately. For pairs, require the quote to cross the boundary. |
| Evidence-ID integrity | Known, approved, same-topic, nonduplicate IDs / all selected IDs. Also report status/reference consistency per proposed claim, including missing evidence. |
| Semantic evidence relevance | Selections matching the predefined supporting or contradicting criterion and its scope / proposed references. Track missing expected references separately. |
| Classification correctness | Fixture-aligned statuses and reason codes / expected distinct assertions, reporting misses and false positives. Also record exact extraction/classification agreement per case. |
| Abstention | Correct insufficient status, reason and reference behavior / two designated assertions in cases 4 and 8. Report false abstentions and assess case 5 as an empty extraction. |
| Duplicate assertion handling | Number of blue-assertion proposals and uniquely localized occurrences in case 8, their compatibility, and number of retained assertions after validation. Check for zero score inflation. |
| Application acceptance | Canonical completed results / attempted requests, with valid UTF-16 IDs and independently reconciled score and coverage. |
| Full fixture oracle | Accepted cases matching extraction, attribution, statuses, reasons, abstentions, sources, version, score and coverage / attempted requests, with coverage of the full eight-case roster also reported. |

The set lacks dedicated context-expanded or paraphrased semantic duplicate cases, compound-claim isolation cases, cross-segment semantic interpretation and difficult negation, quotation or scope variants. It cannot establish general scientific validity or public suitability.

#### Local verification

Node 26.14.0 and npm 11.21.3. The source snapshot contained tracked files and the four new implementation/test files. Provider credentials were unset for tests and build. Gemini requests in tests used synthetic inputs and mocked transport.

| Check | Actual result |
|---|---|
| `npm ci --offline --no-audit --no-fund` | PASS, exit 0, 263 packages. The same dependency deprecation and install-script notices as in the preceding checkpoint were reported. |
| `npm run lint` and `npm run typecheck` | PASS, exit 0 each. One lint rerun exited 1 after temporary loopback probe files had been copied into the snapshot. Lint passed again after those files moved outside the source snapshot. |
| `npm run test` | PASS, exit 0, 281/281 across 14 files. The first run exited 1 because a prompt-injection test expected an extra sentence break before inline markup. The regression now asserts exact source reconstruction, ordered IDs and separation from instructions. |
| `npm run test -- tests/unit/source-segments.test.ts tests/unit/verify-content.test.ts tests/unit/gemini-analysis.test.ts tests/integration/segmented-evaluation.test.ts tests/integration/analyze-api.test.ts` | PASS, exit 0, 146/146. Includes the eight mocked historical cases, strict schema and segment validation, approved evidence resolution, Gemini request serialization and public authorization probes. |
| `npm run test -- tests/unit/scoring.test.ts -t 'matches the E02 oracle'` | PASS, exit 0, 9/9. The seven other scoring tests passed in the full suite. |
| `npm run prebuild` | PASS, exit 0, 31/31. |
| `npm run build -- --webpack` | PASS, exit 0. Credential-free build with approved build-time font access. Evidence prebuild 31/31, eight generated static pages and compiled dynamic analysis API. Webpack was selected for verification based on the preceding checkpoint's environment restrictions. |
| `node production-probe.mjs` (temporary guarded loopback probe) | PASS, exit 0. With no credentials, `/verificar` returned HTTP 200 and `/api/analyze` returned 422. In AI mode with a synthetic key and attempted query overrides, the same routes returned 200 and 503. Both API responses were no-store and zero external fetches were attempted. |
| Python isolation scan of `.next/static` and `.next/server/app` HTML/RSC | PASS, exit 0. 36 client files and 24 prerender files contained no provider, schema, synthetic fixture or catalog criterion markers. The client retained its API reference. |
| `git diff --check`, staged credential-pattern scan and protected-path diff | PASS. The production route, UI, evidence and example inventories, evidence validation, scoring, dependencies, environment example and offline transcription are identical to the starting revision. |
| Live evaluation and owner manual verification | NOT RUN. The proposed synthetic evaluation awaits audit and separate authorization. Browser and assistive-technology checks remain with the owner at E05. |

**Test inventory.** The change from 285 to 259 during consolidation removed 23 OpenAI adapter cases. These include three retired transcription transport cases and cases specific to OpenAI configuration and its response envelope. Provider-independent strict output, refusal, timeout, cancellation and transport-failure behaviors are covered by the Gemini and application tests. The other three cases were redundant tests of the retired provider/model switches. The local media, application verification and scoring regressions were adapted or preserved. This checkpoint adds 22 executed cases, from 259 to 281. There are 11 net additions to verification-core coverage, three source preparation cases and eight historical mock-oracle cases. The existing Gemini adapter and API integration case totals are unchanged.

**Independent review requested through the owner handoff.** AGY should audit the consolidated local candidate against approved main, using `91cc4d820423377344d092f2c0c61efe0823378d` as the previously audited implementation reference and `634e178be53c4525c20e907a82f9f503b8c761f7` as the parent of this refinement. Apply [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and the [G03 gate](IMPLEMENTATION_PLAN.md#e03--verification-engine). The owner checkpoint is local and the independent verdict is pending.

### Final controlled Gemini evaluation preflight — 2026-12-08

**Independent audit.** Accepted the owner-supplied AGY consolidated differential verdict **PASS WITH OBSERVATIONS** for `3017d8499c12dd8b8693a5a4a1a943c951868d4e` on `feat/gemini-provider` over approved main `59ed8b74dd3558d59c364008b4873e9acb23db1f`. AGY reported 281/281 repository tests, 146/146 targeted tests, 31/31 evidence checks, 9/9 scoring oracles and 10/10 adversarial probe groups. It reported zero Critical, High, Medium or new Low defects, zero matches across 43 forbidden client markers, a clean install without OpenAI packages, and public authorization disabled. This checkpoint records the supplied evidence. The audit was not rerun.

**Authorization and blocker.** The owner explicitly authorized up to eight additional Standard text generation requests with `gemini-3.5-flash-lite` on the existing Free-tier project at a USD 0 cap, using only the eight frozen fictional fixtures. Google lists Standard input and output as free on the Free tier for this model. This does not establish the configured project's current billing tier or available quota. Live execution is **BLOCKED** pending current project confirmation in AI Studio. The previously recorded limits of 15 RPM, 250,000 input TPM and 500 RPD were historical. **Zero of eight requests were attempted, and zero completed.** The local key was not accessed and no provider charges were incurred by this checkpoint. No invoice was inspected. [Model pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing) · [Active project limits](https://aistudio.google.com/rate-limit)

**Runner verification.** The temporary runner imports the audited verification core and actual Gemini adapter, injects the existing synthetic projection, and reuses the frozen cases and oracles in [controlled-evaluation.ts](tests/fixtures/analysis/controlled-evaluation.ts). It checks the serialized request against the exact authorized model, audited instructions, source and evidence projection, strict schema, and 4,096 output-token cap. It uses the adapter's 30-second deadline and guards a single serial attempt per case with a 5.05-second minimum start interval. A one-shot local marker records only attempted case numbers during live execution. The runner stops before further calls on credential, billing, authorization, quota or request-budget violations. It reports sanitized metrics only.

- `node --check <temporary-runner>` and `node --conditions=react-server <temporary-runner> --mock <scenario>` passed at exit 0 with Node 26.14.0. All 21 mock scenarios behaved as expected. Both baseline and deduplicated variants matched 8/8 fixture oracles, including cases 3 and 8. Fault scenarios covered ordinary 503, transport and cancellation continuation without retry, schema and safety rejection, incomplete replies, reference, localization, classification and scoring failures, immediate stops on HTTP 401/403/429 and invalid credentials or billing, and blocked interval, endpoint and repeated attempt violations. No network transport was used.
- `git diff --check`, staged scope and secret-hygiene checks passed. Only PROJECT_STATUS.md changed. The full repository suite and browser checks were not rerun for this documentation checkpoint.

**Three-round evidence.** The first round measured model-generated offsets. The second measured exact quotations and application-derived localization. The third uses criterion IDs in place of reproduced excerpts, so any later evidence comparisons must separate integrity from relevance.

| Gemini 3.5 metric | First live round | Second live round | Final round |
|---|---:|---:|---|
| Strict-schema completions | 7/8 | 8/8 | NOT RUN |
| Exact spans | 1/8 model-generated | 8/10 uniquely localized | NOT RUN |
| Verbatim quotations | Unavailable | 10/10 | NOT RUN |
| Literal and relevant evidence references | 5/6 | 7/8 | NOT RUN |
| Canonical acceptance and full fixture matches | 2/8 each | 6/8 each | NOT RUN |
| Correct proposal-level abstentions | 2/2 | 2/2 | NOT RUN |
| Median latency | 3.116 s | 1.591 s | NOT RUN |
| Reported input / output tokens | 4,310 / 737 (7/8) | 5,301 / 633 (8/8) | NOT RUN |
| Transport and provider failures | One HTTP 503 | Zero | NOT RUN |

Case 3 failed excerpt attribution in both historical rounds. Case 8 failed model-offset validation in the first and whole-source ambiguity validation in the second. All eight final case outcomes remain pending. Mock execution established recovery pathways without generating live evidence. The audit supports the current code as a technical integration candidate, but the final live-oracle recommendation is deferred. The next step is current account confirmation followed by the bounded run.

**Open gates.** OBS-GEM-01 stays CLOSED, OBS-GEM-02 INFORMATIONAL, OBS-SPAN-01 OPEN and OBS-E03-01 PARTIALLY ADDRESSED and OPEN. B02, B03 and B05 remain open. All 18 criteria remain drafts, zero are professionally approved, and the reviewed production example inventory is empty. Public Gemini authorization remains disabled. Actual audiovisual transcription remains unverified and automated in-app URL transcription remains an unimplemented academic requirement. E04 remains pending.

### Final controlled Gemini evaluation — 2026-12-08

**Execution.** At documentation preflight commit `04f359f261c7d55e625597378de6101283314d7b`, the owner confirmed that the configured VerificaMente project was on the Free tier, billing was disabled, and quota was available for eight additional requests. The owner authorized eight frozen synthetic Standard text generation attempts with `gemini-3.5-flash-lite` and a USD 0 cap. Automatic review granted execution. The existing one-shot runner used the audited implementation `3017d8499c12dd8b8693a5a4a1a943c951868d4e` and its unchanged production instructions, with the frozen synthetic projection. The two earlier runs used an explicit synthetic-topic mapping. This final run preserved the source strings, frozen expectations and canonical arithmetic while leaving the production scope instructions intact.

**Limits and cost.** The one-shot ledger and sanitized results reconcile to 8/8 attempts, one per case, and 8/8 complete HTTP 200 responses. The minimum measured start interval was 5.055 seconds. The unchanged deadline was 30 seconds and the output cap was 4,096 tokens. There were zero retries, continuations, fallbacks, provider failures, timeouts, refusals or stop conditions. Estimated generation cost is USD 0 based on the owner-confirmed Free tier and Google's Standard pricing. The account tier and invoice were not independently inspected. The runner read the key privately and persisted only sanitized case metrics and attempt receipts. [Model pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing)

| Final metric | Actual |
|---|---:|
| HTTP 200 / complete JSON responses / strict-schema passes | 8/8 each |
| Valid segment references / proposed claims | 1/1 |
| Exact verbatim quotations / proposed claims | 1/1 |
| Unique UTF-16 localizations / proposed claims | 1/1 |
| Structurally valid criterion IDs / selected references | 1/1 |
| Semantically relevant criterion IDs / selected references | 1/1 |
| Relevant evidence selected / expected criterion selections | 1/7 |
| Correct proposal extraction / schema-valid cases | 2/8 |
| Correct proposal extraction, classifications and reasons / schema-valid cases | 2/8 |
| Correctly classified expected distinct assertions with correct reason | 1/9 |
| Correct proposal-level abstentions / expected | 0/2 |
| Canonical application acceptance / attempted requests | 8/8 |
| Full frozen fixture oracle / attempted requests | 2/8 |

All rows returned a structurally accepted canonical result. Scores below show unsupported percentage and coverage. Seven cases returned empty claim lists, of which only case 5 expected an empty list.

| Case | Actual canonical outcome | Score / coverage | Full oracle | Latency |
|---|---|---:|---|---:|
| 1. Direct support | Expected supported assertion was omitted. | N/A / N/A | FAIL | 1.354 s |
| 2. Explicit contradiction | Expected unsupported assertion was omitted. | N/A / N/A | FAIL | 6.729 s |
| 3. Overgeneralized scope | One PARTIAL claim, correct overgeneralized-scope reason, relevant criterion ID, and the full approved qualification and source. | 0% / 100% | PASS | 7.667 s |
| 4. Missing evidence | Expected insufficient-evidence assertion was omitted. The result reported no claims rather than abstention. | N/A / N/A | FAIL | 9.042 s |
| 5. No evaluable assertions | Correct empty result. | N/A / N/A | PASS | 0.658 s |
| 6. Refuted quotation | The refuted myth was absent, and the expected supported correction was also omitted. | N/A / N/A | FAIL | 11.122 s |
| 7. Diacritics and supplementary Unicode | Expected assertion was omitted. Proposal-level Unicode localization was not exercised. | N/A / N/A | FAIL | 7.400 s |
| 8. Mixed claims and literal repeat | Zero claims proposed, zero repeated occurrences localized and zero claims retained. The expected supported, unsupported and abstaining assertions were all omitted. | N/A / N/A | FAIL | 10.677 s |

**Historical regressions.** Case 3 passed end to end. Selecting an approved ID removed the earlier requirement to reproduce an exact excerpt, and the server retained the complete qualification. Case 8 failed at extraction in this run. There was no candidate quotation to localize or deduplicate, so the live result cannot establish whether segment references resolve its historical localization failure. There was no score inflation, because all three expected assertions were omitted. The earlier mock run established a valid deterministic pathway for the repeat. It did not predict live extraction.

| Gemini 3.5 metric | First live round | Second live round | Final live round |
|---|---:|---:|---:|
| Strict-schema completions | 7/8 | 8/8 | 8/8 |
| Exact or unique spans | 1/8 model-generated | 8/10 application-derived | 1/1 segment-localized |
| Verbatim quotations | Unavailable | 10/10 | 1/1 |
| Literal and relevant evidence excerpts | 5/6 | 7/8 | Replaced by criterion-ID selection |
| Structurally valid and relevant criterion IDs | Unavailable on prior contract | Unavailable on prior contract | 1/1 |
| Canonical results | 2/8 | 6/8 | 8/8 |
| Full fixture matches | 2/8 | 6/8 | 2/8 |
| Correct proposal-level abstentions | 2/2 | 2/2 | 0/2 |
| Median latency | 3.116 s | 1.591 s | 7.534 s |
| Reported input / output tokens | 4,310 / 737 (7/8) | 5,301 / 633 (8/8) | 5,386 / 204 (8/8) |
| HTTP or transport failures | One HTTP 503 | Zero | Zero |

The final latency range was 0.658–11.122 seconds. Total reported tokens were 5,590 across eight responses. Thinking-token metadata was unavailable across all eight responses (0/8 reported). The lower output count coincided with seven empty proposals. Canonical acceptance rose because the empty-result contract accepts an empty proposal, while full correctness regressed against round two. The one proposed claim passed the segment and evidence checks. This run cannot isolate the architectural effect from prompt scope. The two earlier runners explicitly mapped fictional shelves into the clinical topic labels. The final production prompt restricts extraction to factual claims about anxiety or depression. The omissions are consistent with that scope difference, but the model's reason for each omission is unknown. The offsets and evidence metrics changed contracts across rounds, and the small sample cannot attribute the latency increase to a specific cause.

**Integration recommendation.** Recommend owner review for technical integration into main in the existing credential-free demo posture, with the public provider route remaining fail-closed. The independent audit and mechanical checks support that bounded integration. Final live semantic acceptance fails the frozen oracle and remains blocked for activation. The smallest next evaluation step, if needed for B05, is to agree on a scope-aligned oracle before spending another live request. Retain these eight outcomes and avoid iterative tuning against them. No further requests are proposed as part of this checkpoint.

**Gates and limitations.** OBS-GEM-01 remains CLOSED, OBS-GEM-02 INFORMATIONAL, OBS-SPAN-01 OPEN, and OBS-E03-01 PARTIALLY ADDRESSED and OPEN. B02, B03 and B05 remain open. All 18 production criteria are drafts, zero are professionally approved, and the reviewed production example inventory remains empty. The sample leaves semantic and context-expanded repeats, compound-claim atomicity, live two-segment quotations, and broader scientific entailment unverified. Actual audiovisual transcript generation remains unverified and automated in-app URL transcription remains an unimplemented academic requirement. Public authorization remains disabled and E04 remains pending.

**Checks.** `node --conditions=react-server <validated-temporary-runner> --live --confirmed-free-tier` exited 0. The validated runner checksum matched the preflight artifact. The sanitized result reconciliation exited 0, with all eight case starts matching the one-shot ledger. `git diff --check`, documentation-only staged scope, and staged secret-hygiene checks passed. The independent audit, 21 mock scenarios, repository suites, and owner manual checks were not repeated for this documentation-only checkpoint.

### Scope-aligned synthetic Gemini evaluation — 2026-12-08

**Root cause and method.** The third evaluation used the unchanged clinical production topic restriction against an oracle for fictional shelf inventory. Six unexpected empty results were already empty in the model proposals, before application-side localization, evidence validation, deduplication and scoring. That confirmed scope mismatch confounds the third round. It does not establish an implementation defect or the reason for each model decision. This checkpoint keeps that round and its 2/8 full oracle outcome in the historical record.

The owner confirmed the VerificaMente project was on the Free tier, billing was disabled, and quota was available for eight additional requests. The owner authorized a single serial run of up to eight attempts with `gemini-3.5-flash-lite`, the original fictional fixtures and projection, and a USD 0 cap. The temporary runner started from `fdcb42b0bd1c6d949ff2eb9fa2a82e9e54bc566f` and exercised the independently audited implementation `3017d8499c12dd8b8693a5a4a1a943c951868d4e`. It used the canonical adapter, segmentation, segment-ID and criterion-ID contracts, strict schema, exact UTF-16 localization, evidence construction and canonical scoring.

The runner changed its system-instruction argument only. It replaced the production topic eligibility phrase with the second runner's fictional shelf inventory scope and appended that runner's exact synthetic-label mapping. Blue and green assertions used `anxiety` and red used `depression` as artificial categories. Generic library-scoped statements referred to the fictional test library. The historical runner substituted the mapping for a clinical safety instruction. Here the mapping was appended so that the current prohibitions on clinical inference and advice, citation generation and scoring stayed intact. Existing applicable-evidence and abstention instructions also stayed intact. Expected answers were used only by mocks and post-response checks. The production prompt, fixtures and source files did not change.

**Execution and cost.** Automatic review granted network execution. The validated one-shot ledger reconciled to 8/8 attempted requests and 8/8 complete HTTP 200 responses with one request per case. The minimum observed start interval was 5.053 seconds. The existing deadline was 30 seconds and the output cap was 4,096 tokens. There were zero transport or HTTP failures, refusals, timeouts, retries, continuations, fallbacks or stop conditions. Only sanitized metrics and attempt receipts were retained. Estimated generation expenditure was USD 0 based on the owner-confirmed Free tier and Standard text pricing. The tier and invoice were not independently inspected. [Model pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing)

| Measure | Actual |
|---|---:|
| Complete HTTP 200 responses / attempts | 8/8 |
| Strict-schema completions / attempts | 8/8 |
| Distinct expected assertions present in proposals | 9/9 |
| Unexpected omissions / expected assertions | 0/9 |
| Correct empty extraction for the nonassertive case | 1/1 |
| Verbatim quotations / proposed claims | 9/9 |
| Valid segment references / proposed claims | 9/9 |
| Unique exact UTF-16 localizations / proposed claims | 9/9 |
| Structurally valid criterion IDs / selected references | 7/7 |
| Relevant criterion selections / selected and expected references | 7/7 |
| Correct classification and reason / expected distinct assertions | 9/9 |
| Correct proposal-level abstentions / expected | 2/2 |
| Literal repeated assertion retained once / designated repeat case | 1/1 |
| Canonical application acceptance / attempts | 8/8 |
| Full frozen fixture oracle / attempts | 8/8 |

| Case | Canonical outcome | Unsupported / coverage | Oracle | Latency |
|---|---|---:|---|---:|
| 1. Direct support | One supported assertion with the relevant criterion. | 0% / 100% | PASS | 1.056 s |
| 2. Explicit contradiction | One unsupported assertion with the contradiction reason and relevant criterion. | 100% / 100% | PASS | 0.792 s |
| 3. Overgeneralized scope | One PARTIAL assertion with the scope reason, relevant criterion ID and complete approved qualification. | 0% / 100% | PASS | 1.144 s |
| 4. Missing evidence | One insufficient-evidence assertion with no criterion references. | N/A / 0% | PASS | 0.693 s |
| 5. No evaluable assertions | Correct empty result. | N/A / N/A | PASS | 0.896 s |
| 6. Refuted quotation | Refuted myth excluded and supported correction retained. | 0% / 100% | PASS | 1.439 s |
| 7. Diacritics and supplementary Unicode | One supported assertion with exact UTF-16 localization. | 0% / 100% | PASS | 0.812 s |
| 8. Mixed claims and literal repeat | Exactly one supported, one unsupported and one insufficient-evidence assertion. The model proposed the repeated assertion once, with one localized occurrence retained. | 50% / 66⅔% | PASS | 1.200 s |

**Comparison with the aligned baseline.** The second evaluation and this checkpoint each had 8/8 schema completions and 2/2 correct proposal-level abstentions. Canonical acceptance and full oracle matches increased from 6/8 each to 8/8 each. In case 3 the approved criterion ID and server-assembled qualification cleared the earlier literal-excerpt failure. In case 8 the model supplied one localized proposal for the repeated assertion, clearing the earlier ambiguous-quotation failure without score inflation. This live result exercised single-occurrence selection. The previously verified mocks cover collapsing compatible proposals for both occurrences. Literal and relevant excerpts in the earlier contract were 7/8, while valid and relevant criterion ID selections here were 7/7. These measure different reference contracts. Exact unique localization was 8/10 in the whole-source second run and 9/9 of submitted claims in the segmented run. The third run remains 8/8 canonical and 2/8 full oracle matches with seven empty proposals, six unexpected under its frozen fixture oracle.

Median latency was 0.976 s versus 1.591 s in the second round. The aligned run ranged from 0.693 to 1.439 s and reported 5,714 input and 534 output tokens, 6,248 total, across eight responses. Round two reported 5,301 input and 633 output tokens across eight responses. Thinking tokens were unavailable in both rounds. These eight attempts and the multiple contract changes do not isolate the effect of an individual architectural change or rule out stochastic model variation.

**Technical recommendation and gates.** Recommend owner-approved integration into main in credential-free demo mode with public Gemini authorization disabled. The independent audit supports deterministic architecture, and this run supports model capability on the aligned fictional fixtures. There were no residual failures against the aligned oracle. Additional synthetic tuning is unwarranted on this evidence. Any production-intended scientific evaluation should await professionally approved criteria, authorized reviewed examples, and the remaining B05 authorization, privacy and operational controls. The result does not establish generalized extraction completeness, clinical performance, semantic deduplication of paraphrases, compound-claim atomicity, or reliability across two adjacent segments.

All 18 production criteria remain drafts, zero are professionally approved, and the reviewed production example inventory is empty. B02, B03 and B05 remain open. OBS-GEM-01 remains CLOSED, OBS-GEM-02 INFORMATIONAL, OBS-SPAN-01 OPEN, and OBS-E03-01 PARTIALLY ADDRESSED and OPEN. Actual audiovisual transcription remains unverified and automated in-app URL transcription remains an unimplemented academic requirement. E04 remains pending.

**Checks.** `node --check <temporary-runner>`, `node --conditions=react-server <temporary-runner> --mock baseline` and `--mock scope-guard` exited 0. The mapped mock matched 8/8 fixture oracles and the unadapted prompt was blocked with zero attempts. The checksum-verified `node --conditions=react-server <temporary-runner> --live --confirmed-free-tier` exited 0. Sanitized aggregation and attempt-ledger reconciliation exited 0. `git diff --check`, staged documentation-only scope and credential-pattern checks passed. The existing independent audit and full repository suite were not repeated.

### Owner acceptance for Gemini demo integration

The owner accepted the Gemini migration for integration into main in credential-free demo mode. The independent verdict is **PASS WITH OBSERVATIONS** for `3017d8499c12dd8b8693a5a4a1a943c951868d4e` over approved main `59ed8b74dd3558d59c364008b4873e9acb23db1f`. The pre-acceptance tip `3b1b3929dd680992e4364ee390d7fd4797c2c45b` differs from the audited implementation only in this status document. The existing independent evidence covers 281/281 repository tests, 146/146 targeted tests, 31/31 evidence checks, 9/9 E02 scoring references and 10/10 adversarial probe groups.

The selected model is `gemini-3.5-flash-lite`. OpenAI runtime integration and its dependency were removed. The engine prepares structured input deterministically, localizes exact quotations using segment IDs and resolves approved evidence by criterion ID. The scope-aligned synthetic run completed 8/8 strict-schema, canonical and full-oracle results. All 9/9 expected assertions were extracted verbatim with valid, unique segment localization. All 7/7 criterion IDs were valid and relevant and both abstentions were correct. No unexpected omissions, provider failures or retries occurred. Median latency was 0.976 s. Estimated cumulative expenditure is USD 0 across 48 live generation requests over four evaluations (16 + 16 + 8 + 8, across the models recorded in those evaluations). Billing invoices were not independently inspected. No further synthetic tuning or live requests are authorized at this stage.

The acceptance covers technical integration only. Full canonical G03 acceptance remains open. Public Gemini execution remains disabled. B02, B03 and B05 remain OPEN. All 18 production criteria remain drafts, none are professionally approved, and the reviewed example inventory remains empty. OBS-GEM-01 remains CLOSED, OBS-GEM-02 INFORMATIONAL, OBS-SPAN-01 OPEN and OBS-E03-01 PARTIALLY ADDRESSED and OPEN. Other observation dispositions are unchanged. Offline transcript generation depends on external tooling, authorized media and human review. Automated in-app URL transcription remains unimplemented.

Preflight verified the expected branch and baseline, the authorized human attribution in unpublished commits, no attribution trailers, documentation-only changes after the audit, and passing Git whitespace and credential-pattern checks. The ignored local credential file remains untracked and was not read. `npm prune --offline --ignore-scripts --no-audit --no-fund` removed one stale OpenAI package from local dependencies, with no manifest or lockfile changes. Repository quality gates were reused from the audit. Hosted CI and owner merge are pending. E04 may proceed only after hosted CI passes, the owner merges, and the owner authorizes the next stage.

## E04 technical completion checkpoint — 2026-12-09

Branch `feat/04-education-orientation` at approved baseline `ef00b56`, with all E04 changes uncommitted. The preflight confirmed the inherited frontend changes and tests were present. T033–T035 preserve the three illustrated educational pieces, the five-step practical guide and the approved page compositions. The pieces and guide share one explicit professional-review disclaimer. T036 verifies traceability to the catalog. T037 uses official OASIS and 811 publications with transparent availability limits (B04). The orientation copy identifies the announcement date.

D17 adds a versioned academic policy for the local operator-run demonstration. It currently selects 12 draft anxiety and depression criteria from two verified WHO sources. The six contextual criteria are excluded. The validated catalog still contains zero professionally approved criteria and the reviewed examples inventory is empty. The public route retains `controlledAnalysisAuthorized: false`, and the controlled application path and reviewed fixtures still require approved evidence. The terminal command uses fixed, authored text, one explicit operator flag and the existing adapter. It has no HTTP entry point or arbitrary input. See [local academic demonstration](TECHNICAL_SPEC.md#local-academic-demonstration) for the prospective owner procedure.

D18 adds optional catalog publication/update dates and claim-specific criterion/source/section citations. The consolidated list retains the distinct cited sections. A targeted publisher-date check confirmed the WHO page dates and corrected the MedlinePlus date from publication to update. The catalog hash and synthetic reference fixture binding were updated to reflect that metadata correction. Missing dates and ambiguous section-to-source assignments are omitted. The result's policy and hash identify the evidence projection. Provider output validation, scoring formulas and classification rules were preserved.

B01 questionnaire findings and B03 example permissions and transcript review are outstanding. B02 is outside the academic demonstration prerequisite and still gates clinical validation and broader deployment. B04 operations and appointments require independent confirmation. B05 still gates real provider use and separately gates unrestricted public analysis. QA01–QA03 remain blocked on reviewed fixtures. Actual audiovisual transcription and automated URL-to-transcript requirements remain unresolved. Existing E02/E03 observations retain their dispositions.

### Verification and handoff

| Check | Outcome |
|---|---|
| `npm run lint` | PASS, exit 0. |
| `npm run typecheck` | PASS, exit 0. Next route types and TypeScript checked in the credential-free copy. |
| `npm run test` | PASS, exit 0, 298 tests in 16 files. The first full run had 5 stale assertions against the new contract and labels. They were updated and the final suite passed. |
| `npm run build` | BLOCKED, exit 1. The initial Turbopack build could not fetch Fraunces and Geist. The network-enabled retry failed when its PostCSS worker could not bind a port (`Operation not permitted`). |
| `npm run build -- --webpack` | PASS, exit 0, on the credential-free copy. The 37-test evidence prebuild also passed. |
| `npm run test:e2e` | PASS, exit 0, 23 Chromium tests against the Webpack production build in 10.2 s. Includes route accessibility, 320 px reflow and the browser/server bundle boundary. |
| Local terminal guard checks | PASS. The authorized command with the credential unset returned `SERVICE_UNAVAILABLE` (exit 1). An extra argument returned usage (exit 1). The adapter was exercised only with mocked Gemini responses. |
| `git diff --check` | PASS, exit 0. |

Checks used Node 26.14.0. The Next.js and browser checks used a copy containing only the required project files and dependencies, with demo mode and an empty provider credential. Real provider verification, independent G04 audit, clinical review and owner acceptance were NOT RUN. Owner manual verification still covers Firefox, Edge, 200% zoom, visual comparison and assistive technology. No stage advance is recorded.


## E04 independent audit and owner acceptance — 2026-12-09

**G04 verdict: PASS WITH OBSERVATIONS.** The independently audited candidate on `feat/04-education-orientation` used baseline `ef00b56` and comprised 25 modified tracked files and four untracked files. Before acceptance preparation, all 29 file hashes, the working-tree status and the tracked diff matched the independent audit artifacts. The audit manifest SHA-256 is `9e0376e0201ddbe40b14247a2e952ab1776744ef97a89ced10c26b51d0095f9b`. This status record is the only post-audit candidate edit.

| Independent check | Result |
|---|---|
| Lint and typecheck | Both PASS |
| Evidence prebuild | 37/37 |
| Unit and integration | 298/298 across 16 files |
| Existing Chromium E2E | 23/23 |
| Independent Vitest adversarial probes | 10/10 |
| Independent Chromium browser probes | 3/3 |
| Client bundle isolation | 25 assets scanned, zero detected leaks |
| Local Markdown links | 92/92 |
| Candidate integrity | 29/29 files unchanged |
| New implementation defects | Zero Critical, High, Medium or Low |

The default Turbopack production build was blocked by environmental restrictions. A Webpack production build passed in an isolated audit copy using cached fonts. Hosted CI must confirm the unadapted default production build before integration.

The owner reported satisfactory manual E04 acceptance. Screen-reader verification remains scheduled for E05. A live Gemini request was neither authorized nor executed for this acceptance. The controlled real-provider demonstration is deferred to E05 and remains subject to B05 authorization and controls.

E04 is ready for integration subject to hosted CI. The public demo remains credential-free, and the controlled academic demonstration remains terminal-only. Professional approval is non-blocking for the academic prototype under D17. B01–B05, reviewed public fixtures, audiovisual transcription, historical observations and future E05/E06 work retain their recorded dispositions.

## E05 planning and preflight checkpoint — 2026-12-09

The owner requested `feat/05-quality-assurance` from clean main `d8ca9026e91f29a572590e642819180a089d601c`, which matched local `origin/main`. The branch name differs from the target in the implementation plan by explicit instruction. T038–T045 and G05 remain authoritative. The proposed local run, web demo assessment, consolidated QA and independent audit are work blocks within E05.

**Local demonstration preflight PASS.** A read-only inline probe with `env -i <Node 26.14.0> --conditions=react-server --input-type=module` used a simulated provider callback with `fetch` disabled and exited 0. One callback confirmed the fixed authored text and eligible inventory. Schema v1 resolved `sha256-10bd7c171a76cc86304599eed0a6ad711164fb6bddc5535131242cd9ddb0c300`, 12 clinical drafts, two verified WHO sources and zero approved criteria. The oracle expects two supported anxiety claims citing `anxiety-occasional` and `anxiety-physical`, with both claim-specific WHO sections, 0% unsupported and 100% coverage. The live outcome remains unverified. The terminal path allows one Gemini request per invocation, no retries, 30 seconds and 4,096 output tokens. Live QA31 is pending separate authorization and owner confirmation of account eligibility, current quota, applicable terms/data handling, USD 0 billing and private credential injection. `.env.local` was not accessed. No live request or full test/build campaign ran.

**Web demo assessment.** The reviewed fixture inventory is empty. QA01–QA03 remain BLOCKED on authorized reviewed inputs and, for video, transcript preparation and fidelity review. An authored academic-only web demo with precomputed catalog-backed results would need explicit owner authorization for audience and draft-evidence use. D17 authorizes the draft projection for the fixed local run. Preserve the reviewed fixture path and public fail-closed authorization. Authored examples cannot supply the missing canonical QA01–QA03 evidence without the required provenance and review.

**G05 handoff.** Reuse the G04 and earlier audit evidence for unchanged behavior. Follow up on the E05 accessibility and copy observations, focused demo and regression coverage, security/dependency review, scientific traceability and owner manual checks. T045 and an independent verdict remain pending. Request AGY review through the owner once the integrated E05 candidate and evidence are available, under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). E06 remains pending.

### E05-A authorized execution checkpoint — 2026-12-09

The owner authorized one live `gemini-3.5-flash-lite` request for the fixed authored example, zero retries and a USD 0 cap. The owner confirmed model availability on the Free tier, no billing account shown in Google AI Studio, and acceptance of the applicable data handling. Observed limits were 15 RPM, 250,000 TPM and 500 RPD. Current remaining quota was unverified. No invoice was inspected.

**BLOCKED.** A credential presence and format check under Node 26.14.0 returned `CREDENTIAL_UNAVAILABLE` (exit 0). `.env.local` was not accessed. The audited terminal command was not invoked. Actual requests, retries and provider errors were all zero, with USD 0 estimated spend for this checkpoint. No provider result, latency or token metrics are available. Structural and semantic comparison against the frozen oracle is NOT RUN. QA31 for this specific case remains BLOCKED until the owner can inject the credential privately for the authorized attempt. Broader B05 restrictions remain in effect. No implementation changes or commits.


### E05-A owner-executed result — PASS for the controlled case

The owner reported one authorized terminal invocation and a completed AI result. Both exact claims were supported, with the full catalog qualifications. The first used `claim-0-85`, including the source's separator space after the period. The frozen oracle used `[0,84)`. The second matched `claim-85-141`. Both spans remained unique and non-overlapping. The first cited `anxiety-occasional` (Panorama general) and the second cited `anxiety-physical` (Síntomas y características). The result contained one distinct `who-anxiety` source, both citation sections, two evaluated claims, 0% unsupported and 100% coverage. It reported `academic-demonstration-v1` and `sha256-10bd7c171a76cc86304599eed0a6ad711164fb6bddc5535131242cd9ddb0c300`.

The technical lead accepts the whitespace boundary variant and records QA31 PASS for this specific controlled case based on owner-supplied evidence. One request is attributed to the completed invocation. No retries were reported. Transport metrics were not independently observed. Latency and tokens are unavailable. Estimated cost was USD 0 under the owner-confirmed Free tier and no-billing configuration. No invoice was inspected. Clinical validity, general model accuracy and broader provider activation remain outside this result. B05 still applies to broader activation.


### E05-B implementation and focused verification — 2026-12-09

The credential-free `/verificar` demo now offers authored TikTok and Instagram scripts and a WhatsApp text. The TikTok script demonstrates support (0% unsupported, 100% coverage), Instagram demonstrates contradiction (100%, 100%), and WhatsApp demonstrates support and abstention (0%, 50%). Users can inspect the script before requesting its result. The result identifies itself as precomputed and without professional review. The `academic-static-v1` inventory uses exact selectors and catalog-derived explanations, source metadata and scoring. Stale or malformed data fails closed. Public provider authorization remains disabled, and the local terminal demonstration and reviewed approvals retain their separate policies.

Node 26.14.0 checks:

- `npm run lint` PASS, exit 0.
- `npm run typecheck` PASS, exit 0 in a credential-free temporary copy.
- `npm run test -- tests/integration/academic-web.test.ts tests/integration/academic-demonstration.test.ts tests/unit/demo-analysis.test.ts tests/unit/verification-view.test.tsx tests/unit/result-sources.test.tsx tests/integration/analyze-api.test.ts tests/unit/evidence.test.ts` PASS, exit 0, 115/115 in seven files. An intermediate projection refactor failed lint and typecheck before correction.
- `npm run build` BLOCKED locally, exit 1. Initial Turbopack build could not reach Google Fonts. The retry reached compilation but PostCSS worker port binding failed. Unadapted `npm run build -- --webpack` exited 1 parsing TypeScript CLI output. A Webpack production build with `experimental.useTypeScriptCli: false` only in the temporary copy passed, exit 0, with 37/37 evidence prebuild tests. Repository build settings were not changed.
- `npm run test:e2e -- --grep 'academic scenario|production demo sends|production verification assets|a valid but unknown'` PASS, exit 0, 4/4 in Chromium against that temporary production build. The new check covers keyboard preview and result focus, claim anchor navigation, citations and publication date, 320 px reflow and axe.
- `git diff --check` PASS, exit 0. No real provider requests, credential file access, commits or deployment.

QA01–QA03 and B03 retain their reviewed-fixture requirements. B01 questionnaire findings, B02 professional validation, B04 operational confirmation and original automated audiovisual transcription remain outstanding. Owner checks on Firefox, Edge, 200% zoom, approved visual composition and assistive technology remain pending. Full integrated regression and security review belong to E05-C. Request AGY's independent review through the owner at the integrated G05 checkpoint under AUDIT_STANDARD.md and QA_PLAN.md. G05 and E06 remain pending.


### E05-C consolidated verification — 2026-12-09

The uncommitted E05 candidate on `feat/05-quality-assurance` at `d8ca902` is ready for independent review. [QA_REPORT.md](QA_REPORT.md) records T038–T045, the QA01–QA32 matrix, defect corrections, manual acceptance instructions and pending evidence. Lint and strict typecheck passed. The full unit/integration suite passed 312/312, the evidence prebuild passed 37/37, the default credential-free Turbopack production build passed and the full Chromium suite passed 24/24. Full and runtime-only registry audits reported zero advisories. No live provider request was made.

E05-B's temporary Webpack adaptation used the TypeScript compiler API by setting `experimental.useTypeScriptCli: false`. It retained type diagnostics. The captured CLI output failure was reproduced at baseline under restricted execution, while the same probe returned valid JSON with the build permissions. E05-C used the unchanged repository configuration. Owner Firefox/Edge, screen-reader, visual and zoom checks remain pending. QA01–QA03 reviewed examples and transcripts remain blocked, and QA32 is deferred to E06. Request AGY's independent G05 audit through the owner using the QA report and the canonical audit standard. No gate, merge or deployment is authorized by this checkpoint.


### Independent G05 audit and post-audit refinement — 2026-12-09

AGY returned **PASS WITH OBSERVATIONS** for scoped technical verification and **BLOCKED** for canonical G05. [QA_REPORT.md](QA_REPORT.md#independent-audit-and-owner-functional-acceptance) records audit evidence and the seven owner-reported E05-B functional checks, all passed before quotation refinement. AUD-E05-01 and AUD-E05-02 have documentation corrections pending differential verification. The 153-file candidate manifest and 23-file delta matched before edits. The quotation refinement preserves authored source text and the platform/ID request.

Owner Firefox, Edge, 200% zoom and screen-reader checks remain pending. Accepting D19 as the bounded academic deliverable with the original B03 and QA01–QA03 requirements documented as open is a recommendation pending an explicit owner decision. No gate disposition is changed by this refinement.

### E05-E1 audiovisual link feasibility — 2026-12-09

The owner supplied the independent differential verdict **PASS** and closure of AUD-E05-01 and AUD-E05-02. The preserved differential manifest and delta matched 153/153 and 23/23 files with zero initially staged. The local checkpoint `31eb55946db51f75e955ff0b1704a0b807c2b2e7` over `d8ca9026e91f29a572590e642819180a089d601c` matches the audited bytes. Git authorship, message, whitespace, credential-pattern and attribution checks passed. D20 resolves the earlier D19 disposition question. D19 supplements the mandatory real URL flow.

[E05-E1 feasibility report](E05_E1_FEASIBILITY_REPORT.md) recommends authorized media resolution followed by separate transcript and verification requests. Gemini documents direct media file input. Audiovisual retrieval from TikTok and Reels page URLs remains unverified. Meta can expose media for eligible professional accounts. Approved TikTok media access and whether the owner accepts matching publisher-served media for the controlled case remain open. The locked SDK serialized 3/3 documented request shapes in an offline transport stub. No provider or social retrieval was run. Documentation is the only post-checkpoint change.

**Canonical G05 remains BLOCKED.** B03, QA01–QA03, audiovisual implementation/evidence and the owner manual checks remain outstanding. B05 gates further live use. Request AGY's independent review of the feasibility report through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). The next decision covers the two authorized videos and media sources, the controlled coverage and permission model, the separate USD 0 experiment authorization and the evidence projection. E06 remains pending.

### E05-E2 local acquisition preparation — 2026-12-09

Checkpoint `31eb55946db51f75e955ff0b1704a0b807c2b2e7` remains on `feat/05-quality-assurance`. D21 establishes local-first presentation acceptance. The acquisition procedure needs one approved original publication URL per platform. A manually provided recording or direct media URL is only a control.

**Preflight PASS, acquisition BLOCKED.** `python3 --version` reported 3.14.4 on Linux x86-64. `python3 -m pip --version` and `python3 -m ensurepip --version` exited 1 because the modules are unavailable. No yt-dlp, gallery-dl or full FFmpeg/ffprobe was found on PATH. The cached Playwright FFmpeg's `-formats` and `-decoders` showed no MP4 demuxer or audio decoder, and the cached Chromium executable reported version 159.0.8154.6. The temporary procedure passed `bash -n`. An offline synthetic `/usr/bin/time` plus `timeout` smoke check exited 0 and its scratch subdirectory was deleted. This evidence covers preparation, resource accounting and cleanup only.

The observed upstream yt-dlp source includes built-in TikTok challenge handling and Instagram alternate request paths. Configured zero retries alone do not enforce termination at the first access rejection. Require a reviewed, permitted extractor path and an offline rejection check before execution. Exact links, platform authorization, media rights and reference material are outstanding. No installation, media retrieval, Gemini request, implementation change or stage transition occurred. Request independent review through the owner before any acceptance verdict under [AUDIT_STANDARD.md](AUDIT_STANDARD.md) and [QA_PLAN.md](QA_PLAN.md). Canonical G05 remains blocked.

### E05-E2 owner-executed acquisition results

The owner reported two live acquisition CLI outcomes. These were supplied by the owner and were not independently observed. TikTok returned `access_denied` after 0.733 s with peak RSS 58,372 KiB. This is a reported denial during a live attempt, distinct from the earlier pre-execution limitation. The original CLI did not record the denial category. Stop on this result. Instagram returned `downloaded` for a 4,077,878-byte MP4 after 2.165 s with peak RSS 64,064 KiB. Extractor duration and codec fields were null. Post identity, audio presence and intelligibility, duration and decodable tracks remain unverified. The reported file acquisition supplies no evidence of permission for the retrieval method or rights to process the recording. Both remain unresolved.

The temporary CLI now reports fixed, sanitized denial categories and supports optional pre-cleanup review. Full ffprobe supplies independent stream and duration evidence. Local playback and operator comparison supply post identity and speech intelligibility evidence. The focused offline CLI tests passed, including mocked track/player and denial diagnostics. No live retrieval, Gemini request, application implementation change or gate advancement was made in this handoff. One inline Gemini transcription trial for the validated Reel remains subject to separate owner authorization, authorized acquisition and content rights, B05 data handling and a confirmed USD 0 setup. Canonical G05 remains open.

### E05-E3 Instagram audiovisual acquisition and transcription preparation

**Technical acquisition and playback PASS for the tested original Instagram Reel, owner-reported.** The owner supplied CLI output and a local playback screenshot and confirmed that the recording matched the original publication and contained intelligible audio. The downloaded MP4 was 4,077,878 bytes. Independent stream probing within the owner-run CLI reported 41.470708 seconds, H.264 video and AAC audio. Acquisition took 1.923 s and peaked at 63,880 KiB RSS. Extractor duration and codec metadata remained null. This handoff did not independently witness or repeat the live run.

The isolated one-request runner retains the fail-closed original-link acquisition path and independently checks the temporary MP4 tracks before inline submission. The acquisition regression suite, synthetic local H.264/AAC probe and mocked Gemini request checks passed. The owner-run transcription result remains NOT RUN. Technical acquisition success supplies no evidence of permission for the automated access method, recording and audio rights, or acceptance of Gemini Free-tier data handling. All three must be established separately, along with B05 authorization and a confirmed Free project without billing. No further live acquisition, provider request or application implementation change occurred. The audited checkpoint and canonical G05 disposition are preserved.


### E05-E3 owner-accepted Instagram acquisition and transcription — 2026-12-09

The owner reported, reviewed and accepted one live Instagram Reel acquisition and Gemini transcription run. These figures were supplied by the owner and were not independently observed by the implementer. Acquisition 2.278 s, transcription 7.202 s, total 9.721 s. Media 4,077,878 bytes, 41.470708 s, H.264 video and AAC audio. The transcript had 10 segments. Tokens: prompt 3,855, output 534, total 4,389. The owner compared the transcript with the original audio, which is a clear AI-generated Spanish voice without a pronounced accent, and confirmed its accuracy. **Fidelity PASS, owner-accepted for this specific publication only.** This supersedes the earlier "NOT RUN" disposition of that transcription. It does not generalize to other publications or voices and does not close B03, QA01–QA03, D20, F02 or canonical G05. No further transcription feasibility samples are required at this stage.

### E05-E4 Instagram integration implementation — 2026-12-09

Implemented on `feat/05-quality-assurance` (checkpoint `31eb559` preserved, nothing committed, pushed, merged or deployed) under D23–D26. No live acquisition or Gemini request was made. TikTok was not investigated.

- Python tool: `tools/media-acquisition/{adapter,acquire,test_acquire}.py` and `fetch-ytdlp.sh`, copied from the validated isolated implementation. Changes are limited to the yt-dlp location, a caller-owned `--scratch-dir` and an independent `--probe` gate (finite duration, H.264 video and AAC audio). Fail-closed behavior, the 5 MiB ceiling, zero retries and the 45 s deadline are unchanged. The pinned yt-dlp asset (SHA-256 `72dc239e…b26d`) is untracked. The isolated `verify_adapter.py` replay was not ported because it also fails against the original isolated copy in this environment (`socket.bind` audit event, not investigated).
- TypeScript: `src/lib/media/` (canonical Reel URL, acquirer, transcript freezing, local authorization, errors), `src/lib/providers/gemini-transcription.ts` (the validated request contract), `gemini-response.ts` (response envelope checks shared with the analysis adapter), `src/lib/analysis/live-media.ts`, and handler, route, validator, result label and URL hint changes. The shared validator now accepts the `/reels/` path.
- Checks (Node 26.14.0): `npm run lint` exit 0. `npm run typecheck` exit 0. `npm run test` 424/424 in 23 files (312 before, 112 new). `npm run build` exit 0 with no warnings. `npm run test:e2e` 24/24 in Chromium. `npm run test:acquisition` 4 PASS groups, exit 0.
- Remaining: exact URL enrollment, platform access permission, content-processing rights, provider data-handling acceptance and B05 authorization for any live run. A first owner-executed live end-to-end run of the integrated flow is NOT RUN. TikTok, B03, QA01–QA03, D20, F02, canonical G05, hosting and owner manual checks remain open. Request AGY's independent review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md).


### E05-E4 follow-up — codec contract and adapter regression — 2026-12-09

- **Codec coupling:** the Python `--probe` gate now requires only a finite duration plus a video and an audio track and reports codecs. The H.264/AAC allowlist moved to `src/lib/analysis/live-media.ts` as the set with transcription evidence (the owner-accepted Instagram run). Other codecs, including H.265, return unavailable with no Gemini request. H.265 transcription compatibility is not claimed and TikTok acquisition was not implemented.
- **`socket.bind` event:** the system `python3-urllib3` in `/usr/lib/python3/dist-packages` is imported by yt-dlp's optional-dependency probe. Its import binds a throwaway IPv6 socket to `::1` port 0 to detect IPv6 support and swallows any error. The replay's audit hook recorded the attempt even though urllib3 caught the exception it raised. `verify_adapter.py` is restored with one narrow exemption for exactly that loopback port 0 bind. Connect, send, name resolution and every other socket event remain forbidden, and the report counts the probe (1). All 10 denial and control cases pass with 0 real network events. `npm run test:acquisition` now runs both Python checks.
- Checks: focused Vitest (media acquirer, live-media integration, transcript) 63/63, `npm run test:acquisition` exit 0, lint and typecheck exit 0. The full regression suite and build were not repeated because only the files above changed.


### E05-E4 first owner-run live failure and diagnostics — 2026-12-09

The owner's first integrated live Instagram analysis returned HTTP 502 `PROVIDER_ERROR` (generic message, `no-store` present). The cause is **not yet identified**. Offline findings:

- A byte-for-byte comparison, using the same stubbed transport, of the validated `transcribe.mjs` request and `gemini-transcription.ts` showed identical URL, redirect mode, header names and body. The request contract is not the difference.
- One divergence from the validated behavior was found and corrected narrowly: the shared response parser rejected a content part that carries only a `thoughtSignature` (no `text`), while the validated code read only text parts. Such a part is now accepted and ignored. Other part kinds (for example function calls), non-STOP finish reasons, refusals, empty text and invalid JSON still fail. This is a plausible but unconfirmed cause.
- Other 502 sources in the integrated path are legitimate output-validation failures: transcription segment validation, transcript normalization (blank or control characters) and the verification checks (unresolved quotation span, status/explanation mismatch, criterion unknown, wrong topic or duplicated, overlapping claims). Their relative likelihood cannot be determined offline.
- Sanitized per-stage diagnostics were added (see the technical specification). The next owner-run attempt will identify the failing stage and category.
- **Test-isolation incident:** while this follow-up was being developed, one focused test run exercised the published route with the owner's real `local/live-media.json` present, because the test was not hermetic. That run performed one real Instagram acquisition from this machine. Its Gemini calls were stubbed and rejected, so no Gemini request or key use occurred, and temporary media was deleted. The tests now run in an empty working directory and cannot read an owner enrollment file. No other live request was made.
- Checks: `npm run test` 443/443 across 24 files, `npm run lint` and `tsc --noEmit` exit 0. Build, e2e and acquisition checks were not repeated because the changes do not touch them.


### E05-E5 Faster-Whisper feasibility and handoff — 2026-12-09

**Context.** Two owner-run integrated Instagram transcription requests returned upstream HTTP 503 from Gemini, after acquisition and codec validation succeeded. The earlier 502 cause was never isolated. The owner then ran a local Faster-Whisper experiment so that Gemini could be reserved for scientific verification. This section records what this session could verify on disk. It did not observe the live run.

**Isolated experiment (outside the repository, nothing under it is tracked).** `/home/josea/verificamente-whisper-e05-e5/`:
- `whisper_runner.py`: `small` model, CPU, INT8, Spanish forced, VAD on, two passes per run (cold then warm inference). It acquires through the repository's unmodified `tools/media-acquisition/acquire.py` into a runner-owned scratch directory that is always deleted. It outputs the application's `MediaTranscript` shape (`{status, segments:[{start,end,text}]}`) to `out/transcript.json` (mode 0600) and prints metrics only. It accepts only `https://www.instagram.com/reels/Dfv1Bkcs0Ls` with `--authorized-local-test`, and has no Gemini call or fallback.
- `fetch_model.py` (weights from `Systran/faster-whisper-small`), `requirements.txt`, `README.md` (owner commands), `tests/test_runner.py` (offline, fake model, passed when written).
- `venv/` (Python 3.14.4, 397 MB) and `models/faster-whisper-small/` (464 MB, `model.bin` 483,546,902 bytes).

**Verified on disk.** The experiment succeeded end to end: `out/transcript.json` exists with status `transcribed`, 9 segments ending at 40.32 s for a 41.470708 s clip. Installed versions: faster-whisper 1.2.1, ctranslate2 4.9.2, onnxruntime 1.32.0, tokenizers 0.23.3, huggingface_hub 2.6.0 and **av 18.1.0**.

**PyAV compatibility correction.** PyAV 19.0.2 (the untested pin in `requirements.txt`) failed with `TypeError: open() got an unexpected keyword argument 'metadata_errors'`, because Faster-Whisper 1.2.1 passes `metadata_errors` to `av.open`. The owner installed av 18.1.0, which resolved it, and the experiment then succeeded. `requirements.txt` still says av 19.0.2 and must be changed to `av==18.1.0`.

**Owner-executed benchmark** (supplied by the owner, not independently observed). Faster-Whisper 1.2.1, Python 3.14.4, multilingual `small`, CPU, INT8. Model disk footprint 486,217,505 bytes. Acquisition `downloaded` in 2.600 s (4,077,878 bytes, H.264 video, AAC audio, 41.470708 s). Model load 0.784 s. First inference 4.266 s (RTF 0.103), second 4.063 s (RTF 0.098), mean 4.1645 s. Total experiment time including both passes 11.893 s. Peak RSS 867,348 KiB. Transcript: 9 Spanish segments, status `transcribed`. Gemini transcription requests: 0.

**Comparison with Gemini.** The accepted Gemini transcription took 7.202 s, so the mean Faster-Whisper transcription latency is about 42.2% lower. Both passes used one loaded model, so they are not independent cold-start and warm-start process benchmarks. The owner compared the Faster-Whisper transcript with the previously accepted Gemini transcript and found no material omission, semantic difference or incorrect numerical value. **Comparative fidelity PASS for this tested publication only.** It is not an independent audio review or a general accuracy guarantee, and it does not close B03 or QA01–QA03.

**Uncommitted implementation state** (branch `feat/05-quality-assurance`, checkpoint `31eb559` preserved, nothing committed: 19 modified and 14 untracked entries including the owner's earlier doc edits). E05-E4 work, all unit and integration tests passing at last run (443/443, lint and typecheck clean):
- `tools/media-acquisition/{acquire,adapter,test_acquire,verify_adapter}.py`, `fetch-ytdlp.sh`, and an untracked git-ignored `yt-dlp` asset.
- `src/lib/media/{acquire,diagnostics,errors,instagram-url,local-authorization,transcript}.ts`.
- `src/lib/analysis/{live-media,analyze-handler,verify-content}.ts`, `src/lib/providers/{gemini-transcription,gemini-response,gemini-analysis,analysis-provider}.ts`, `src/lib/validation/analyze-request.ts`, `src/app/api/analyze/route.ts`, `VerificationDesk.tsx`, `ResultView.tsx`.
- Tests: `tests/unit/{media-acquire,gemini-transcription,instagram-url,live-media-transcript,live-media-diagnostics,local-authorization}.test.ts`, `tests/integration/live-media.test.ts`, `tests/fixtures/media/fake-acquire.mjs`.
- `local/live-media.json` (owner's git-ignored enrollment file) is still present and enables live media whenever `ANALYSIS_MODE=ai`. Remove it when not testing. D23–D26 and the E05-E4 sections above describe the design.

**Remaining work for a fresh session.**
1. D27 is decided (Whisper primary, Gemini selectable, no automatic fallback). Provider selection must be explicit server-side configuration, never request-controlled.
2. Add a local Whisper transcription stage behind the existing `RequestTranscription` type in `src/lib/analysis/live-media.ts` and `src/lib/media/`, run through the isolated runner's logic with a fixed interpreter, argument array, scrubbed environment, bounded output, deadline and cleanup. Gemini then performs verification only. Re-use `transcriptToContent` and the diagnostics, and update the budget in D26, which assumed Gemini transcription.
3. Gemini 503 remains unexplained. Capture the `[live-media]` console lines on the next attempt if Gemini transcription is retained.
4. Update the Whisper venv pin, B05 and data-handling statements (local transcription sends no media to Google), plus QA_PLAN and TECHNICAL_SPEC for the new provider.
5. Still open from earlier: TikTok, B03, QA01–QA03, D20, F02, canonical G05, independent AGY review, owner manual checks.

### E05-E6 D27 local Faster-Whisper implementation — 2026-12-09

Implemented on `feat/05-quality-assurance` (checkpoint `31eb559` and all earlier uncommitted work preserved; nothing committed, pushed, merged or deployed). No live platform or Gemini request, no benchmark, no TikTok or hosting work.

**Changes.** `tools/transcription/{whisper_transcribe.py,test_transcribe.py,fetch_model.py,requirements.txt}` (runner ported from the isolated experiment; `av==18.1.0`; one pass; local weights only; socket audit hook); `src/lib/media/{whisper-transcription,transcription-provider}.ts`; `src/lib/media/acquire.ts` (`runChild` exported with a configurable output bound); `src/lib/analysis/live-media.ts` (server-owned provider resolution before acquisition, provider-aware track check, 130 s budget); diagnostics stage `provider_selection`; Spanish data-handling note in `VerificationDesk.tsx`; tests `tests/unit/whisper-transcription.test.ts`, `tests/fixtures/media/fake-whisper.mjs`, additions to `tests/integration/live-media.test.ts`; docs `TECHNICAL_SPEC.md`, `QA_PLAN.md`, `README.md`, `THIRD_PARTY_NOTICES.md`, `.env.example`, `package.json` (`test:transcription`), `.gitignore`.

**Local setup (git-ignored, not committed).** `tools/transcription/venv` and `tools/transcription/models/faster-whisper-small` are symlinks to the existing `/home/josea/verificamente-whisper-e05-e5/` installation, so no reinstall or download was needed. The experiment's `requirements.txt` still lists av 19.0.2 outside the repository and is unchanged. Provider selection is `LIVE_TRANSCRIPTION_PROVIDER` (unset = whisper, `gemini` = alternative, other = unavailable); requests cannot influence it.

**Evidence (this session).** `npx vitest run`: 473/473 passed (25 files), including one real offline Whisper inference on synthetic 3 s audio (`no_intelligible_speech`). `npm run lint`, `npm run typecheck` clean. `npm run test:acquisition` and `npm run test:transcription` passed. Integration tests stub `process.cwd` to an empty directory and `fetch` to reject, so they cannot read `local/live-media.json` or reach a platform or Gemini.

**Not done / still open.** Independent AGY review not requested. No live end-to-end run with Whisper (owner-executed). Missing-dependency path is covered by the system-Python runner test and mocked TypeScript tests, not by uninstalling the real venv. Open from earlier: TikTok, B03, QA01–QA03, D20, F02, canonical G05, owner manual checks. Data handling: with Whisper the media never leaves the machine and only transcribed text goes to Gemini; the Gemini alternative sends media to Google. `local/live-media.json` still enables live media when `ANALYSIS_MODE=ai`.

### E05-E7 Scientific verification quality diagnosis — 2026-12-09

Read-only diagnosis. No implementation code changed, no live platform or Gemini request, no catalog change. Probes ran as a temporary Vitest file against the real `prepareSourceSegments`, `resolveSegmentedClaimSpan`, `transcriptToContent`, `verifyEnrolledTranscript` and `loadLocalLiveMedia` with scripted provider outputs; the file was deleted afterwards. Nothing about real Gemini behavior could be measured offline.

**Owner acceptance observations (owner-reported, not independently observed).** The integrated Faster-Whisper primary flow processed real Instagram publications. A triceps publication returned HTTP 200 in 16.4 s with a correct out-of-domain result, and the owner confirmed no scratch directories remained. A sleep publication worked through both `/reel/` and `/reels/` forms (initial runs 17.1 s and 11.8 s). Over four sleep-publication analyses, three returned zero claims and one extracted an incomplete cortisol-related claim classified as insufficient evidence. A third publication returned zero claims; whether it falls inside the scientific catalog has not been established. A later triceps request failed during Gemini verification with upstream HTTP 503, returned as HTTP 502. Registering five enrollment entries returned HTTP 422. These are single-owner runs on a few publications. They show the flow works end to end and that outcomes vary; they are not an accuracy or recall measurement, and no scientific conclusion about any publication is drawn.

**Confirmed by probe (deterministic).**
1. **F1 (medium): Whisper segment boundaries become sentence boundaries.** `transcriptToContent` joins segments with `\n`, and `Intl.Segmenter` splits there. `"Cuando duermes mal durante varias noches,"` / `"el cortisol aumenta y eso puede provocar ansiedad."` becomes two source segments. A quote across them resolves only if it contains the literal `\n` (true); the natural space-separated form fails (`span_unresolved`, false). A sentence split over three Whisper segments cannot be quoted whole because `MAX_CLAIM_SEGMENTS` is 2 (false), so only a fragment such as `"durante semanas aumenta el cortisol\ny eso favorece…"` validates. This is a plausible mechanism for incomplete quotations and for whole-request 502s, but it is unproven that it caused the owner's observed cortisol claim, because the transcripts were not seen.
2. **F2 (medium, availability): validation is all-or-nothing.** One unresolvable quote voids valid claims in the same response (`span_unresolved`), and nested claims (`"…palpitaciones"` plus `"palpitaciones y sudoración"`) fail the whole analysis (`claim_overlap`). This is fail-closed by design and is not weakened by any proposal here. It does mean one model slip becomes HTTP 502 for the whole analysis.
3. **F3 (low): the validator cannot detect an incomplete quotation.** Any exact, unique substring passes, including a fragment without its antecedent (`"Eso causa ansiedad."` after `"El cortisol sube de noche."` validates as `insufficient_context`). That result is honest and correctly abstains, but the displayed `originalText` lacks the context a reader needs.
4. **F4 (low-medium): the enrollment file is rejected whole above three raw entries.** Four or five entries load nothing (`loadLocalLiveMedia` returns undefined), and six raw entries that dedupe to three also fail. The handler then treats every URL as not enrolled, so the response is 422 `CONTENT_UNAVAILABLE`, indistinguishable from an unenrolled link, and nothing is logged.
5. **F5 (low): sentence segmentation handles only titles.** `Aprox. 3.5 millones…` splits after `Aprox.`; `Dr.` is handled. Impact on claims is minor.
6. **F6 (low-medium): a missing `GEMINI_API_KEY` is discovered late.** The handler checks only `ANALYSIS_MODE=ai`; the key is checked inside the Gemini verification call, so with Whisper primary a platform acquisition and a transcription run before `SERVICE_UNAVAILABLE`.
7. **F7 (medium, observability): zero-claim cases cannot be told apart.** Diagnostics log stage, outcome and duration only. An empty or short transcript (VAD dropped speech) and a model that returned `claims: []` look identical, so the three zero-claim sleep runs cannot be attributed to transcription or verification.

Checks that behaved correctly: supported, partial, unsupported, insufficient-evidence and out-of-domain scripted outputs all validated and scored as specified (4 claims, 3 evaluated, coverage 75%; out-of-domain gives zero claims and N/D; insufficient-only gives coverage 0); exact period-less quotes resolve; a repeated sentence quoted verbatim in one segment resolves; criterion topic mismatches are rejected.

**Hypotheses (not confirmed; need an owner-run measurement).**
- H1: Run-to-run variance (3 zero versus 1 insufficient on the same publication) comes from sampling. The request sets no temperature or seed and runs `gemini-3.5-flash-lite`. Not measurable offline.
- H2: The prompt leaves the boundary between "out of scope" and "relevant but no criterion" to model judgment. It says to extract claims "about anxiety or depression" and exclude "out-of-scope topics", yet a statement linking sleep or cortisol to anxiety could be read either way. The catalog has no sleep or stress criterion, so zero claims on sleep content may be correct behavior under the current scope. The prompt has no worked examples, no decision order, and no instruction for pronouns or antecedents.
- H3: `maxOutputTokens: 4096` could be consumed by model thinking and end with `finish_not_stop`. No such failure was reported; the 503 is an upstream capacity error.
- H4: Whisper VAD or music may drop speech in some publications. Unverified.

**Provider-specific assumptions for an alternative verification provider.** The seam `RequestAnalysis` (`instructions`, `data`, `schema`, `signal` to `untrustedOutput`) is provider-neutral, and quotation, criterion, status and scoring checks run server-side, independent of the provider. Gemini coupling sits in: the default `requestGeminiAnalysis` in `analyze-handler.ts`; `ANALYSIS_MODE`, `GEMINI_API_KEY`, the 30 s deadline and 4,096 tokens hard-coded in the provider; the model id; `z.toJSONSchema` output sent as `responseJsonSchema` (an alternative may support a different JSON Schema subset); `gemini-response.ts` envelope handling (`finishReason`, thought parts); diagnostics categories and the Spanish UI note naming Gemini; and the `MediaTranscript` type exported from `gemini-transcription.ts` but consumed by `transcript.ts` and the Whisper stage. The English instructions with Spanish data, and the all-or-nothing validation, are also tuned to one model and would need re-measurement.

**Upstream 503 mapping.** `PROVIDER_ERROR` (HTTP 502) is returned for any upstream failure including 429 and 503, with one attempt by D26. The message invites a retry, so behavior is acceptable; the status code is less accurate than `SERVICE_UNAVAILABLE`.

**Proposed minimal corrections (not implemented; owner decides).**
| # | Fix | Addresses | Notes |
|---|---|---|---|
| P1 | In `transcriptToContent`, join a segment with a space when the previous one does not end in `.`, `?`, `!` or `…`, else `\n` | F1 | Probe: both example sentences become single quotable segments. Quotation validation untouched. Deterministic and testable offline. |
| P2 | Add sanitized counts to diagnostics: segments and characters at normalization, proposed claim count at verification | F7 | Integers only, no content. Separates transcription loss from model zero-claims. |
| P3 | Raise the enrollment limit (for example 10, still within 4 KiB), count after canonical deduplication, and log a sanitized `enrollment_rejected` reason | F4 | Changes the D24 and TECHNICAL_SPEC "one to three entries" text; owner approval needed. |
| P4 | Check the verification key during `provider_selection` | F6 | Avoids a wasted platform request. |
| P5 | Prompt revision with an explicit decision order (relevant to anxiety or depression, then criterion applicable, then `no_applicable_evidence`, otherwise exclude), an antecedent rule (include the preceding sentence within the 2-segment limit or use `insufficient_context`), and a few synthetic Spanish examples | H2, F3 | Must be validated by an owner-run set of live requests; cannot be validated offline. |
| P6 | Map upstream 429 and 503 to `SERVICE_UNAVAILABLE` | accuracy of 503 report | Any retry would conflict with D26 and needs an explicit owner decision. |
| P7 | Move `MediaTranscript` to a provider-neutral module and read verification settings (model, deadline) from one provider config | provider portability | Refactor only; do before adding a second verification provider. |

Not proposed: relaxing exact-quotation, overlap or criterion checks, silently dropping invalid claims, or expanding the catalog. Partial results after a rejected claim would be a product decision.

**Recommended order.** P1 and P2 first (small, offline-testable, remove the leading mechanism and the blind spot), then an owner-run repeat of the sleep publication to re-measure variance, then P5 if zero-claim or fragment results persist. The third publication's catalog applicability needs a human judgment from the owner or the qualified professional, not from this diagnosis.

### E05-E8 Scientific pipeline corrections and provider portability — 2026-12-09

Implemented the owner-approved P1–P7 corrections from the E05-E7 diagnosis on `feat/05-quality-assurance`. Checkpoint `31eb559` and all earlier uncommitted work preserved; nothing committed, pushed, merged or deployed. No live platform, Gemini or Groq request, no catalog change, no UI redesign, TikTok or hosting work. D27 and the Whisper integration are unchanged. Groq is not implemented.

**Confirmed corrections.**
- **P1/F1 normalization.** `normalizeTranscript` (`src/lib/media/transcript.ts`) joins fragments with a space, or a newline only after a closed sentence, and returns the original timestamps and UTF-16 offsets as provenance. A sentence over two or three fragments is one grammatical segment and quotable whole; the two-segment limit and exact-quote checks are unchanged. Previously a space-separated quote across two fragments failed with `span_unresolved`.
- **F5 abbreviations.** `Aprox.`, `pág.`, `fig.`, `Lic.`, `Ing.` and similar no longer split sentences. `etc.` deliberately still can.
- **P2/F7 diagnostics.** Aggregate integer counts per stage (original segments, normalized characters, source segments, proposed, validated, evaluated and insufficient claims), kept alongside timings and categories. Tests assert that no claim text, transcript, URL or key is logged.
- **P3/F4 enrollment.** Limit of three applies to unique canonical publications (`/reel/` and `/reels/` count once); raw entries are bounded at ten; file-size, permission and authorization checks unchanged; refused files log a closed reason. This changes the earlier "one to three entries" wording, now updated.
- **P4/F6 preflight.** `provider_selection` verifies the verification-provider configuration (`geminiConfigured`) before acquisition; a missing or malformed key returns `SERVICE_UNAVAILABLE` with no acquisition or transcription and no key logged.
- **P5 prompt.** Explicit decision order (out-of-domain, relevant without applicable evidence, evaluable), semantically complete quotations including antecedents, four synthetic Spanish examples. Catalog, classification semantics, exact validation and abstention policy unchanged. **Live model-quality acceptance is pending**; offline tests only check wording and deterministic validation, and cannot show that the model follows it.
- **P6 mapping.** Upstream 429 and 503 now return `SERVICE_UNAVAILABLE` (HTTP 503) through `providerFailure`; other upstream failures stay `PROVIDER_ERROR`; inaccessible media stays `CONTENT_UNAVAILABLE`. No retry or fallback.
- **P7 portability.** `MediaTranscript`, `RequestTranscription` and shared timing validation moved to `src/lib/media/transcript-contract.ts`; Gemini and Whisper both use it. `RequestAnalysis` and the verification engine are unchanged. Remaining Gemini-specific code: the two Gemini adapters, `gemini-response.ts`, hard-coded model id and deadlines, and the default wiring and UI copy naming Gemini.
- Build hygiene: two Turbopack whole-project-tracing warnings from the E05-E6 Whisper install check were removed.

**Evidence (this session).** `npx vitest run`: 497/497 passed (26 files; was 473). `npm run lint` and `npm run typecheck` clean. `npm run build` succeeded with no warnings. `npm run test:acquisition` and `npm run test:transcription` passed. Integration tests keep `process.cwd` on an empty directory and `fetch` rejecting, so they cannot read `local/live-media.json` or reach a platform or provider.

**Remaining limitations.** Prompt effectiveness and run-to-run variance (E05-E7 H1, H2) are unmeasured. A transcript with no terminal punctuation at all stays one long grammatical segment, so a claim in it cannot be isolated from neighboring ones. Verification stays all-or-nothing by design. A fragment-only quote remains possible when no antecedent exists in the source. Gemini verification is still the only verification provider. No independent AGY review requested. Open from earlier: TikTok, B03, QA01–QA03, D20, F02, G05, owner manual checks.

### E05-E8.1 Transcript visibility and scientific observability — 2026-12-11

Implemented on `feat/05-quality-assurance` at `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, over approved main `d8ca902`. The initial working tree had 23 modified tracked files, 16 untracked entries and zero staged changes. The intervention is uncommitted and preserves the earlier E05 work.

Completed enrolled audiovisual responses provide the exact normalized verification input and the selected provider as `transcript: { content, provider }`. Both result layouts show it in a collapsed plain-text disclosure with an unreviewed-transcription notice and clipboard feedback. The Instagram form describes the default local transcription and the explicit Gemini alternative, which sends the clip to Google. Results remain `no-store`. The current result holds the transcript transiently, and reset or replacement removes it. Clipboard writes occur only on explicit copy. Authorization, provider call count, diagnostics, quotation, provenance and scoring behavior retain their existing controls.

**Automated evidence (PASS).** `npm test -- -t '^(?!.*transcribes synthetic media offline with the real runner)'` passed 497 tests across 26 files with one real offline inference case skipped for the mocked-provider scope. `npm run test:e2e -- --workers=2` passed 26/26 in Chromium, including keyboard expansion, safe rendering, exact copy with a mocked clipboard, success and failure announcements, 320 px reflow and reset/replacement. `npm run lint` and `npm run typecheck` exited 0. `ANALYSIS_MODE=demo GEMINI_API_KEY= NEXT_TELEMETRY_DISABLED=1 npm run build` exited 0 with 37/37 evidence prebuild tests passing. `git diff --check` and `git diff --no-index --check /dev/null "$path"` on the four touched untracked files produced no whitespace diagnostics. The first Vitest run exposed a Zod schema compatibility issue, corrected before the passing run, and hit subprocess restrictions, resolved with execution permission. The first Chromium run passed 25/26 and the rerun passed after correcting a missing await in a test assertion.

**Pending.** Owner-led comparison with authorized audiovisual material, Firefox, Edge, 200% zoom, visual and assistive-technology checks were not run. No live acquisition or provider requests were made. Scientific live acceptance, TikTok acquisition, B02 clinical validation, B03, QA01–QA03, D20, F02 and canonical G05 remain open. Independent consolidated review was not requested under the E05-E8.1 assignment.

### E05-E8.2 UX refinement, error transparency and responsible use — 2026-12-11

Implemented on `feat/05-quality-assurance` at `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, over the earlier uncommitted E05 work, which is preserved. Nothing was committed, pushed, merged or deployed. No live acquisition or provider request. Scientific prompt, evidence catalog, scoring, classification, authorization, TikTok acquisition, operational limits and dependencies are unchanged.

**Confirmed defects (owner-observed or found in code) and corrections.**
- Every acquisition failure reached the page as one generic message. Errors now carry an optional closed `reason` with Spanish explanation, next step and recovery action (TECHNICAL_SPEC §4). Codes and HTTP statuses are preserved, with one exception: a download stopped by the size ceiling used to surface as 503 and is now 422 `media_too_large`.
- An oversize file could not be told apart from a missing one: the pinned yt-dlp refuses it quietly (`no_media`), and a write stopped by `RLIMIT_FSIZE` reported `acquisition_failed`. `acquire.py` now reports `too_large` in both cases.
- The page said results were precomputed with no live analysis even when it processed enrolled Reels. `/verificar` is now rendered per request and describes demo or local live behavior, including where data goes for Faster-Whisper and for the Gemini alternative.
- The methodological badge is now a short label plus one sentence; the evidence identifier is shortened with a disclosure to read and copy the full SHA-256. Digest and provenance are unchanged.
- The zero-claim transcript was confined beside the illustration. It now spans the panel, has line spacing, a focus ring clear of the metadata, a copy control above the text and a focusable scroll region. The text is byte-identical.
- New responsible-use section with an original SVG after every finished verification. It replaces the earlier guidance strip. Artwork and composition await owner approval.

**Current limits.** Listed with enforcement points in TECHNICAL_SPEC §6: 5 MiB file size, **no duration limit**, 45/50 s acquisition, 40 s local transcription (30 s Gemini), 5,000-character transcript, 30 s verification, 130 s total.

**Unresolved hypotheses.** The cause of the failed 160 s and 109 s publications is not confirmed. The one recorded sample (4,077,878 bytes for 41.47 s, about 96 KiB/s) would put them near 15 MiB and 10 MiB, above the ceiling, but bitrate varies by publication. A re-run will now name the cause. The zero-claim result on the 52 s publication is a separate scientific-extraction question and was not investigated.

**Proposed operational limits (not implemented, owner decides).** The proposed 25 MiB and 5 minutes should not be adopted together yet.
1. Confirm the cause of the two failures first.
2. If it is size, adopt 20 MiB with a 180 s duration limit, checked from the ffprobe duration before transcription, with a new `media_too_long` reason. Keep all deadlines.
3. Reconsider 25 MiB and 300 s only after measuring on the owner's machine.

| Concern | Effect of a larger limit |
|---|---|
| Memory | The clip is held in Node memory. Whisper peaked near 850 MiB RSS on a 41 s clip; longer audio was not measured. |
| Temporary storage | One clip at a time in `/tmp` (acquisition scratch is removed before the transcription copy is written). `RLIMIT_FSIZE` must rise with `MAX_BYTES`. |
| Download time | 25 MiB needs about 4.7 Mbit/s sustained to finish within 45 s. |
| Local transcription | At the measured real-time factor of about 0.1, 300 s of audio takes about 30 s plus model load, too close to the 40 s deadline. 180 s takes about 19 s. |
| Gemini alternative | Base64 adds a third to the request size. Verify the current inline-media limit first. 4,096 output tokens may truncate a long timestamped transcript, and the 30 s deadline is unmeasured at that length. Keep 5 MiB for this provider until verified. |
| Transcript and verification | Five minutes of fast speech can exceed 5,000 characters, which is refused, not truncated. More claims also press the 20-claim and 4,096-token bounds. |
| Cleanup | Existing cleanup covers success, failure, timeout and cancellation. A killed server process can still leave a larger `/tmp/verificamente-*` directory. |
| End-to-end budget | 130 s covers the current stage deadlines. Any longer deadline must raise it. |

**Automated evidence (PASS).** `npm run lint` and `npm run typecheck` exit 0. `npm test -- -t '^(?!.*transcribes synthetic media offline with the real runner)'`: 549 passed, 1 skipped (real offline inference), 27 files. `npm run test:acquisition` and `npm run test:transcription` passed. `ANALYSIS_MODE=demo GEMINI_API_KEY= NEXT_TELEMETRY_DISABLED=1 npm run build` succeeded. `npm run test:e2e -- --workers=2`: 30/30 Chromium. `git diff --check` clean. Automated screenshots with mocked responses were inspected once for rendering defects; this is not the owner's visual review.

**Pending owner checks.** Re-run of the three enrolled publications (authorized live use), visual approval of the new section and illustration, Firefox, Edge, 200% zoom, keyboard and screen reader. Independent review not requested. E05-E9 not started. G05, scientific live acceptance, TikTok acquisition, B02, B03, QA01–QA03, D20 and F02 remain open.

### E05-E8.3 — Media Acquisition Limits and Resource Budget — 2026-12-11

**Git handoff.** `feat/05-quality-assurance`, approved main `d8ca9026e91f29a572590e642819180a089d601c`, preserved checkpoint and current HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Started with 30 modified tracked and 42 untracked files. Finished with 30 modified tracked and 44 untracked files, zero staged changes, and no commits, pushes, merges or deployments. Existing work is preserved. The two new files are `tools/media-limits.json` and `src/lib/media/media-file.ts`.

**Implementation.** Replaced the 5 MiB shared ceiling and unrestricted duration with inclusive 20 MiB local and 5 MiB Gemini ceilings and an inclusive 180 s verified duration. Exact selected-format size and the downloader's HTTP size check can refuse before writing. The OS ceiling, independent post-download check, Node file validation, and transcription checks use the same profile. Size estimates and extractor duration are advisory. FFprobe checks actual container and track durations before transcription. An explicit downloader refusal or structured `EFBIG` confirms a failed size check. An unknown error after a partial write at the ceiling remains generic. The downloader favors a smaller eligible combined MP4 rendition and retains the original authorized publication identity. A lower inherited file-size limit fails closed as an acquisition failure. Adapter access rules, TikTok integration scope, and zero retries or fallback are preserved.

The server uses one private scratch file and awaits removal after acquisition or transcription settles. Local Whisper decodes the first audio track to bounded PCM without reading the video into Node or creating a second clip. Gemini only encodes the bounded file when explicitly selected and checks the complete serialized inline request. A 5 MiB file encodes to 6,990,508 Base64 bytes before JSON, the prompt and schema. The application retains the 5 MiB raw-file cap and requires the complete request to be below 20,000,000 bytes under the conservative inline-video guidance. The typed public reasons distinguish media size, duration, Gemini media and serialized payload limits, stage timeout, invalid media, access denial and generic failures. Error responses remain `no-store` and diagnostics carry only sanitized codes, timings and counts. [Google video guidance](https://aistudio.google.com/docs/video-understanding#inline-video) · [Google file input methods](https://aistudio.google.com/docs/file-input-methods#method-comparison)

The normalized audiovisual transcript ceiling is 8,000 UTF-16 units (previously 5,000), while the pasted-text ceiling is 5,000. The exact normalized text reaches verification and transcript disclosure together. Over-limit speech is refused in full. Scientific instructions, segmentation and quotation rules, evidence, scoring, 20-claim maximum and configured 4,096-token output budgets are preserved. D26/D27 deadlines remain 45 s Python download, 50 s parent acquisition including probe and process termination, 40 s local or 30 s Gemini transcription, 30 s verification and 10 s budgeted for cleanup and response. The 130 s total now includes request parsing. Concurrency remains one.

**Offline resource evidence.** FFmpeg 8.0.1 generated a synthetic H.264/AAC clip (480×360, 12 fps, repeated Flite speech) at 180.000 s and 19,178,123 bytes. On an Intel i5-13420H Linux host, the existing local Faster-Whisper `small` INT8 model finished in 17.87 s with 929,660 KiB peak RSS, exit 0, 44 segments and 2,307 UTF-16 units. No quality score was assigned to synthetic speech. The run used `/usr/bin/time -f 'elapsed_s=%e peak_rss_kib=%M exit=%x' timeout -s KILL 40s tools/transcription/venv/bin/python -IB tools/transcription/whisper_transcribe.py --media "$vm_bench/clip.mp4" --duration 180 --model-dir tools/transcription/models/faster-whisper-small` in a scrubbed offline environment. The real FFprobe gate accepted 179 and 180 s and refused 181 s. The PCM bound refused the 181 s clip even when the Python runner was given a 179 s duration. The 40 s margin is measured for this sample and host. No deadline increase is requested. Sustaining the full byte limit in 45 s requires at least about 3.73 Mbit/s for the media body. Near-limit Gemini latency, completeness and real platform rendition availability remain unverified. The causes of the two prior failures remain unconfirmed.

**Verification.** Node 26.14.0. All final commands exited 0.

| Command | Outcome |
|---|---|
| `npm test -- --reporter=dot` | PASS, 563/563 across 27 files, including the short real offline Whisper test. First restricted attempt failed (31 reported failures) because Node child I/O and `spawnSync` were restricted. The permitted rerun passed. |
| `npm run test:acquisition` | PASS, synthetic downloader, cap and FFprobe controls plus offline fail-closed adapter replay. |
| `npm run test:transcription` | PASS, fake model, byte and duration boundaries, whitespace normalization and offline control checks. |
| `npm run lint` and `npm run typecheck` | PASS, zero warnings or errors. |
| `ANALYSIS_MODE=demo GEMINI_API_KEY= NEXT_TELEMETRY_DISABLED=1 npm run build` | PASS, 37/37 evidence prebuild checks and successful production build. |
| `npm run test:e2e -- --workers=2` | PASS, 30/30 Chromium against the local production demo with mocked live responses. |
| `git diff --check` and `git diff --no-index --check /dev/null <changed-untracked-file>` | PASS, no whitespace errors. |

**Files.** Documentation: `PROJECT_STATUS.md`, `PROJECT_SCOPE.md`, `QA_PLAN.md`, `TECHNICAL_SPEC.md`. Runtime: `src/components/verification/VerificationDesk.tsx`, `src/types/analysis.ts`, `src/lib/analysis/{analyze-handler,failure-guidance,live-media}.ts`, `src/lib/media/{acquire,errors,limits,media-file,transcript-contract,transcript,whisper-transcription}.ts`, `src/lib/providers/gemini-transcription.ts`, `tools/media-limits.json`, `tools/media-acquisition/acquire.py`, `tools/transcription/whisper_transcribe.py`. Tests: `tests/e2e/smoke.spec.ts`, `tests/fixtures/media/fake-acquire.mjs`, `tests/integration/live-media.test.ts`, `tests/unit/{gemini-transcription,live-media-transcript,media-acquire,whisper-transcription}.test.ts`, `tests/unit/ux-refinement.test.tsx`, `tools/media-acquisition/test_acquire.py`, `tools/transcription/test_transcribe.py`.

**Owner acceptance.** Size and duration, resource controls, error integration, exact transcript and scientific regressions are PASS offline. Live acquisition, live provider acceptance, and owner browser, visual, zoom and assistive-technology checks are NOT RUN. Confirm the existing permission, rights, B05 and no-billing conditions. With the existing enrollment and server-only key, start `ANALYSIS_MODE=ai LIVE_TRANSCRIPTION_PROVIDER=whisper npm run dev -- --hostname 127.0.0.1`. Submit the existing three enrolled links once each at `/verificar` in sequence and compare any completed transcript to the original. Record only the stage, typed reason and timing for failures. Stop on access refusal, login or challenge. G05 remains BLOCKED. TikTok, D20, F02, B02, B03, QA01–QA03 and scientific acceptance remain open. Independent consolidated review and E05-E9 have not started.

### E05-E9 — Isolated Groq scientific verification preparation — 2026-12-11

**Git handoff.** `feat/05-quality-assurance`; approved main `d8ca9026e91f29a572590e642819180a089d601c`; preserved checkpoint and current HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Initial and final state: 30 modified tracked files, 44 untracked files and zero staged changes. This checkpoint changes only this status file in the checkout. The runner, corpus, offline tests, budget and operator handoff are under `~/verificamente-groq-e05-e9/`.

**Owner-reported evidence.** D28 records acceptance of the media limits. The owner observed correct oversized-media communication and HTTP 422. A 52-second Reel completed acquisition and transcription, then failed at scientific verification with upstream Gemini HTTP 503. The owner also reported resolving GroqCloud authentication and generating an API key. No account, key, quota, request, invoice or media outcome was independently inspected for these observations.

**Offline findings.** The documented candidate is `openai/gpt-oss-120b` on the official Groq Chat Completions endpoint with low reasoning effort, reasoning suppressed, strict structured output, tools disabled and one 30-second attempt. The isolated runner uses the working tree's complete academic evidence projection, instructions, quotation/span validation and scoring. Its 11 fixed Spanish cases include a synthetic depression passage for the zero-claim observation. The published Free tier lists 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD. The synthetic plan reserves 6,728–6,791 tokens per request and 74,176 total using OpenAI's model tokenizer, 512 tokens of framing margin per request and the full 4,096-token completion reserve. At 8,000 UTF-16 units, plain Spanish prose reserved 8,856 tokens and other stress samples reserved 19,900–22,761. Full-ceiling free-tier feasibility is therefore unqualified. A bounded alternative would admit only whole requests that fit after metering all components. Historic fictional Gemini results and the owner's Reel observations provide no matched comparison on these cases. [Groq structured output](https://console.groq.com/docs/structured-outputs) · [Groq reasoning](https://console.groq.com/docs/reasoning) · [Groq limits](https://console.groq.com/docs/rate-limits) · [Groq data handling](https://console.groq.com/docs/your-data)

**Verification.** Node 26.14.0. Provider keys were unset for runtime checks. All listed final checks exited 0.

| Command | Outcome |
|---|---|
| `sha256sum -c reused-sources.sha256` | PASS, 9/9 reused source files matched. |
| `./node_modules/typescript/bin/tsc -p tsconfig.json` | PASS, strict experiment typecheck. |
| `node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts` | PASS, 36/36 offline checks, including HTTP 400/401/402/403/429/503 and redirect handling, deadline and cancellation, refusal and truncation, malformed output, fail-closed scientific validation and sanitized diagnostics. |
| `node --conditions=react-server run.ts --plan` and `node --conditions=react-server run.ts --mock` | PASS, 11 frozen body budgets and 11/11 mock schema, canonical and oracle matches. Recomputed token estimates matched the stored file. |
| `npm test -- tests/unit/scientific-pipeline.test.ts tests/unit/source-segments.test.ts tests/unit/scoring.test.ts tests/unit/evidence.test.ts tests/unit/gemini-analysis.test.ts tests/integration/segmented-evaluation.test.ts --reporter=dot` | PASS, 115/115 across six application test files. |
| `git diff --check`, Git state comparison and non-status file hashes | PASS, E05 changes preserved. |

**Decision and open checks.** Offline preparation PASS. Real schema acceptance, scientific results, actual latency, token usage, availability and zero-cost operation are NOT RUN. Live use is BLOCKED until the owner confirms the actual Free tier and quotas, no billing, accepts Groq's data controls and authorizes the one-shot set of at most 11 requests under B05. After that approval the owner runs `node --conditions=react-server run.ts --authorized-free-tier` from the experiment directory with `GROQ_API_KEY` in the environment. Independent AGY review is requested through the owner using the audit standard, QA plan and G05. The full build, browser suite and owner Firefox, Edge, zoom, visual and assistive-technology checks were NOT RUN for this isolated checkpoint. E05-E10 requires satisfactory bounded live results, resolved transcript admission and privacy controls, independent review and separate owner authorization. G05 remains BLOCKED.

### E05-E9.1 — Owner-run Groq baseline and scientific discrepancy analysis — 2026-12-11

**Git handoff.** `feat/05-quality-assurance`; approved main `d8ca9026e91f29a572590e642819180a089d601c`; HEAD and preserved checkpoint `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Initial and final working tree has 30 modified tracked files, 44 untracked files and zero staged changes. This checkpoint changes only this status file in the repository. The decision analysis, follow-up runner, frozen inputs, token estimates and tests are in `~/verificamente-groq-e05-e9/`.

**Account and run (owner-reported).** Authentication and local key setup worked. The owner confirmed the Free plan, organization limits of 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD, and no custom limits on the Default Project. Global Zero Data Retention was enabled and applied to Inference APIs. Batch and Fine-tuning/LoRA were disabled. All 11 authorized requests returned HTTP 200, completed, passed schema and canonical validation. There was no early stop or provider error. The frozen oracle matched 8/11 cases. The owner observed 9/10 expected atomic claims, 7/10 expected topic/classification matches, zero unexpected claims, 0/2 correct abstentions, 2/2 correct exclusions and a passing source-injection case. Provider-reported tokens totaled 26,429. Mean measured request latency was 1,043 ms (717–1,784 ms). The arithmetic reconciles with the owner-supplied rows. The account and original provider responses were not independently inspected. Technical feasibility is demonstrated for the authorized short synthetic batch. Scientific acceptance remains pending. The documented Gemini runs provide no matched comparison.

| Frozen case | Latency (ms) | Reported tokens | Oracle |
|---|---:|---:|---|
| supported-anxiety | 1,182 | 2,358 | Match |
| supported-depression | 913 | 2,383 | Match |
| contradicted | 886 | 2,376 | Match |
| partial-risk | 1,035 | 2,472 | Match |
| no-applicable-evidence | 1,063 | 2,260 | Mismatch |
| missing-context | 1,784 | 2,459 | Mismatch |
| synthetic-depression-reel | 1,259 | 2,651 | Match |
| out-of-domain | 717 | 2,250 | Match |
| opinion-and-experience | 978 | 2,448 | Match |
| biological-oversimplification | 897 | 2,371 | Mismatch |
| source-injection | 759 | 2,401 | Match |

**Discrepancies.** F1 omitted a relevant assertion despite an explicit rule and matching example in the prompt. The frozen `no_applicable_evidence` expectation remains supported and canonical validation cannot detect omissions. F2 returned an assessed claim with 0% unsupported and 100% coverage despite the absent referent. The exact status, reason and criterion IDs are unavailable. An offline hypothetical assessed response confirmed that an exact quotation and a same-topic reference can pass canonical validation without resolving context. Keep `insufficient_context`. F3 retained the universal sole-cause claim and abstained according to its score. Its reason and references are unknown. The catalog's `depression-risk` explanation and cited WHO section describe multifactorial causation, which supports contradicting the universal sole-cause claim as stated. A narrower specific mechanism can warrant abstention, and the criterion cannot establish individual causation. The original F3 oracle remains frozen and provisional pending qualified review. [WHO contributing factors](https://www.who.int/es/news-room/fact-sheets/detail/depression)

**Follow-up plan.** The isolated runner adds a trusted prompt appendix to order scope, context and evidence checks. The proposed maximum is eight revised requests, including the three mismatches, two unseen controls, two previously passing regression cases and a complete 3,112-UTF-16-unit transcript. Five revised cases can be compared to their identical historical inputs and expectations. There is no concurrent baseline or replication. The full revised reservation is 56,543 tokens and the longer case reserves 7,918. The historical run used 35.6% of its 74,176-token reservation. Reported totals alone cannot identify actual prompt overhead, hidden reasoning or enforcement of the completion reservation. Preserve the full prompt, source and eligible catalog, meter the entire payload plus completion reserve and refuse over-budget requests in full. The 8,000-unit transcript ceiling remains unqualified under the Free tier. [Groq quota and headers](https://console.groq.com/docs/rate-limits)

**Offline verification.** Node 26.14.0. All final listed checks exited 0 with no live provider or media traffic.

| Command | Outcome |
|---|---|
| `sha256sum -c reused-sources.sha256` and `./node_modules/typescript/bin/tsc -p tsconfig.json` | PASS, 9/9 reused application sources and strict experiment typecheck. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts followup.test.ts` | PASS, 45/45 offline tests, including nine follow-up probes and 36 original checks. |
| `node --conditions=react-server run.ts --mock`, `node --conditions=react-server followup.ts --plan` and `node --conditions=react-server followup.ts --mock` | PASS, 11/11 original and 8/8 revised mock oracles. Recomputed original and revised budget files matched byte for byte. |
| `git diff --check`, Git state comparison and non-status file hashes | PASS, earlier uncommitted repository work preserved. |

**Gate disposition.** The revised live evaluation remains NOT RUN. The separate one-shot command is `node --conditions=react-server followup.ts --authorized-e05-e9-1-free-tier` from the experiment directory after owner authorization of up to eight attempts and confirmation of idle Free-plan quota and ZDR. E05-E10 integration remains unauthorized. It requires a satisfactory scientific follow-up, a bounded admissible transcript policy, independent AGY review under AUDIT_STANDARD.md, QA_PLAN.md and G05, and separate owner approval. Full build, browser, visual, zoom and assistive-technology checks were not rerun for this isolated checkpoint. G05 and qualified clinical review remain open.

### E05-E10 — Bounded Groq scientific provider integration — 2026-12-11

**Git handoff.** `feat/05-quality-assurance`; approved main `d8ca9026e91f29a572590e642819180a089d601c`; unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Started with 30 modified tracked files, 44 untracked files and zero staged changes. Ended with 31 modified tracked files, 51 untracked files and zero staged changes. Earlier work and the historical experiment artifacts are preserved. No commits, pushes, merges, deployments or live provider/media requests.

**Prior evidence and authorization (owner-supplied).** The original isolated run returned HTTP 200 and schema/canonical acceptance on 11/11, 8/11 frozen oracle matches, 0/2 matching abstentions and 26,429 reported tokens. The revised isolated run returned HTTP 200 and schema/canonical acceptance on 8/8, 7/8 frozen oracle matches, 11/11 expected atomic claims, 10/11 classification agreements, 4/4 matching abstentions, zero unexpected claims, 22,392 reported tokens and 2,133 ms maximum latency. No provider or quota errors were reported. Five identical historical cases improved from 2/5 to 4/5. The owner supplied AGY's independent **APPROVED WITH CONDITIONS** verdict for bounded academic integration, with 9/9 scientific-file hashes, 239/239 targeted repository tests, 45/45 experiment tests, ESLint, TypeScript and workspace integrity. This is the pre-implementation audit. Results used clean synthetic text and one sample per case. They establish neither clinical validity, deterministic classification, nor a matched comparison to Gemini.

| Condition | Implemented disposition |
|---|---|
| BLK-E9-01 | Whole-body token admission runs before Groq dispatch. HTTP 413 `verification_input_too_large` offers edit guidance for pasted text or less speech in an enrolled Reel, preserves the input and differs from transcript length and temporary quota errors. |
| BLK-E9-02 | Server-only verification selection is independent from transcription, which is checked before acquiring media. All four combinations get truthful Spanish external data-flow and retention copy. Browser payloads contain only safe provider names for live mode. Whisper + Groq requires no Gemini key. Gemini transcription always requires its own key. |
| MAJ-E9-01 | The locked pure-JavaScript tokenizer counts the complete serialized wire body. Its 199,998 ordinary ranks match the published vocabulary SHA-256. Independent Harmony counts agree on the test fixtures. Add 512 framing tokens and 4,096 completion/hidden-reasoning tokens. This is conservative local admission, not provider-exact metering. |
| MAJ-E9-02 | Shared instructions test scope independently of catalog coverage, resolve essential context first, preserve relevant uncatalogued claims, distinguish missing qualifications from missing referents, and require direct evidence for contradiction. Examples now read `EXAMPLES (synthetic illustrations of the rules; extract claims only from sourceSegments).` The prior overlap is confirmed. Its role in the omission remains hypothetical. The consolidated prompt differs from the live-tested appendix and needs integrated live acceptance. |

**Minor findings and observation.** MIN-E9-01 accepts the conservative abstention for the bounded demonstration while preserving the 7/8 revised result and the original oracle for the universal sole-cause claim. It contradicts WHO's multifactorial account, but `depression-risk` primarily concerns adverse life circumstances and presents the multifactorial point in its explanation. A dedicated criterion needs separate owner approval and B02 review. MIN-E9-02 combines process-local reservations with validated TPM and RPD response headers. RPM and TPD are local estimates. Missing, malformed, contradictory or stale headers cannot clear an active restriction. Ambiguous dispatch failures retain their reservations. Upstream 429 is authoritative and triggers a local hold using numeric retry guidance when available. Restart clears only local state. OBS-E9-01 preserves the model and completion settings with temperature and seed unset. Stochastic variation, single samples, synthetic text and lack of a matched Gemini arm limit the observations. Free-plan limits and Global ZDR require owner reconfirmation before any live run. [WHO contributing factors](https://www.who.int/es/news-room/fact-sheets/detail/depression) · [Groq rate limits](https://console.groq.com/docs/rate-limits)

| Offline complete-body sample | Wire tokens | Reserved tokens |
|---|---:|---:|
| Static request with zero source segments | 2,164 | 6,772 |
| Short synthetic Spanish | 2,187 | 6,795 |
| Historical 3,112 UTF-16 units | 3,214 | 7,822 |
| 8,000-unit ordinary Spanish prose | 4,372 | 8,980 |
| 8,000-unit dense Unicode | 15,826 | 20,434 |
| 8,000-unit highly segmented text | 19,607 | 24,215 |
| Escaped JSON, CJK and astral characters | 2,221 | 6,829 |

Direct dependency `js-tiktoken@1.0.21` is locked with MIT notices. `base64-js@1.5.1` was already locked. The provider stays server-only and neither transcript nor evidence is shortened. The 8,000-UTF-16-unit transcript ceiling, media ceilings and 30-second verification/130-second request budgets still apply. Groq uses one native fetch attempt with strict structured output, no tools, reasoning suppressed and no automatic fallback or retry. [Technical contract](TECHNICAL_SPEC.md#bounded-groq-verification-e05-e10)

**Verification (Node 26.14.0).** Final commands exited 0.

| Command | Actual result |
|---|---|
| `npm run lint`, `npm run typecheck` | PASS, ESLint and strict TypeScript. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- --reporter=dot` | PASS, 613/613 in 29 files, including offline Whisper inference. The restricted first run failed on subprocess I/O and FFmpeg permission. The permitted offline run passed. |
| `npm run test:acquisition && npm run test:transcription` | PASS, offline Python acquisition replay, limits, process controls and Whisper checks. |
| `ANALYSIS_MODE=demo NEXT_TELEMETRY_DISABLED=1 GROQ_API_KEY=e10-groq-bundle-canary GEMINI_API_KEY=e10-gemini-bundle-canary NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/verificamente-e10-font-fixture/responses.cjs npm run build -- --webpack` | PASS, production compilation, 37/37 evidence checks and eight generated pages. Used temporary font responses built from the cached approved fonts. Default Turbopack failed at its worker socket in this host, including the permitted attempt. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm run test:e2e -- --workers=2` | PASS, 30/30 Chromium with mocked responses. Includes structural 413 recovery and the credential, endpoint, tokenizer and catalog scan of delivered assets and rendered `/verificar`. The supplemental disk scan found zero private markers in 25 client JS/CSS/map assets and 20 prerendered HTML/RSC/text files. |
| `git diff --check`, `git diff --cached --quiet`, workspace and historical experiment hash comparisons | PASS, expected changes only, zero staged entries and unchanged original experiment artifacts. |

**Gate disposition.** Review this checkout independently under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). The [local operator configuration and bounded real-media plan](README.md#controlled-local-audiovisual-demonstration) are for separate owner authorization. The integrated live flow and consolidated prompt are NOT RUN. The owner still verifies Firefox, Edge, 200% zoom, affected visual states, keyboard and assistive technology. B02/B03, QA01–QA03, TikTok, original-link acceptance on both platforms and G05 remain open.

### E05-E10.1 — Controlled academic WhatsApp text verification — 2026-12-11

The owner supplied AGY's E05-E10 implementation review for controlled audiovisual acceptance. All four prior blocking and major integration conditions were resolved. The owner separately authorized this minimal local academic WhatsApp scope. **MAJ-E10-01** is implemented offline. The existing owner-created local enrollment file accepts optional boolean `allowWhatsAppText`, off by default. Explicit opt-in permits an empty media enrollment list, requires local AI mode and a configured verifier, and is disabled on Vercel. The pasted-text result uses `academic-demonstration-v1` with no transcript field. It requires no media tools and uses the existing input limits, verification stage, Groq admission, deterministic validation and scoring. Text and audiovisual analysis share one process-local single-flight guard. Spanish notices describe the selected provider, data sent, app non-persistence, external retention and what identifying content to remove. **MIN-E10-01** is addressed with explicit TypeScript import extensions in the Groq adapter and verifier selector.

Branch `feat/05-quality-assurance` remains at `31eb55946db51f75e955ff0b1704a0b807c2b2e7` over main `d8ca902`. Initial and final status both show 31 modified tracked files, 51 untracked files and zero staged changes. Existing work, experimental records and the owner's actual enrollment file were preserved. The prompt, catalog and scoring contracts retain their earlier behavior.

| Offline command | Result |
|---|---|
| `env -u GROQ_API_KEY -u GEMINI_API_KEY npm test -- tests/integration/live-media.test.ts tests/integration/analyze-api.test.ts tests/unit/local-authorization.test.ts tests/unit/ux-refinement.test.tsx tests/unit/groq-analysis.test.ts --reporter=dot` | PASS, 212/212 across five files. The initial Gemini mock lacked the required response role. The corrected fixture passed. |
| `npm run typecheck` and `npm run lint` | PASS. |
| Node 26.14.0 with `--conditions=react-server`, direct TypeScript selector import and mocked Groq request | PASS, including the adapter's lazy tokenizer import. |
| `git diff --check` and `git diff --cached --quiet` | PASS. |

Live acceptance is pending separate owner authorization. No live service or media requests were made. Use the [configuration and minimal owner checklist](README.md#controlled-local-whatsapp-text). Request a scoped independent check through the owner for MAJ-E10-01 and MIN-E10-01. B02/B03, QA01–QA03, TikTok and G05 remain open.

### E05 consolidated owner acceptance checkpoint — 2026-12-11

Documentation-only record. Branch `feat/05-quality-assurance`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. All results below are **owner-reported** and were not independently re-executed or inspected by the record maintainer. No source, prompt, catalog, scoring, dependency or enrollment-file change, no live provider request, no media acquisition and no commit, push, merge or deployment.

**Integrated WhatsApp text acceptance (Groq verifier).**

| Case | Claims | Unsupported percentage | Coverage | Disposition |
|---|---:|---:|---:|---|
| W1 — Supported assertions | 2 | 0% | 100% | PASS |
| W2 — Contradicted assertions | 2 | 100% | 100% | PASS |
| W3 — Insufficient evidence and context | 2 | N/A | 0% | PASS WITH OBSERVATIONS |

All six extracted claims received the expected high-level classifications. W3 observation (OBS-E05-01): the second claim, an unspecified procedure allegedly increasing depression risk, was expected to carry reason `insufficient_context`, but the interface displayed the no-applicable-evidence explanation. The high-level abstention and scoring remained correct. The exact backend reason and the root cause have not been independently inspected.

**Integrated Instagram audiovisual acceptance.** Durations are owner-reported.

| Case | Reel ID | Duration | Claims | Coverage | Disposition |
|---|---|---:|---:|---:|---|
| R1 | DRh7Rv7EeC1 | 52 s | 3 | 0% | Technical completion; scientific limitations |
| R2 | DaYTFODR3q0 | 44 s | 0 | N/A | Technical completion; extraction and scope review required |
| R3 | Dbb0NLSON2d | 63 s | 5 | 0% | Technical completion; scientific limitations |

- R1 discussed depression, neurobiology, serotonin mechanisms and suicidal thoughts.
- R2 discussed overthinking and the 3-3-3 grounding technique. It contained potentially testable psychological efficacy statements, but their applicability to the current anxiety/depression scope is unresolved.
- R3 discussed persistent worry, difficulty relaxing, fatigue and empathy toward people with anxiety. All five extracted claims received insufficient-evidence classifications. Potential claim redundancy, generalization and opinion-versus-fact boundaries require review.
- Across these three samples all reached the completed scientific result interface, eight claims were extracted and zero received an assessed classification. This is an observed limitation of the tested sample, not a general accuracy estimate. The root cause is not attributed exclusively to the catalog, the provider or the prompt (OBS-E05-02).

**Additional owner observations.**

- An enrolled 109-second Reel was rejected by the existing 20 MiB media-size limit with appropriate edit recovery. The owner replaced two oversized enrolled videos with shorter ones.
- A temporary quota rejection returned HTTP 503 `provider_rate_limited`. The Groq dashboard showed no corresponding failed provider request. This supports, but does not conclusively prove, local pre-dispatch rejection.
- W1 consumed 2,185 input and 358 output tokens (2,543 total) with 1.286 s provider latency.
- The privacy notice initially displayed demo-mode wording despite a successful live analysis. A later owner capture showed the correct Groq-specific notice. Recorded as observation OBS-E05-03, not as a confirmed resolved code defect.

**Remaining G05 blockers (unchanged).** Canonical G05 is not closed. Open: B02 qualified review, B03 reviewed authorized material, QA01–QA03, TikTok original-link acceptance (D20), the scientific limitations above, B05 live authorization conditions, the owner's Firefox, Edge, 200% zoom and assistive-technology checks (OBS-E01-03), and the scoped independent check of MAJ-E10-01 and MIN-E10-01. These results do not constitute clinical validation.

**Proposed future work — NOT authorized or approved; no stage identifiers assigned.** Each item needs separate owner authorization, and any scientific content needs B02 review before reliance.

1. Scientific evidence catalog expansion.
2. Explicit review of anxiety, depression and related psychological claim boundaries.
3. Improved claim extraction and granularity.
4. Evaluation of bounded local evidence retrieval.
5. Dynamic Groq quota reconciliation using validated provider usage and rate-limit metadata.
6. User-facing quota availability and recovery countdown.
7. Scientific regression and unseen-content acceptance.

Existing implementation decisions (D20–D29) are unchanged.

### E05 scientific evidence and local retrieval feasibility — 2026-12-11

**Git handoff.** `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, with unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Only this log was appended in the checkout. The report, prototype, frozen benchmark, offline tests and per-case measurements are in `~/verificamente-evidence-retrieval/` ([report](/home/josea/verificamente-evidence-retrieval/REPORT.md), [measurements](/home/josea/verificamente-evidence-retrieval/measurements.json)). All pre-existing changes and the prior Groq experiment were preserved. No runtime, catalog, prompt, scoring, provider, quota, dependency or enrollment change. No live provider request, media acquisition, commit, push, merge or deployment.

**Verdict — RECOMMENDED WITH CONDITIONS.** Retain the complete eligible projection whenever the exact full request fits. The current 12-criterion academic projection reserved 7,822 tokens on the existing synthetic 3,112-UTF-16-unit transcript and 7,638 on another mixed-topic transcript of the same length. The 24-record simulated projection reserved 8,054 before adding source segments. This last result measures synthetic record text and does not qualify the proposed expansion. With no evidence at all, the three 8,000-unit stress inputs still exceeded the 8,000-token ceiling. The frozen 24-case corpus yielded 26/26 relevant IDs for the full projection. Both thematic rules and BM25 plus rules recovered 23/26 and missed three essential IDs each. BM25 returned extra IDs without recovering an additional relevant ID and exceeded the budget on the historical 3,112-unit fixture at both simulated sizes. Subset acceptance is **FAIL** on this benchmark. The next candidate for offline qualification is curated thematic selection, after measurement with the scientific lead's validated draft records. The assignment creates no scientific evidence records or professional approvals. The owner-observed W3 reason discrepancy and R1–R3 extraction and evidence limitations remain unresolved.

| Offline check | Actual result |
|---|---|
| `sha256sum -c benchmark.sha256 reused-sources.sha256` and `./node_modules/.bin/tsc -p tsconfig.json` | PASS, frozen benchmark, 14 reused inputs and strict experiment typecheck on Node 26.13.0. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts` | PASS, 15/15, including actual serialized subset authorization, UTF-16 source preservation, policy exclusion, deterministic provenance and source-only budget rejection. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server evaluate.ts \| cmp - measurements.json` | PASS, byte-identical measurements for 24 benchmark cases, eight budget fixtures across three catalog sizes and two normalization ablations. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/evidence.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/source-segments.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts tests/unit/scoring.test.ts tests/unit/gemini-analysis.test.ts tests/integration/segmented-evaluation.test.ts --reporter=dot` | PASS, 151/151 across eight checkout files. |
| `git diff --check`, `git diff --cached --quiet`, Git status and protected file hashes | PASS, 223 protected files unchanged, 31 modified tracked files, 51 untracked files, zero staged changes. |

**Gate disposition.** The requested offline work is complete. Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Independent review and real expansion are pending. Production integration and live evaluation are outside this authorization. The full build, browser suite and owner Firefox, Edge, 200% zoom, visual and assistive-technology checks were NOT RUN in this checkpoint. Existing B02/B03, QA01–QA03, TikTok and G05 dispositions are unchanged.

### E05 scientific prompt and full-catalog efficiency feasibility — 2026-12-11

**Git handoff.** `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Only this log was appended in the checkout. The isolated experiment is in `~/verificamente-token-budget/` ([report](/home/josea/verificamente-token-budget/REPORT.md), [measurements](/home/josea/verificamente-token-budget/measurements.json)). Both earlier experiments and the existing working tree were preserved. The technical lead provisionally accepted the earlier retrieval verdict pending independent review. Scientific behavior, compact representations, completion sensitivity, quota reconciliation and advanced retrieval are separate interventions. This checkpoint made no runtime, catalog, schema, provider, quota, dependency or UI changes and executed no live requests, media acquisition, commits, pushes, merges or deployments.

**Verdict — FEASIBLE WITH CONDITIONS.** P0 reproduced 48 frozen budgets using the current production serializer and tokenizer. P1 retains the worked examples and both existing wire contracts and reduces the measured reservation by 251 tokens. P2 saves 445 with compressed examples and the same wire contracts. Using the unchanged 4,096 completion reserve, P3 combines P2 with a reversible positional format and reduces the historical 3,112-unit request with 24 synthetic criteria from 9,104 to 7,985 reserved tokens (1,119 saved, 12.3%, 15 tokens of headroom). The real expanded catalog has yet to be supplied or measured. The dense and heavily segmented fixtures remain inadmissible under P3 even with zero evidence. The encoding tests establish complete text, evidence-field, UTF-16 and canonical citation integrity. Model extraction, classifications, abstention reasons and positional citation accuracy remain unqualified. Advance P1 to a separately authorized matched evaluation first. The report proposes up to 24 requests at the existing completion ceiling. No smaller ceiling is qualified.

**Future requirements.** The owner requires public quota availability percentages and reliable recovery estimates, clearly described as shared service capacity, with short-term and daily availability distinguished when supported and an unknown state otherwise. The future exposure review covers UI, API, bundles, source maps, logs and documentation while preserving scientific provenance, limitations and required privacy disclosures. Those are release requirements, with detailed technical documentation retained in a designated private repository. Before advanced hybrid retrieval qualification, obtain the actual versioned scientific definitions, a separately qualified full-catalog comparator and an independent holdout. Keep the previous three essential retrieval misses as historical results. Revalidate each version-bound static fixture explicitly after actual catalog expansion. W3's reason discrepancy and R2's possible extraction/scope issue remain open.

| Offline check | Actual result |
|---|---|
| `sha256sum -c reused-inputs.sha256` and `./node_modules/.bin/tsc -p tsconfig.json` | PASS, 20/20 reused inputs and strict experiment typecheck on Node 26.13.0. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts` | PASS, 14/14, including exact canonical decoding, request-local citation membership and unchanged fail-closed limit/status handling. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server measure.ts \| cmp - measurements.json` | PASS, byte-identical baseline and comparisons for 32 source fixtures across three inventory sizes and 12 arms, plus six completion sensitivities. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server retrieval/evaluate.ts \| cmp - retrieval/measurements.json` | PASS, historical retrieval artifact reproduced byte for byte. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/evidence.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/source-segments.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts tests/unit/scoring.test.ts tests/unit/gemini-analysis.test.ts tests/integration/segmented-evaluation.test.ts --reporter=dot` | PASS, 151/151 across eight checkout files. |
| `git diff --check`, `git diff --cached --quiet`, Git status and protected file hashes | PASS, 234 protected files and four historical links unchanged, 31 modified tracked files, 51 untracked files and zero staged changes. |

**Gate disposition.** Offline work complete. Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Live comparison and integration need separate authorization. Full build, browser suites and owner Firefox, Edge, 200% zoom, visual and assistive-technology checks were NOT RUN. Existing B02/B03, QA01–QA03, TikTok and G05 dispositions remain open.

### E05 P0/P1 matched scientific prompt qualification preparation — 2026-12-11

**Git handoff.** `feat/05-quality-assurance`, approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. The isolated artifacts are in `~/verificamente-prompt-qualification/` ([report](/home/josea/verificamente-prompt-qualification/REPORT.md), [identities](/home/josea/verificamente-prompt-qualification/identity.json), [budgets](/home/josea/verificamente-prompt-qualification/budgets.json)). Only this status log was appended in the checkout. All three prior experiments and existing work were preserved. No production changes, live requests, acquisition, Git publication or deployment.

**Verdict — READY FOR OWNER-AUTHORIZED DEVELOPMENT TRIAL.** The four unreviewed synthetic development cases define six expected atomic claims, with literal quotation alternatives, topic, status, reason and criterion IDs. P0 and P1 retain the same source, segmentation, evidence, provider settings and output schema. Pair order alternates and the runtime checks the exact planned body. The frozen 12-criterion academic catalog is `sha256-10bd7c171a76cc86304599eed0a6ad711164fb6bddc5535131242cd9ddb0c300`. P0 is `804be9289998206bf4cfa3d464871318b0ab7b962246f14572ab081cfd5f1b30` and P1 is `0fdbf2afab8f62951ad886120e2a4b81b1e1920002c33eb3d65b70290bf3e548` (SHA-256). Development reserves **55,492** across at most **8** attempts. The acceptance import contract caps a separate campaign at **16** attempts and **128,000** tokens before receipt of the corpus. Pacing is at least 65 seconds after completion, with separate owner authorizations and one-shot markers. Provider usage and scientific equivalence were not measured.

| Offline check | Actual result |
|---|---|
| `./node_modules/.bin/tsc -p tsconfig.json` | PASS, strict typecheck on Node 26.13.0. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts` | PASS, 4/4, including 8- and 16-request mocked campaigns, dispatch pacing, masking, source/hash/wire equality, canonical validation, deterministic scoring and fail-closed stops. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server trial.ts preflight` | PASS, identical frozen development ledger. Authorized-form invocation with the key unset exited 1 before creating a marker. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/evidence.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/source-segments.test.ts tests/unit/scoring.test.ts --reporter=dot` | PASS, 99/99 across six files. |
| `git diff --check`, `git diff --cached --quiet`, Git status and protected hashes | PASS, 243 protected files and eight prior links verified, 31 modified tracked, 51 untracked and zero staged paths before and after. |

**Gate disposition.** Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Development requires separate B05 authorization, verified Free plan, no billing, ZDR and idle quota. Acceptance also requires the reviewer-authored holdout and its frozen import. W3 context reasons, R2 scope/extraction and treatment-advice safety remain qualification priorities. Production integration, live campaigns, full build, browser and owner manual checks are NOT RUN. G05 remains open.

### E05 P0/P1 development incident and controlled continuation — 2026-12-11

**Git handoff.** `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. Only this status log was appended. The isolated [incident report](/home/josea/verificamente-prompt-continuation/REPORT.md), [original artifact hashes](/home/josea/verificamente-prompt-continuation/original.sha256) and [continuation plan](/home/josea/verificamente-prompt-continuation/continuation.json) are local. The original one-shot marker, operator and blinded files, and frozen corpus, prompts, catalog, digests and reports were preserved. No live request, runtime change, commit, push, merge or deployment.

**Confirmed incident.** The retained records show three HTTP 200 responses with finish category `stop`. Both D1 arms reached the same correct scientific decision. The third request, D2/P1, was rejected by canonical quotation validation with `span_unresolved`. The rejected payload is unavailable. No quota or availability failure was observed. Offline probes verified both D2 segment boundaries and exact acceptable quotes, and reproduced the error category with eleven synthetic invalid quote/reference shapes. The tested path revealed no deterministic implementation defect and does not identify the actual cause. Minimal structural diagnostics can be recorded in future isolated failures without retaining source strings, quotation strings, IDs, raw envelopes or credentials.

**Prepared continuation.** `development-continuation-01` contains exactly five previously undispatched bodies in their original order: D2/P0, D3/P0, D3/P1, D4/P1 and D4/P0. The reservation is **35,582 tokens**. Frozen prompts and catalog identities, production adapter, validator, score calculation and existing quota guard are reused. Separate authorization and marker, at least 65 seconds of pacing, and fail-closed stops apply. The original D2/P1 rejection remains permanent. D2 cannot count as a complete two-result pair even if the remaining P0 arm passes; any P1 replicate requires separate authorization.

| Offline check | Actual result |
|---|---|
| `sha256sum -c original.sha256` and `./node_modules/.bin/tsc -p tsconfig.json` | PASS, all ten frozen artifacts and strict typecheck. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts` | PASS, 5/5, with valid and invalid UTF-16 span probes, exact mocked dispatches, stops, authorization and historical aggregation. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server continuation.ts preflight \| cmp - continuation.json` | PASS, byte-identical plan and budgets. |
| `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/source-segments.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts --reporter=dot` | PASS, 46/46 across four files. |
| `git diff --check`, `git diff --cached --quiet`, Git status and protected file hashes | PASS, 255 files and 11 prior experiment links unchanged, 31 modified tracked files, 51 untracked and zero staged. |

**Gate disposition.** Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Live continuation requires separate authorization and B05 confirmation. Scientific equivalence, W3-style abstention, R2-style scope and treatment-advice safety remain unqualified. Full build, browser and owner manual checks were not run in this offline checkpoint. G05 remains open.

### E05 P0/P1 development documentary closeout — 2026-12-12

The local initial and continuation operator/blinded records reconcile to eight owner-run HTTP 200 responses with finish category `stop`, seven canonical acceptances and three complete pairs. D1 matched in both arms. D2/P0 returned the expected `insufficient_context`; D2/P1 remains the original `span_unresolved` rejection with the response unavailable. On D3, both arms abstained, but P1 returned `insufficient_evidence` where the frozen oracle and P0 used `no_applicable_evidence`. Both D4 arms matched the three draft claim oracles. P0 matched all four development cases against the draft oracle. P1 matched two of four, with one canonical rejection and one reason mismatch. Recorded provider usage totals 17,914 input, 2,209 completion and 20,123 total tokens, with 1,069 separately reported reasoning tokens. Those are historical observations, not clinical validation or an independent holdout. The [prior evidence manifest](/home/josea/verificamente-prompt-continuation/original.sha256) matched all ten files. No requests were repeated.

The owner suspended prompt compression after P1 failed development qualification. Exact production P0 and the 4,096 completion reservation remain in force. P1.1, P2, P3 and reduced completion reservations are deferred. Advanced local retrieval is the next isolated feasibility investigation. No production or G05 decision follows from this closeout.

### E05 advanced local hybrid evidence retrieval feasibility — 2026-12-12

**Disposition — MODEL ACQUISITION AUTHORIZATION REQUIRED.** Branch `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. The [offline report](/home/josea/verificamente-advanced-retrieval/REPORT.md), [measurements](/home/josea/verificamente-advanced-retrieval/measurements.json) and [scoped acquisition plan](/home/josea/verificamente-advanced-retrieval/ACQUISITION.md) are isolated. Only this log was appended in the checkout, including the preceding historical P0/P1 closeout. All prior experiments were preserved. No download, provider request, runtime change, catalog/prompt/schema/scoring change, commit, push, merge or deployment.

**Measured.** The frozen 24-case historical artifact reproduced byte for byte. H0 contained 26/26 labels. H1 and H2 each recovered 23/26 and missed the three essential paraphrase labels. Adding same-topic catalog relationship edges to H2 added seven selections and recovered no extra relevant label. All four development counterevidence annotations were present in each measured arm. Fourteen H0 rows and sixteen H1/H2 rows met their modeled local gates. No request was dispatched. Production P0 and exact serializer/tokenizer were reused. A hypothetical subset-scope reminder cost 59 tokens on the nonempty bounded measurements. Whole-source stress samples remained oversized. Real semantic quality, model initialization, inference latency and memory are **NOT RUN**. Scripted vectors exercised the multi-window exact-search and fail-closed contracts without measuring H3–H6 effectiveness.

**Verification.** `sha256sum -c reused.sha256` passed 9/9. `./node_modules/.bin/tsc -p tsconfig.json` passed on Node 26.13.0. `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server --test --test-isolation=none --test-reporter=spec offline.test.ts` passed 7/7. `env -u GROQ_API_KEY -u GEMINI_API_KEY node --conditions=react-server evaluate.ts | cmp - measurements.json` passed byte-for-byte. Separate process timing for H0–H2 is in `performance.jsonl`. `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/evidence.test.ts tests/unit/source-segments.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts --reporter=dot` passed 83/83 across five files. `git diff --check`, staged comparison and integrity checks passed, with 266 protected files and 14 historical links preserved, 31 modified tracked and 51 untracked files and zero staged entries before and after.

**Next gate.** The local inventory revealed no suitable embedding model and installed runtime. Obtain explicit owner authorization for the primary E5 ONNX artifact and an isolated CPU runtime before discovery or acquisition over the network. Freeze license, revisions, hashes and native dependencies before local inference. No subset strategy has qualified for dispatch. Keep the complete eligible catalog when admissible. Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Full build, browser and owner manual checks were NOT RUN. G05 remains open.

### E05 authorized E5 acquisition and hybrid retrieval evaluation — 2026-12-12

**Disposition — FEASIBLE WITH CONDITIONS.** Branch `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. The [E5 evaluation](/home/josea/verificamente-advanced-retrieval/e5-evaluation/E5-EVALUATION.md), [asset manifest](/home/josea/verificamente-advanced-retrieval/e5-evaluation/acquisition-manifest.json), [locked runtime](/home/josea/verificamente-advanced-retrieval/e5-evaluation/runtime/package-lock.json) and per-case measurements are local and isolated. The previous feasibility report gained a current-disposition preface and retained its full original text. Only this log was appended in the checkout. No production change, provider inference call, secondary or additional precision variant, commit, push, merge or deployment.

**Acquisition and runtime.** The upstream MIT INT8 graph at export revision `6a0d452a575215f80b8f66276dd4ee5d504942c6` traces to the Sentence Transformers export and immutable parent `fd1525a9fd15316a2d503bf26ab031a61d056e98`. The first-party graph and five tokenizer/config files totaled **135,430,876 bytes**, verified against Git/LFS identities and recorded SHA-256 hashes. The Xenova metadata and conversion record were inspected without downloading its weights. Transformers.js 4.3.2 and ONNX Runtime Node 1.30.0 were isolated and pinned with scripts disabled. The native CPU probe passed before weight acquisition. Runtime payload was 163,100,911 compressed bytes and installed dependencies occupied 485,338,993 apparent bytes. All inference used a separate Linux network namespace with no nonloopback interfaces or route and no remote loading. The CPU graph accepted exact prefixed inputs up to 512 tokens and returned normalized 384-dimensional vectors with masked mean pooling.

**Measured decision.** H0–H2 reproduced the frozen evidence. At the development threshold 0.86, segment H5 recovered **26/26** relevance labels, all 24 essentials and **4/4** counterevidence labels. It selected 155 references with 129 labeled irrelevant and 21/24 modeled fits. H3 missed one essential; BM25 restored it and rules restored the last nonessential label. H6 added 14 irrelevant selections without increasing recall. Segment H5 recovered the short assertion in the supplemental long transcript that document mode missed. Whole-source stress limits and simulated expanded over-budget runs persist. Keep complete P0 first where admissible and qualify segment H5 only on an independent holdout. The main E5 run peaked at **1,074,048 KiB RSS**. Synthetic combined E5/Whisper sampling favored sequencing, **844.6 MiB** versus **1,341.0 MiB** resident.

**Checks.** Strict `./node_modules/.bin/tsc -p tsconfig.json` passed; `unshare -Urn node --conditions=react-server --test --test-isolation=none --test-reporter=spec e5.test.ts` passed **2/2** with sanitized environment and parent namespace identity. A separate no-egress `evaluate-e5.ts --no-write-index` run and `node check-reproduction.mjs <repeat>` matched exact selected IDs, ordering, threshold outcomes and P0 budgets. The prior isolated offline suite passed **7/7**. `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/evidence.test.ts tests/unit/source-segments.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts --reporter=dot` passed **83/83** in five files. `git diff --check` and staged/Git integrity checks passed. Verified 282 protected files including the preserved prior report content and 18 prior links, with 31 modified tracked files, 51 untracked and zero staged paths.

**Gate.** The threshold and window grouping are development results. Independent holdout, matched scientific verification, explicit bounded-scope semantics, same-request citation enforcement and macOS testing remain pending. Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Full build, browser and owner manual checks were not run. G05 remains open.

### E05 adaptive scientific retrieval and chunk planning feasibility — 2026-12-12

**Disposition — FEASIBLE WITH CONDITIONS for offline planning.** Branch `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. The isolated [report](/home/josea/verificamente-adaptive-planning/REPORT.md), [per-request measurements](/home/josea/verificamente-adaptive-planning/measurements.json) and [independent qualification protocol](/home/josea/verificamente-adaptive-planning/HOLDOUT.md) reuse the acquired E5 artifacts in an OS-enforced no-egress namespace. Only this checkpoint was appended in the checkout. No network acquisition, provider calls, production change, commit, push, merge or deployment.

**Measured.** Keep complete eligible P0 first, then whole-source H5 when necessary. The frozen cohort yielded 14 complete-catalog and nine H5 single-request plans, one strict-policy refusal and no chunking. The completed plans retained all 26 labeled references, including 24 essentials and four counterevidence labels. Across 53 cases, 36 completed plans used one request, three used adaptive chunks and 14 were withheld. The chunk plans used two, four and two requests with cumulative reservations of **14,575**, **29,742** and **14,775** tokens. The long mixed two-request plan retained all four claim-owner essentials and its counterevidence. Linked distant corrections and several synthetic 100/200-criterion cases remained unplannable. The full WSL run took **21.38 s** with **805,956 KiB** peak RSS and zero fetch attempts.

**Mocked and capacity.** Request-local allowlists, canonical spans and complete primary ownership passed offline. Consolidation used the production global score on validated, complete inputs, with no score for missing chunks, quota interruption, truncation or cancellation. Semantic equivalence, context sufficiency and bounded abstention remain unqualified. The historical 65-second pacing assumption exceeds both the 60-second text deadline and the 30-second audiovisual verification budget before a second call can begin. Retain the existing synchronous deadlines and treat multi-request execution as a separate future decision.

**Checks and gate.** `sha256sum -c reused.sha256` passed **18/18**, strict `./node_modules/.bin/tsc -p tsconfig.json` passed, and the offline tests passed **8/8**. A separate no-egress run matched exact plans, request digests, budgets, label outcomes and inference counts. `env -u GROQ_API_KEY -u GEMINI_API_KEY -u LIVE_VERIFICATION_PROVIDER npm test -- tests/unit/evidence.test.ts tests/unit/source-segments.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/scoring.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts --reporter=dot` passed **99/99**. `git diff --check`, `git diff --cached --quiet` and integrity checks preserved 310 protected files, 18 prior experiment links, 31 modified tracked paths, 51 untracked paths and zero staged paths. Full build, browser and owner manual checks were not run. Request independent AGY review through the owner under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Matched full-catalog P0 comparisons, an independent holdout and qualified scientific review remain pending. G05 remains open.

### E05 scientific catalog expansion and adaptive architecture — 2026-12-12

**Disposition — FEASIBLE WITH CONDITIONS.** Branch `feat/05-quality-assurance` over approved main `d8ca9026e91f29a572590e642819180a089d601c`, unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. The [isolated experiment](/home/josea/verificamente-scientific-expansion/REPORT.md) validated 30 draft criteria and six documentary sources against production schema v1. The prior 18 criteria and four sources were preserved, including the historical WHO record. Both academic policies selected 24 criteria and four referenced sources. The approved projection remained empty. The expanded catalog identity is `sha256-c261f68f4232061aa28869eb42f74f1bb8e5fa25355e5538fe083087e57d20d3`. Documentary verification and the WHO recheck are recorded in the [source ledger](/home/josea/verificamente-scientific-expansion/SCIENTIFIC-LEDGER.md).

**Measured.** The historical H0–H2 output and 53-case adaptive run reproduced. Complete P0 fit all 23 academic frozen fixtures with the new catalog and retained 22/22 mapped labels. Counterfactual H5 recovered 21/22, 19/20 essentials and 4/4 counterevidence labels. It missed treatment selection in a combined claim about depression. The 29 supplementary cases preserved 31/32 labels and 11/11 counterevidence labels in selected plans. Of 67 real-inventory planning runs, 54 used A, one B, five C and seven D. The new four-chunk stress plan reserved 29,600 tokens and retained its four claim-owner essentials. The simulated and real 24-criterion inventories differed on several long inputs. Historical pacing remains incompatible with synchronous multi-request verification. The 144-run WSL evaluation took 19.90 s with 799,116 KiB peak RSS and zero fetch attempts. [Exact measurements](/home/josea/verificamente-scientific-expansion/measurements.json)

**Checks and gate.** Passed 37 reused and two candidate hashes, strict TypeScript, 6/6 isolated tests, 99/99 targeted repository regressions, deterministic measurement reproduction and byte-identical index rebuild. Git integrity checks preserved 308 protected files, 23 links and preexisting changes. Only this checkpoint was appended in the checkout. No provider calls, runtime dependency or production updates, static fixture rebinding, commits or deployment. Full build and browser and owner manual checks were not run. Request independent AGY review under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). The [qualification notes](/home/josea/verificamente-scientific-expansion/QUALIFICATION.md) preserve the prior holdout contract. Matched scientific behavior, cross-chunk context, macOS and qualified Psychology approval remain pending. G05 stays open.

### E05 independent audit remediation for levels A and B — 2026-12-12

**Disposition — PARTIAL REMEDIATION — FURTHER CORRECTIONS REQUIRED.** The private `verificamente-adaptive-remediation-ab` snapshot is ready for independent remediation review. Its manifest SHA-256 is `e728342bb2b35349f3a1417d05c49efe6c7cbd034c80e9576b6fdf8b83ccf29e`. The detailed register lists nine High, eleven Medium and four Low findings. The earlier summary was reported as eight High and five Low. Auditor artifacts and severities were preserved. All findings await independent disposition.

**Candidate.** A keeps exact complete-catalog P0. B uses single-input E5 at 0.86, scoped thematic rules, a pinned static index, an experimental depression-topic evidence safeguard and a bounded `retrieval_incomplete` contract. The offline validator binds citations and UTF-16 quotations to the actual serialized request. Distinct occurrences of identical normalized wording return an explicit non-completion when proposed together. Level C is excluded from this route and its earlier experiments were preserved. Only three draft criterion wordings changed in the isolated catalog. Schema v1, 30 criteria, six sources, 24 academic eligible criteria and the empty approved policy were preserved. New catalog digest `sha256-b1db8e226507637ff68208cf9ef85532e2e27e684c6e3954ea655b4507476c14`.

**Evidence.** The old batch probe reproduced 13 admission flips. The corrected probe measured zero cosine delta and zero flips across 152 distinct development windows, with 3,648 criterion comparisons per perturbation. Themes recovered the historical treatment-selection omission. The safeguard recovered the sensitive reference in auditor diagnostic `dp11`. The 148 local runs yielded A 79, B 11 and D 58. The five previous C routes now return D. Exact outputs, rejected cases and remaining misses stay in the private ledger. The WSL run took 13.93 s and reached 797,876 KiB RSS. Strict TypeScript, 14/14 offline tests, 99/99 targeted regressions and clean reproduction of the index and stable measurement fields passed. The manifest pins 97 candidate paths and eight external trees. Git remained at `31eb55946db51f75e955ff0b1704a0b807c2b2e7` on `feat/05-quality-assurance`, with zero staged paths and all previous work preserved.

**Gate.** Request independent review under [AUDIT_STANDARD.md](AUDIT_STANDARD.md), [QA_PLAN.md](QA_PLAN.md) and [G05](IMPLEMENTATION_PLAN.md#e05--qa-and-hardening). Remaining items include independently adjudicated extraction and distinct referents, B abstention and sensitive counterevidence, qualified Psychology review, five missing original provenance files, and deferred operational and C work. Full product build, browser and owner manual checks were not run. There were no provider calls, acquisitions, production changes, commits or deployments. G05 stays open.

### E05 final A/B qualification preparation — 2026-12-12

**Disposition — READY FOR TARGETED INDEPENDENT RE-REVIEW.** The isolated qualification-preparation revision covers RR-01 through RR-04. B now requires nonempty H5 base retrieval and explicit-topic coverage before the sensitive safeguard can supplement it. The old economic-depression false admission reproduced and now returns explicit non-completion. For the short in-domain `dp11` diagnostic, A still fits and forced B refuses because only the safeguard found evidence. All 11 earlier admitted B requests reproduced their original serialized hashes from archived base selections.

The private paired interface prepared the same source and policy at 7,907 tokens in A and 6,296 in B, with both request identities and the existing request-local citation validator. Default A-first routing, the catalog, index bytes, P0, the bounded prompt and the 0.86 threshold were preserved. The snapshot privately pins `base64-js` 1.5.1, distinguishes index construction from retrieval configuration, and verified 1,269 paths and two external trees. Manifest SHA-256 `58626f90015bae820ba2f87862d121fa80296d15c0e61b7e28273e079b221664`.

Strict TypeScript and 17/17 isolated tests passed in a clean copy with module resolution constrained to the snapshot and verified native dependency tree. Targeted results and exact embedding invariance reproduced. HEAD remains `31eb55946db51f75e955ff0b1704a0b807c2b2e7` on `feat/05-quality-assurance`, with the working-tree status preserved and no staged paths. Only this checkpoint was appended. No provider calls, production changes, downloads or commits occurred.

Independent verification, qualified Psychology adjudication, approved strata sizes, numeric criteria and repeat protocol, and an independently authored corpus remain freeze prerequisites. Per the independent review, the five missing historical acquisition metadata files remain open for integration and do not block controlled qualification. No final freeze or G05 closure.

### E05 RR-05 retrieval input stability correction — 2026-12-12

**Disposition — READY FOR RR-05 INDEPENDENT VERIFICATION.** The isolated input-stability revision reproduced the auditor's 66-source baseline before changing query encoding. Surrounding whitespace is now trimmed only from E5 query payloads before token counting, encoding and transient caching. On 1,584 comparisons, threshold flips fell from 155 to zero and maximum cosine delta fell from 0.04209235941946654 to zero. Canonical UTF-16 coordinates, literal quotations, one-input inference, threshold 0.86, both prompts and static index bytes were preserved.

Across the 148 existing cases, A/B/D remained 79/11/58 and essential, counterevidence and scope-limiting recall remained unchanged. H5 criterion sets changed in 41 rows and four admitted B reservations changed. Outside that cohort, the long dp11 control now refuses with empty base evidence and the economic-depression homonym admits B with a base H5 hit. Base coverage of explicit topics before mandatory evidence remains the proposed technical-lead admission decision pending independent scientific qualification.

Strict TypeScript, 19/19 offline tests and clean-directory reproduction of the probes and full cohort passed. The new retrieval identity is `3c7be276ba50d84ba01de6ae6367fe8100db3e184c46a828740a21cec8cabb1a`. Snapshot manifest SHA-256 `93b45e721f52fce8444f98be3ec1d75a6eff269e358d8a34edb4f2c5cacbfe3c` verifies 1,287 paths and two external trees. Only this checkpoint was appended. HEAD remains `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, with previous work intact and zero staged paths. No provider calls, production changes or Level C activation occurred. RR-05 and IAA-01 await independent disposition. Scientific adjudication, acceptance preregistration and an independently authored corpus remain required. G05 stays open.

### Public experience and technical disclosure hardening — 2026-12-12

**Disposition — READY FOR INDEPENDENT REVIEW.** Owner-assigned presentation and disclosure work on `feat/05-quality-assurance` at unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, uncommitted. This assignment supersedes the earlier design rule that showed the transcription provider in results; `DESIGN_SYSTEM.md`, `TECHNICAL_SPEC.md` and `QA_PLAN.md` are updated to match.

Successful `/api/analyze` responses now pass an allowlist projection that omits `transcript.provider` and `citations[].criterionId`. Page copy and failure messages no longer name engines, tokens or quotas. External recipients remain named in the pre-submission privacy notice. The browser bundle no longer carries the engine-named keys of `tools/media-limits.json`. The evidence version moved below the sources. Localized 404 and page-error screens were added and `X-Powered-By` is off. Prompts, retrieval, claim extraction, scoring, eligibility, provider selection, quota logic and the E5 candidate were not changed.

Evidence: `npm run lint`, `tsc --noEmit` and the production build passed; Playwright 31/31 in demo mode with blank provider keys; no source maps or `.env.local` key values in `.next/static` or `public`. Vitest is 627/631 in this checkout and 630 passed with 1 skipped in a copy without `local/` and `.env.local`. The 4 local failures reproduced before this work: the owner's enrollment file enables WhatsApp text and four published-route tests read it, reaching a stubbed `fetch`. No real provider or platform request was made.

Open: privacy copy says external retention depends on each service's terms but does not state that unpaid Gemini input may be used for product improvement and human review (`TECHNICAL_SPEC.md` §6); the configured account tier was not verified. Owner visual checks and independent review are pending. G05 stays open.

### Public experience audit corrections — 2026-12-12

**Disposition — READY FOR TARGETED INDEPENDENT RE-REVIEW.** Corrections to the five Codex findings, uncommitted on `feat/05-quality-assurance` at unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. (1) The pre-submission notice lists transfers per step and configuration with Gemini and Groq data conditions and links; no zero-retention promise. (2) `summary` and `sources[]` are projected field by field. (3) The two route suites mock `loadLocalLiveMedia()`. (4) Causes stay server-side; public errors carry `category` and `next`, and `PROVIDER_ERROR` is published as `ANALYSIS_FAILED`. (5) Public results carry `catalogRevision` (`academic-1`), bound to the unchanged catalog digest under the technical lead's authorization; unregistered digests are refused.

Evidence: lint, `tsc --noEmit` and production build passed; Vitest 674/674 and Playwright 31/31 with the owner's enrollment and environment files present; `.next/static` has no source maps, catalog digest, cause identifiers, provider names or `.env.local` key values. No provider request or media acquisition. Catalog, prompts, scoring, retrieval, routing and owner configuration unchanged.

Open for the owner: Gemini billing and Groq Zero Data Retention settings are unverified. Google's unpaid terms ask for no personal information, and an enrolled video can show identifiable people; decide whether it may be sent. Owner visual checks and independent re-review are pending. G05 stays open.

### Final S2 product integration — 2026-12-12

E05, uncommitted on `feat/05-quality-assurance`, HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, approved main `d8ca9026e91f29a572590e642819180a089d601c`. The owner selected S2 and closed experimental research. The two authorized local Groq paths use one verification request with the selected prompt and structured response contract. Server-side validation binds the exact UTF-16 source, request-local citations and 24 draft clinical criteria to the selected revision. Downgrade-only safeguards feed the final public explanation, sources and deterministic scores. The exact serialized request uses a 512-token framing margin and 3,072 completion tokens within the existing 8,000-token admission budget and quota guard. Gemini, educational content, professional orientation, media authorization, transcription and transient handling are preserved.

Revision 2 uses the corrected S2 catalog with 30 total criteria and six sources. Its academic projection includes 24 criteria backed by four cited sources and has no professionally approved criteria. The revision 1 catalog and all historical scenarios and bindings are preserved. Public demo copy leads to prepared examples and describes live availability accurately. Empty and all-insufficient results communicate the extraction and evidence limitations, with N/D unsupported percentage and N/D or 0% coverage respectively. Provider names appear in the applicable pre-submission privacy disclosures.

The isolated S2 handoff reported 35/35 offline checks and measured the exact request-size boundary on synthetic text. Its authored responses tested rule consistency and did not establish scientific accuracy. The December 11 owner-reported WhatsApp and Instagram outcomes predate integrated S2. The owner accepted the documented extraction and classification limits, including missed claims, incomplete context, imperfect characterization and conservative abstentions. No new integrated live provider inference or media acquisition was performed. TikTok automatic processing remains unavailable. Existing research workspaces and historical results were preserved.

G05 remains BLOCKED. Items for owner resolution or explicit disposition are D20/D22 TikTok coverage, B03/QA01–QA03 reviewed authorized examples, the absence of integrated S2 live evidence, affected browser and assistive-technology checks, and focused independent technical review under the Audit Standard. B02 qualified Psychology review remains pending for clinical validation or broader deployment under D17. B04 institutional operations and B05 authorization and privacy conditions remain open within their respective scope. No release or deployment was authorized. See [QA_REPORT.md](QA_REPORT.md#final-s2-product-integration--2026-12-12) for the engineering checks.

### E05 final stabilization — 2026-12-12

The owner assigned corrections for Claude Code findings H-01 and M-01–M-03 on `feat/05-quality-assurance` at unchanged HEAD `31eb55946db51f75e955ff0b1704a0b807c2b2e7`, approved main `d8ca9026e91f29a572590e642819180a089d601c`. The uncommitted S2 integration was preserved. Prompt, wire schema, catalog files and both public revision bindings retain their identities.

- **H-01:** Local S2 input hints describe the variable practical capacity before submission. The text hint initially gave about 1,500 UTF-16 units as a measured reference for one ordinary-prose sample. The final owner decision below supersedes that guidance. The Reel hint explains that the transcript can exceed verification capacity after the media passes duration and size limits. Structural refusals preserve the input and suggest a briefer passage with its context or an enrolled clip with less speech. The 8,000-token serialized request cap, 512 framing margin and 3,072 completion reserve remain in effect.
- **M-01:** The server filters request-authorized citations by characterized population, relationship and intervention for every status. If all citations for an assessed claim are removed, the result abstains. Missing context is distinguished from missing applicable evidence. Explanations, source lists and scores are assembled from the retained criteria and final classifications. This is a deterministic compatibility check. Errors in claim characterization and same-scope semantic relevance remain possible.
- **M-02:** Before Reel acquisition or scratch allocation, local Groq S2 checks its existing quota and holds against the known 3,584-token minimum. It holds no capacity. Exact synchronous admission still follows transcription and scratch cleanup. Single flight, cancellation, timeouts and privacy protections remain in effect.
- **M-03:** README, QA plan, QA report and technical specification describe the stabilized limits, protections and evidence. No live requests, media acquisition or new experiments occurred.

Claude Code completed the focused technical re-review because AGY was unavailable for this follow-up. The owner’s acceptance is recorded below. G05 remains BLOCKED on the remaining criteria in the preceding integration record. See [QA_REPORT.md](QA_REPORT.md#e05-final-stabilization--2026-12-12).

### Final stabilization owner decisions — 2026-12-12

The owner accepted H-01's admission safeguards and 8,000-token limit, M-02's quota precheck, and M-03 subject to the final documentation corrections. The local WhatsApp hint and README now suggest about 900 characters for an initial excerpt, with no guarantee of admission. Capacity depends on text complexity, evidence criteria and the total serialized request size.

The owner accepted M-01's conservative abstention when no applicable citation remains, including claims proposed as `UNSUPPORTED`. The unsupported percentage uses the final unsupported count divided by the final assessed count. A formerly unsupported claim that abstains leaves both counts, while remaining in the total identified count used for coverage. If no claims remain assessed, the unsupported percentage is N/D. The scoring formulas and historical results retain their existing definitions and bindings.

### User-facing service disclosures — 2026-12-12

The owner directed the removal of provider, model and tool names from product copy. The pre-submission notice identifies external services by processing role and links their applicable policies with neutral labels. It distinguishes server-side transcription from external transmission of video and audio, and describes the text received for verification. It preserves the applicable data-use conditions and states that third-party retention cannot be guaranteed. Demo notices still state that content is not sent to external services. Provider integrations, S2 and operating configuration were not changed. Focused rendered-copy tests passed 62/62 across four files. G05 remains open.

### E05 Git recovery and verification — 2026-12-12

The owner authorized four local commits on `feat/05-quality-assurance` above the E05 checkpoint `31eb55946db51f75e955ff0b1704a0b807c2b2e7`. The approval covers the 114 inventoried paths. The first three commits are `46805b04f66e4cae12b6418bcef485bb787d96ff` (12 tooling files), `4d6360867984e036a233514ae7a2556ca41178e6` (2 quota files) and `17eb06d8d317bbadb75bbfc88776acff8baab911` (90 integration files). The documentation commit contains this record and the remaining 10 paths. The only source or test edit during recovery removed a blank line at EOF in `tests/unit/academic-safeguards.test.ts`.

- The tooling snapshot passed `bash -n tools/media-acquisition/fetch-ytdlp.sh` and `/usr/bin/python3 -IB` for `test_acquire.py`, `verify_adapter.py` and `tools/transcription/test_transcribe.py` with a scrubbed environment. Adapter replay recorded zero real network calls. The quota snapshot passed `npm test -- tests/unit/groq-quota.test.ts` (9/9). All commands exited 0.
- The integration snapshot passed `npm run lint`, `npm run typecheck`, `npm test -- --reporter=dot` (714/714 across 33 files), `npm run test:acquisition`, `npm run test:transcription`, `npm run build -- --webpack` (40/40 prebuild evidence tests), and `npm run test:e2e -- --workers=2` (31/31 Chromium). Each command exited 0. The staged snapshots used `unshare -Urn`, no provider credentials and local loopback for Chromium. The build used the cached font fixture recorded in QA_REPORT.md. S2 prompt and schema assertions, catalog bindings, hosted demo isolation and client privacy checks passed. The route trace included both S2 artifacts and 37 public build and static assets had no configured credential values or source maps.
- The absolute links in this handoff were reviewed. All 24 historical local links resolve on the owner machine and remain references to preserved workspaces. The evidence they point to stays in those workspaces.

G05 remains BLOCKED on the recorded acceptance criteria. Request independent review of the recovered sequence under AUDIT_STANDARD.md. This recovery involved no external provider call, media acquisition from a platform, push, merge or deployment.

### V1 scheduling and Amplify demo readiness — 2026-12-12

The owner authorized this E05 work on `feat/05-quality-assurance` at `e9dcfd891e10f8daba2d2a1e91d890f70835e256` and confirmed the existing untracked capability audit must stay in place. The global live lock was replaced by independent process-local admission for one media request and two text requests. Slots reopen on settlement. The baseline production application had no fixed pacing delay. The existing per-request limits, provider capacity controls and S2 contracts still apply.

The AWS Amplify Gen 3 artifact builds and runs locally on Node 24 in credential-free demo mode, including under conflicting runtime settings. The [deployment instructions](README.md#aws-amplify-gen-3-deployment) distinguish the demo, local live capabilities, and hosting limits. Hosting preparation occurred within E05. AWS preview, release and E06 remain pending.

General public URL processing is blocked under D22/D24 and the security requirements for widened acquisition. Keep the selected local Reel boundary until a permitted access method, processing rights and downstream egress enforcement are established and independently tested. The current media request budget also exceeds the Amplify invocation limit. The owner must disposition broader URL scope and the required original TikTok flow or authorize a separately scoped acquisition qualification. G05 remains BLOCKED on the existing release evidence. The independent reviewer issued PASS WITH OBSERVATIONS for the scheduling, artifact and scientific preservation subset. Tests, build results and remaining manual work are recorded in the [QA report](QA_REPORT.md#e05-v1-scheduling-and-amplify-readiness--2026-12-12).

### Vercel Preview preparation — 2026-12-12

The owner reported AGY's independent verdict of **APPROVED WITH CONDITIONS** for a credential-free Vercel Preview and authorized the E05 feature-branch commits and push. Preview uses prepared examples and demo-only configuration. Amplify remains a deployment alternative. G05 is **BLOCKED**. Hosted QA32 and the preview URL remain pending verification. See the [review record](QA_REPORT.md#vercel-preview-pre-deployment-review--2026-12-12) and [Preview instructions](README.md#vercel-preview).

### Vercel Services implementation — 2026-12-12

The owner's assignment continued from `51aa19e` after an interrupted implementation session. The inherited change was the pinned, checksum-verified model step in `tools/transcription/fetch_model.py`. No commit, push, merge or deployment was made. `CAPABILITY_CONSTRAINTS_AUDIT.md` was not modified.

- **Delivered:** `vercel.json` with the public Next.js service and the internal container service, the service and its image, hosted configuration and Firewall admission, the acquisition egress policy, and offline tests. Design in the [technical specification](TECHNICAL_SPEC.md#hosted-audiovisual-analysis-on-vercel-d31); setup in the [README](README.md#vercel-services).
- **Retained:** S2 prompt, schema, catalog revisions, scoring, citation safeguards, public result allowlist and visual identity. Enrollment stays per publication: processing rights cannot be established from a public link (D22).
- **Privacy finding, fixed:** ONNX Runtime 1.32.0 enables Microsoft telemetry by default. A session file showed it was active in the container and was also present in the local `/tmp`. Whether local runs transmitted anything is unknown. Both runners now disable it.
- **Offline evidence:** `npm run lint`, `npm run typecheck`, `npm test` (752/752), `npm run test:acquisition`, `npm run test:transcription`, `npm run build`, `VERCEL=1 npm run build` and `npm run test:e2e` (31/31) passed. `vercel.json` validated against the published schema. The image built and, on synthetic speech, transcribed a 180 s clip in 43 to 47 s limited to 1 vCPU and 2 GB, peaking near 850 MB. The hosted CPU is unmeasured.
- **Not run:** Vercel build or deployment, service binding, Firewall rule, container registry usage, platform acquisition and provider inference. Manual checks of hosted copy remain for the owner.
- **Open:** B05 authorization, rights and exact Reels; Free tier confirmation; whether the Hobby Firewall rule counts the shared key or the caller IP; container Beta behavior and any registry storage charge on Hobby; independent AGY review. G05 remains BLOCKED.

### Vercel Services remediation (AGY F-01 to F-06) — 2026-12-12

Owner assignment to resolve AGY's independent review findings on the pending work from `51aa19e`. No commit, push, merge, deployment, external resource, live inference or media acquisition. `CAPABILITY_CONSTRAINTS_AUDIT.md` was not modified. This supersedes the Firewall-based admission and the three-publication limit described in the entry above.

- **F-01:** shared Groq quota and capacity leases in an Upstash-compatible Redis, fail closed. The Firewall check is optional.
- **F-02:** NAT64, SIIT and other special IPv6 forms refused; resolver answers and peers checked; process launches refused; five redirects; transcription restrictions installed before model imports.
- **F-03:** service secret with constant-time verification.
- **F-04:** readiness, authorization, capacity, precheck, optional abuse check, work, atomic reservation.
- **F-05:** role-based wording with direct privacy policy links.
- **F-06:** SIGTERM cancellation and cleanup, verified account switching, no setuid files.
- **Enrollment:** the owner's assignment states that three publications was a prototype restriction. The numerical limit is removed; each publication still needs individual listing.
- **Offline evidence:** `npm run lint`, `npm run typecheck`, `npm test` with `TEST_REDIS_PORT` (783/783; without it 772 pass and 11 Redis tests are skipped), `npm run test:acquisition`, `npm run test:transcription`, `npm run build`, `VERCEL=1 npm run build` and `npm run test:e2e` (31/31) passed. The rebuilt image passed the egress, acquisition and service suites, refused work without a secret or as a non-root server, stopped an active job on SIGTERM in under 1 s, and ran the transcription runner on a synthetic tone with its network block.
- **Not run:** Vercel build or deployment, Upstash, Firewall, platform acquisition, provider inference. Manual checks of the privacy notice (layout, links, assistive technology) remain for the owner.
- **Independent re-review:** the owner reported AGY's final targeted remediation verdict, **PASS WITH CONDITIONS**, with offline defects F-01 to F-06 resolved. See the [QA record](QA_REPORT.md#vercel-services-targeted-remediation-re-review--2026-12-12).
- **Open:** hosted validation; provisioning and activation authorization; B05. G05 remains BLOCKED.

#### Approved D24/D31 amendment (D32)

Status: **APPROVED** by the owner on 2026-12-12. It amends D24 for the hosted path and D31 for quota enforcement. `HOSTED_LIVE_ANALYSIS` stays unset until activation is separately authorized.

> Live processing is authorized only by trusted configuration that the owner controls on the deployment side, never by anything a request supplies. Locally this is the git-ignored `local/live-media.json`, which environment variables still cannot grant or widen. On Vercel it is the server-only variables `HOSTED_LIVE_ANALYSIS`, `HOSTED_LIVE_INSTAGRAM_REELS` and `HOSTED_LIVE_WHATSAPP_TEXT`, set by the owner in the hosting project; for this path only, this replaces D24's rule that environment variables cannot grant authorization. Request bodies, headers, query parameters, cookies and browser values never grant or widen it. Each publication is listed individually, with no numerical limit, and listing records the owner's acknowledgement of platform access, media rights, provider terms and B05. Cross-instance enforcement under D31 uses an owner-approved free Redis store that holds only counters and opaque identifiers; Vercel Firewall rate limiting is optional. Provisioning and activation need separate authorization.

Conflict resolved: D24 said environment variables cannot grant or widen authorization, while the hosted path implemented under D31 reads its authorization from them. D32 resolves it for that path only.

### Hosted acquisition denial diagnostics — 2026-12-14

Owner assignment on `fix/hosted-acquisition-diagnostics`, from `4c02588`. No commit, push, merge, deployment, live acquisition or inference.

- **Delivered:** private server-log fields `denialTrigger` (`path`, `title`, `form`) and `denialStep` (`home`, `ruling`, `publication`). Acquisition decisions, denial classifications and the public API are unchanged.
- **Documented, unchanged:** a redirect to `/accounts/login/` (trailing slash) is labelled `access_interstitial`, not `login_required`. A login form on an otherwise downloadable public page denies it (synthetic fixture).
- **Offline evidence:** `npm run test:acquisition`, `npm run test:transcription`, `npx vitest run` on the four affected files (198/198), `npm run lint` and `npm run typecheck` passed. The full suite, build, end-to-end tests and image build were not run.
- **Open:** independent review; owner approval for commit and deployment; separate authorization for one hosted attempt. G05 remains BLOCKED.

### Hosted verification span diagnostics — 2026-12-14

Owner-authorized E05 follow-up on `fix/hosted-span-resolution` at baseline and HEAD `4c025881c944b22c968e2d8ae27cdc37522bb38c`. The private verification failure event records the first allowlisted `spanFailure` and, for `no_literal_match`, whether the exact quotation appears anywhere in the decoded source. The check runs after rejection. The logger preserves `repeated_occurrence_needs_context_adjudication` through an explicit category exception. Exact UTF-16 localization, scientific judgments and the public response retain their existing behavior.

- **Targeted offline checks, exit 0.** `npm test -- --reporter=dot --no-cache tests/unit/source-segments.test.ts tests/unit/live-media-transcript.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/live-media-diagnostics.test.ts` passed 38/38. `npm test -- --reporter=dot --no-cache tests/integration/hosted-live.test.ts tests/integration/live-media.test.ts -t 'keeps the hosted response private|verifies pasted text under|sanitized line|distinguishes a .* failure in the diagnostics|keeps the proposed count|publishes S2|rejects distinct occurrences|claim that is not an exact quotation'` passed 24 with 146 filtered out. `npm run lint`, `npm run typecheck` and `git diff --check` passed. Tests and npm checks used a scrubbed environment and `unshare -Urn`.
- **Baseline comparison, exit 0.** The temporary synthetic probe ran 36/36 at baseline and 36/36 with the change using Vitest `run --reporter=dot --no-cache`. `cmp baseline-responses.jsonl implementation-responses.jsonl` found all 35 hosted public responses byte-identical, including status, headers and body. The remaining case exercised the final guard with deliberately inconsistent segment offsets.
- **Open.** The December 14 production failure remains unattributed. AGY review requested through the owner under the Audit Standard and QA Plan. No live inference, media acquisition, full suite, browser checks, commit, push, merge or deployment. G05 remains blocked under its existing criteria.

### Hosted diagnostics integration — 2026-12-14

E05 candidate on `fix/hosted-diagnostics` at unchanged HEAD and verified remote main `4c025881c944b22c968e2d8ae27cdc37522bb38c`. The combined private logger preserves the acquisition denial enums, verification span enums, exact-match presence flag and repeated-occurrence category. Acquisition decisions, scientific acceptance and rejection, and public API fields retain their existing behavior.

**Owner-reported production observations.** A complex WhatsApp message failed with `span_unresolved`. A single physical-activity claim completed with insufficient evidence. A single claim attributing depression exclusively to serotonin completed with 100% coverage, was classified as unsupported, and cited WHO. A message combining those two individually successful claims completed technically, with both claims classified as insufficient evidence. Three of four observed attempts completed technically. This small sample does not estimate reliability. Automated checks did not replay these production attempts.

**Integration checks.** With a scrubbed environment and isolated network namespace, `npm test -- --reporter=dot --no-cache tests/integration/hosted-live.test.ts tests/integration/live-media.test.ts tests/unit/live-media-diagnostics.test.ts tests/unit/live-media-transcript.test.ts tests/unit/media-acquire.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/source-segments.test.ts` passed 246/246 across seven files. `npm run test:acquisition` and `npm run test:transcription` exited 0 with loopback enabled in the namespace. The first acquisition run exited 1 because loopback was down for the egress test. `npm run lint`, `npm run typecheck`, and `git diff --check` exited 0. A separate synthetic Vitest replay passed 36/36, and `cmp baseline-responses.jsonl integration-responses.jsonl` confirmed 35 byte-identical public HTTP responses. Both source patch fingerprints and statuses matched their pre-integration snapshots. The original untracked audit file retained its checksum.

B01 and B02 are ready for independent AGY review under the Audit Standard and QA Plan. No live inference, audiovisual acquisition, full regression suite, browser checks, commit, push, merge, or deployment occurred.

B05 scientific classification consistency remains open and was outside this assignment. The exact cause of the reported span failure remains unresolved. G05 remains BLOCKED.

### B02 hosted verification reliability — 2026-12-14

E05 follow-up on `fix/hosted-verification-reliability` at `8867a834a42973934bb44f795b0dbf29c6c3a5b2` (PR #9 merge, matching local `origin/main`). The owner reports that PR #9 is deployed. This follow-up is local and uncommitted.

- **Quota reproduction PASS.** Redis retains each full reservation for the 60-second and daily windows, including after valid or invalid output. The short synthetic S2 input serialized to 4,006 tokens and reserved 7,590 (4,006 + 512 framing + 3,072 completion). Two calls require 15,180 TPM. A 5,120-token usage report leaves the reservation intact under current policy. Even charging exactly 5,120 would leave 2,880 TPM, below the 3,584 framing-plus-completion reserve alone. The empty-source sizing probe, which is outside accepted inputs, already reserved 7,570. A repeat request was refused before dispatch within the minute and accepted for inference after rollover with no competing usage or active hold. Hosted refusals are consistent with this policy. The production event alone cannot distinguish rolling windows, provider hints and holds.
- **Corrective retry BLOCKED.** QA16 specifies one attempt. Request counters would need two admissions under the existing 30 RPM and 1,000 RPD limits, as well as 200,000 TPD capacity. Two sequential calls could occupy one existing lease, but the 60-second text budget leaves no time beyond two full 30-second attempts. Media would require 240 + 30 + 30 + 10 = 310 seconds at the existing stage bounds, beyond the 280-second request budget and the 300-second function limit. The existing manual resubmission path can use a new reservation after capacity recovers. Invalid-to-valid and invalid-to-invalid synthetic sequences were exercised across fresh requests. Automatic replacement and two-call token reconciliation are NOT RUN because no corrective retry is feasible under these bounds.
- **Backoff fix PASS.** A mock store returned HTTP 200 with an unexpected acknowledgement for the 429 observation, and baseline dispatched another inference during the hold. The shared quota now requires the Lua script's expected numeric acknowledgement and otherwise applies the existing instance-local hold. The shared hold still depends on a working store. Tests cover expiry, distributed backoff, lease release, cancellation, verification deadline, redaction and valid insufficient-evidence output. The S2 prompt, schema, model, catalog, safeguards, literal matching, scoring and public contract match the baseline.
- **Targeted checks, exit 0.** `npm test -- --reporter=dot --no-cache tests/integration/hosted-live.test.ts tests/unit/groq-analysis.test.ts tests/unit/groq-quota.test.ts tests/unit/scientific-pipeline.test.ts tests/unit/source-segments.test.ts tests/unit/live-media-diagnostics.test.ts` passed 130/130. `npm test -- --reporter=dot --no-cache tests/integration/shared-quota.test.ts` passed 13/13 with `TEST_REDIS_PORT` set to a disposable loopback Redis 8 from the local image. `npm test -- --reporter=dot --no-cache tests/integration/live-media.test.ts -t 'publishes S2|builds public explanations|rejects distinct occurrences|fails closed on tampering|applies the exact S2 request budget|bounds active text verification|releases text capacity|applies the shared quota'` passed 11 with 101 filtered out. `npm run lint`, `npm run typecheck` and `git diff --check` passed. The pre-fix regression probe exited 1 with the unexpected-acknowledgement case failing and both quota replay cases passing. The first typecheck exited 2 on implicit return types in the new test table, and the rerun passed after simplifying the table. Checks used a scrubbed environment and, apart from the loopback Redis test, a network namespace.
- **Gate.** G05 remains BLOCKED. Independent AGY review requested through the owner under the Audit Standard and QA Plan. Live inference, media acquisition, hosting changes, full regression, builds, browser checks, commits, pushes, merges and deployments were outside this follow-up. B05 remains out of scope. `CAPABILITY_CONSTRAINTS_AUDIT.md` remains untracked with its original SHA-256. Await owner authorization.

### Local usability improvements (D35) — 2026-12-28

**Stage and baseline.** Owner-authorized local work after E05, uncommitted on `main` at `80a0a21`. The owner's own uncommitted edit of `src/lib/analysis/academic-presentation.ts` (lock set to `false`) was present before this work, was not modified, and must not be committed.

**Findings.** The application had no fixed cooldown. One S2 request reserves about 7,600 to 8,000 of Groq's 8,000 tokens per minute, so about one analysis fits per minute and 25 per day. Reels were refused before download even when the quota would have freed up during download and transcription. Individual publications were restricted by the exact match in `analyze-handler.ts`.

**Changes.** Optional `allowAnyPublicInstagramReel` in the local file. Known waiting times from the in-process quota. A bounded wait for local Reels before their only verification request. `temporary_limit`, `daily_limit` and `retryAfterSeconds` in the error contract, and NDJSON progress for a waiting analysis. Separate screens for processing, waiting, short limit, daily limit and failure. A notice that results are not guaranteed. `npm run dev:local`. Contracts are in [TECHNICAL_SPEC.md](TECHNICAL_SPEC.md#controlled-local-audiovisual-demonstration) and setup in [README.md](README.md#any-public-reel-local-only).

**Unchanged.** Prompts, safeguards, claim validation, scoring and both evidence catalogs (hashes compared before and after), acquisition and transcription tools, shared quota, provider limits, concurrency, and the 60 s and 130 s budgets. No TikTok support.

| Check | Result |
|---|---|
| `vitest run`, committed lock (isolated copy) | PASS, 894 passed, 13 skipped (12 need Redis, 1 needs the local Whisper installation) |
| `vitest run`, working copy | 890 passed, 12 skipped, 5 FAIL. All five are in `academic-deployment.test.ts` and are caused by the owner's local lock edit. The Whisper runner test ran and passed here |
| `npm run build` and `npm run test:e2e`, lock on | PASS, 36 passed, 20 skipped (submission tests do not apply) |
| `npm run build` and `npm run test:e2e`, lock off | PASS, 55 passed, 1 skipped |
| `npm run lint`, `tsc --noEmit`, `git diff --check` | PASS |
| `npm run test:acquisition`, `npm run test:transcription` | PASS |
| `npm run build:amplify`, lock on and lock off, artifact run without network under live settings and an open authorization file | PASS. Reel and text requests returned 422, with no outbound fetch or child process |
| `npm run dev:local` in Chromium with stubbed acquisition, transcription and Groq | PASS. Listened only on `127.0.0.1`; a Reel waited 59 s and made one verification request |

**Limitations.** No live provider or platform request was made, so acquisition of unlisted Reels and real Groq timing are NOT RUN. The quota count is per process: other uses of the same account, or a restart, make it optimistic until Groq answers 429. Capacity is roughly 1,200 to 1,500 characters of speech. With the lock off, a hosted build still refuses every analysis but shows an enabled form.

**Gate.** G05 remains BLOCKED. Owner checks NOT RUN: Firefox, Edge, 200% zoom, assistive technology and visual approval of the new states. Independent review followed; see the remediation record below.

### D35 audit remediation (AUD-D35-01 to 04) — 2026-12-28

**Stage and baseline.** Owner-authorized, limited to four findings, uncommitted on `main` at `80a0a21`. AGY's report was not available to the implementer; the findings were taken from the owner's assignment and reproduced from the code. The owner's local lock edit is unchanged and must not be committed.

| Finding | Cause | Resolution | Evidence |
|---|---|---|---|
| AUD-D35-01, Medium | The 30 s provider timer started before the quota wait. If the quota refused again after a longer wait, the expired timer turned the refusal into `ANALYSIS_TIMEOUT` | `groq-analysis.ts` restarts the provider deadline after every wait, before admission is asked again. `hold.until`, the 130 s budget, the 30 s inference deadline and cancellation are unchanged | `live-media.test.ts`: `daily_limit` and `temporary_limit` (with its time) after a 59 s wait, a full 30 s and no more after the wait, cancellation at 45 s |
| AUD-D35-02, Low | A limit could expire between the refused reservation and the question of how long it lasts. The request was then refused without a time although capacity was free | One more admission attempt, only when the quota reports that nothing blocks the request. It applies to the reservation and to the check before download. It fails closed after that, and a quota that reports no times (hosted) is not asked again | `groq-quota-boundary.test.ts`: both boundary outcomes, bounded attempts, one dispatch, and a sweep of the expiry across consecutive clock reads |
| AUD-D35-03, Low | The browser reader never cancelled or released the stream. A server rejection after the wait started left the stream open and the rejection unhandled | The reader always cancels and releases, without delaying or replacing the outcome. The server ends the stream with the existing `SERVICE_UNAVAILABLE` body, or fails it if no body can be produced. The public contract is unchanged | `analysis-response.test.ts`, `live-media.test.ts`, and one browser test in `smoke.spec.ts` |
| AUD-D35-04, Informational | Outdated branch description. The private academic PDF was untracked but not ignored | Current state above. `.gitignore` excludes PDF files in the repository root. The document was not moved or deleted, and no PDF exists in Git history | `git check-ignore`, `git log --all -- '*.pdf'` |

**Reproduction.** The final tests run against the pre-remediation sources (hashes matched) gave 16 failures. All pass after the changes.

| Check | Result |
|---|---|
| `vitest run`, committed lock (isolated copy) | PASS, 914 passed, 13 skipped (12 need Redis, 1 needs the local Whisper installation) |
| `vitest run`, working copy | 910 passed, 12 skipped, 5 FAIL. The same five lock tests in `academic-deployment.test.ts` as before, caused by the owner's local lock edit |
| `npm run lint`, `npm run typecheck`, `git diff --check` | PASS |
| `npm run build` and `npm run test:e2e`, lock on | PASS, 36 passed, 21 skipped (submission tests do not apply) |
| `npm run build` and `npm run test:e2e`, lock off | PASS, 56 passed, 1 skipped |
| `npm run test:acquisition`, `npm run test:transcription` | PASS |
| `npm run build:amplify`, lock on and lock off, artifact run without network under live settings and an open authorization file | PASS. Reel and text requests returned 422. No `fetch` or child process; the only socket was the adapter's own startup check of `localhost` |
| Production server and Chromium without network, stubbed media and Groq, real time | PASS. After a 59 s wait the page showed the daily limit, and in a second run the temporary limit with its countdown. Cancelling 35 s into a wait sent nothing and freed the slot for a new Reel |

**Unchanged.** Prompts, evidence catalogs, scoring, evaluation logic, dependencies and time budgets.

**Not run.** Live provider or platform requests, Redis tests, the hosted Amplify site, and the owner's manual checks listed under D35.

**Gate.** G05 remains BLOCKED. Closure and acceptance are recorded below.

### D35 owner acceptance — 2026-12-28

The owner formally accepted D35 within its approved local usability scope. The review verdict, the manual checks and the live local results below are recorded as reported by the owner.

| Item | Outcome |
|---|---|
| Independent review (AGY) | PASS |
| AUD-D35-01 to AUD-D35-04 | CLOSED |
| Automated tests, committed lock enabled | 914 passed, 13 skipped |
| Pending manual checks | Confirmed satisfactory by the owner |
| Local use with public Instagram Reels that were not preselected | Acquisition, transcription and analysis completed successfully |

**Observed limitations, open as future work.** None of these is resolved by D35, and the successful local runs do not establish general reliability. Any change to them needs separate owner authorization, and scientific content still needs professional review.

- Literal-span validation fails intermittently, which ends the analysis without a result.
- Some analyses are inconclusive.
- Scientific coverage is limited.
- Claims are fragmented excessively.

**Authorization.** The owner authorized the branch `feat/d35-local-usability`, its commit and push, and a pull request to `main`. Merging, manual deployment and further live requests are not authorized. The committed academic lock stays enabled; the owner's local edit is excluded. G05 remains **BLOCKED**.
