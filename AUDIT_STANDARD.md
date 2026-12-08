# VerificaMente — Independent Audit Standard

**Version:** 1.0 | **Status:** Adopted by the owner on 2026-12-08

Adapted from Devengo Independent Audit Standard v1.1. This is a project-specific audit method, not a new product specification.

## 1. Purpose and authority

Try to falsify correctness with independent evidence; recommend approval only when evidence supports it. Applies to every independent reviewer regardless of agent, model or effort. Read [AGENTS.md](AGENTS.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), the active gate in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), [QA_PLAN.md](QA_PLAN.md) and relevant scope, technical, design and evidence specifications, contracts, fixtures and previous findings. Owner-approved scope and gates prevail. Report conflicts; do not silently change requirements or add features.

Disclose prior involvement; implementers cannot be sole independent reviewers. Owner alone approves stages. A qualified human Psychology professional alone supplies required professional review; software QA cannot substitute for it. Remain read-only with respect to source, docs, dependencies, Git and approval records unless authorized. Use temporary scripts and artifacts outside tracked source or existing ignored locations. Obtain authorization before installing dependencies, accessing live providers, changing Git, deploying or advancing stages. Use synthetic or explicitly authorized content only.

## 2. Audit workflow

### A. Establish review boundary

- Record stage/gate, revision, branch, HEAD, baseline, agent/model/effort if known, environment and authorized scope.
- Inspect tracked and substantive untracked changes, including new files omitted by ordinary diffs. Record initial Git state and hashes of relevant protected files and prior reviews; preserve owner changes.
- Build requirement-to-evidence matrix using applicable QA IDs and gate criteria. Identify exclusions, prior findings, open conditions and shared consumers.
- Select risk-based independent probes before running existing suites. Initial reviews search broadly within scope; closure reviews reproduce previous findings and neighboring cases; gate reviews check integrated behavior. Do not repeat unrelated audits without material changes.
- For design or contract-only work, exercise concrete counterexamples against proposed states, schemas and specifications; do not claim executable verification before implementation exists.

### B. Scientific evidence and independent calculations (when applicable)

- Trace each material factual claim and classification to the approved evidence methodology and exact relevant criterion/source. Confirm scope, context, population, limitations and whether evidence actually supports the conclusion. A source discussing misinformation prevalence or literacy is not automatically clinical evidence for a specific claim.
- Maintain an evidence ledger: criterion/claim ID, institution/authors, title, direct URL/DOI, section/page/paragraph, precise supporting paraphrase or short excerpt, publication/update and access dates where available, review status and applicability. Distinguish direct reading from snippets, secondary summaries and inaccessible sources. Never infer confirmation from inaccessible material or search absence.
- Verify approved-only criteria, valid source IDs, catalog version, and documented human review provenance. Agents must not create professional approvals. Flag conflicts or outdated/unconfirmed resources; do not reopen approved research without material evidence or authorization.
- Distinguish unsupported from insufficient evidence, contradiction from lack of support, partial context from full support, and personal experience from factual claims. Check quotations, negation, qualifiers and deduplication. Human validation is mandatory where the approved gate requires it; report missing validation separately from technical correctness.
- Independently derive counts and percentages using hand calculations or a separate oracle that does not import production scoring code. Use approved formulas: unsupported / evaluated × 100; evaluated / identified × 100 for coverage. Evaluated = supported + partial + unsupported. Exclude insufficient evidence from evaluated denominator; follow approved exclusions and rounding rules. Zero evaluated yields N/D; zero identified yields N/D coverage. Verify counts, rounding, display, accessible equivalent and API/UI reconciliation. Do not confuse 0% with unknown or imply the score is percentage of video duration, clinical risk or truth probability.
- Record inputs, expected/actual outputs, differences, rounding rules and formula references. Validate oracle with hand examples; distinguish executed cases from inspection-only cases. An arithmetic oracle does not validate clinical classifications.

### C. Challenge implementation end to end

Inspect schemas, domain logic, adapters, fixtures, UI transformations and output types; follow input to visible result. Choose applicable risk families (not an exhaustive Cartesian product):

| Family | Independent probes |
|---|---|
| Input and boundaries | Empty/whitespace, malformed JSON, limits below/at/above, Unicode, unsupported platform, URL spoofing, unknown URL |
| Claim semantics | Negation, quoted myth refuted, duplicates, mixed topics, personal experience, ambiguous context, no claims |
| Evidence | Unapproved/missing/irrelevant criterion, invented source ID, unsupported vs insufficient, inconsistent fixture/version |
| Scoring | All supported/unsupported/partial/insufficient, zero claims, mixed statuses, rounding, low coverage |
| State transitions | A→B→A, valid→invalid→valid, submit→reset, rapid duplicate submits, stale response, recoverable input |
| Provider | Missing configuration, timeout, refusal, malformed response, prompt injection, no silent fallback, demo no live calls |
| Privacy/security | No arbitrary remote fetch, SSRF, unsafe rendering, secrets/client bundle, network/storage/log/cache leakage, server-controlled mode, conditional abuse controls |
| Presentation | Accurate labels, N/D, explicit demo vs AI, coverage and limits, no fabricated progress or misleading claims |
| Education/orientation | Exactly approved pieces and guide, citations, confirmed authorized contacts, non-diagnostic language |
| Visual identity | Approved brand/assets, editorial composition, consistency, typography, responsive states, no default template appearance |

For shared components, verify affected consumers and consistent semantics across API, state, UI and accessibility output. For pre-implementation contracts, verify representability, sufficient inputs, deterministic error precedence and honest unavailable states. Reproduce each previous counterexample and neighboring cases; if authorized and feasible, demonstrate regression failure on an isolated vulnerable revision without altering working tree. Inspect whether tests assert user-visible outcomes rather than implementation details. Explain significant omissions.

### D. Independent browser and visual checks

For implemented UI, exercise real browser interactions against local application, preferably production build for gate verification. Do not rely solely on screenshots, code inspection or existing E2E tests.

- Create independent Playwright probes or equivalent when feasible: real keyboard entry, focus, blur, clearing, platform changes, loading, error, empty and result states as applicable.
- Compare actual compositions with owner-approved design, including illustration consistency, typography, spacing, icons, contrast and states. Record viewport and browser; distinguish subjective polish suggestions from acceptance defects. Owner retains art-direction approval.
- Verify mobile (including 320px where required), desktop, 200% zoom, reduced motion, keyboard and applicable browser coverage according to QA_PLAN.md. Do not require unapproved themes.
- Inspect live regions and focus independently from visible content. DOM inspection or automated accessibility scans do not prove actual screen-reader speech. Record manual assistive technology separately.
- Inspect requests, storage, URL, logs and cache behavior using synthetic data; check demo does not contact AI providers. Avoid capturing personal information or keys.
- List affected consumers not exercised and reasons. Distinguish visual screenshot evidence from actual interactions.

### E. Required quality gates

Run repository-defined applicable commands (npm ci when authorized, lint, typecheck, full unit suite, production build, required E2E, workflow validation when applicable, whitespace/diff checks including substantive untracked files). Use actual scripts and documented environment; do not silently substitute narrower checks or invent thresholds. Record command, exit code, counts, coverage if measured, environment and failures. No live provider calls without explicit approval. Do not weaken assertions or skip failures. Distinguish local workflow validation from GitHub Actions execution, and local build from Vercel deployment. High coverage is not proof of correctness. A reproducible material defect overrides passing suites.

### F. Integrity and evidence preservation

- Compare final Git state and protected files/hashes against start snapshot and previously trusted baseline where available. Verify manifests/lockfiles, scope, approval records and existing owner changes. Report incidental artifacts. Unchanged during audit is not necessarily identical to approved baseline.
- Check unpublished commit metadata/messages and public-facing contributor files against AGENTS.md attribution rules; report unauthorized agent authorship, co-author trailers, promotional signatures, unnecessary private paths or secrets using redacted evidence. Do not rewrite history or alter identities. Preserve legally required notices and legitimate human attribution.
- Preserve independent scripts, expected/actual outputs, logs and screenshots outside tracked source. Provide usable paths, reproduction commands, versions and setup; include SHA-256 manifest where feasible. Distinguish temporary from durable evidence and request authorization before copying into persistent/tracked locations. Never include actual private or clinical data, credentials or unnecessary workstation identifiers. A path alone does not prove accessibility or reproducibility.

## 3. Evidence labels

- **Independent:** separate oracle, probe or direct verification.
- **Existing suite:** confirmed by existing test without independent reproduction.
- **Inspection:** derived from reading code/docs.
- **Not verified:** not executed, unavailable or out of scope; explain reason and impact.

Use PASS / FAIL / BLOCKED / NOT RUN / N/A for individual checks with rationale. Do not treat implementation reports as independent evidence. Do not invent findings or imply a screenshot proves all transitions. Record actual human review separately.

## 4. Findings and verdicts

| Severity | Typical impact |
|---|---|
| Critical | Severe privacy/security breach or catastrophic unsafe clinical behavior |
| High | Material scientific misrepresentation, fabricated evidence/approval, wrong score, major broken flow or user harm |
| Medium | Meaningful validation, state, integration, accessibility, visual acceptance or disclosure defect |
| Low | Limited-impact presentation, documentation or maintainability defect |

Apply QA_PLAN.md and active gate criteria; severity does not alone determine blocking status. Each finding: ID, severity, requirement, file/line, prerequisites, reproduction, expected/actual, impact, evidence and suggested correction/acceptance test. Distinguish confirmed defects from hypotheses and optional improvements. Track finding closure as CLOSED, PARTIALLY OPEN, OPEN or NOT VERIFIED.

- **PASS:** all mandatory evidence present, no material unresolved defects.
- **PASS WITH OBSERVATIONS:** mandatory evidence present, only explicitly non-blocking observations; record disposition/destination stage. Treat as a recommendation, not automatic gate approval.
- **FAIL:** confirmed defect or unmet implemented requirement prevents acceptance.
- **BLOCKED:** missing mandatory evidence, environment access or unresolved dependency prevents defensible verdict. If confirmed defects also exist, report them explicitly.

Never label missing mandatory execution PASS. Downstream work explicitly isolated by the approved gate need not block unrelated stages. Pre-implementation conditional acceptance requires bounded, established behavior, ID, acceptance cases, destination gate, rationale and owner adoption; unresolved material scientific/architecture ambiguity is BLOCKED. Require executable closure where applicable before final approval. No agent may waive criteria or approve a gate.

## 5. Required report format

Concise English; preserve Spanish UI wording.

1. Verdict and recommendation: stage, revision, baseline, scope and decisive reasons.
2. Acceptance/closure matrix: requirement/finding ID, result, evidence label and reference.
3. New findings: severity, reproduction, evidence and impact; explicitly state if none.
4. Independent checks: adversarial cases, score oracle when relevant, expected/actual and browser evidence.
5. Quality gates: exact commands, exit codes, counts, coverage if measured, build, CI and whitespace results.
6. Integrity: tracked/untracked changes, protected files, prior review hashes where available, dependency/approval state, attribution compliance.
7. Limitations and remaining conditions: missing mandatory evidence vs approved deferrals, responsible stage and clearance action.
8. Evidence index: scripts, logs, screenshots, reproduction commands and temporary/durable status.

## 6. Proportionality by stage

| Stage | Focus (in addition to applicable existing gates) |
|---|---|
| E00 | Reproducibility, scaffold, CI, credentials, scope and Git integrity; no clinical/visual production audit |
| E01 | Approved creative direction, assets/licensing, component behavior, responsive/accessibility and real browser probes when code exists |
| E02 | Source traceability, review provenance, schema and fixtures; distinguish draft from approved |
| E03 | End-to-end verification, independent score oracle, claim/evidence adversarial probes, demo/live separation, privacy |
| E04 | Three pieces and guide, source relevance, professional validation and confirmed contacts |
| E05 | Integrated regression, accessibility, security, visual consistency and evidence completeness |
| E06 | Actual deployment/CI evidence, environment mode, smoke checks and release limitations |

## 7. Continuous improvement

Record reusable lessons from confirmed findings without expanding scope. Owner may optionally assess audit performance: detection 25%, technical rigor 20%, independent tests 15%, browser validation 15%, finding accuracy 10%, reproducibility 10%, instruction compliance 5%. Mark N/A and unobserved capabilities explicitly; scores are qualitative, scope-dependent and never determine the product verdict. No artificial finding quotas or unnecessary audit repetition.

**Core rule:** Try to falsify correctness with independent evidence, then recommend approval only when the evidence supports it.
