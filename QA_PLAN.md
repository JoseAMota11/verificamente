# QA and acceptance plan — VerificaMente

Status: planned, no tests executed in this documentation package. Test behavior rather than arbitrary test counts. Use synthetic nonclinical data for isolated logic tests and reviewed fixtures for release acceptance. Mock providers; actual API calls are opt-in controlled tests only. Record exact evidence and distinction between automated/manual/blocked checks.

This plan defines what must be tested. [AUDIT_STANDARD.md](AUDIT_STANDARD.md) defines how independent reviewers must conduct and report audits. Apply both documents and the active gate criteria.

## Required test inventory

| ID | Case | Expected | Level |
|---|---|---|---|
| QA01 | Authorized TikTok fixture | Correct transcript-linked result and demo label | E2E |
| QA02 | Authorized Instagram fixture | Same, correct fixture | E2E |
| QA03 | Prepared WhatsApp text/example | Matching result, no provider call | E2E |
| QA04 | Wrong platform, host spoof, unsafe protocol, malformed URL | Rejected, no network fetch | Unit/integration |
| QA05 | Unknown valid URL or nonfixture text in demo | Unavailable, no fabricated result; appropriate recovery | E2E/integration |
| QA06 | Empty/whitespace/malformed payload | Clear validation, focus and no processing | E2E/integration |
| QA07 | Oversize text/body/URL or excessive claims | Explicit limit error, no silent truncation | Unit/integration |
| QA08 | Out-of-scope text in controlled analyzer | Empty claims, N/D, not reliable-content claim | Integration |
| QA09 | All supported | 0% unsupported, 100% coverage | Unit |
| QA10 | All unsupported | 100% unsupported, 100% coverage | Unit |
| QA11 | All insufficient or no claims | N/D; coverage 0% or N/D respectively | Unit/E2E |
| QA12 | Mixed statuses, partial-only, low coverage and rounding | Exact denominator, counts and display | Unit/E2E |
| QA13 | Segmented source, repeats, negation and refuted quotations | Exact reconstruction and UTF-16 spans, fail closed on ambiguous, invalid or intersecting references, and collapse compatible lexical repeats. Semantics require human review. | Unit/integration/human |
| QA14 | Missing, unknown, unapproved, repeated, wrong-topic or irrelevant criterion selection | Reject IDs outside the effective policy or topic and invalid status/ID combinations. Verify the academic projection includes eligible drafts only in the fixed local run and explicit D19 static selections, while keeping approval safeguards intact. Check semantic relevance and abstention separately. | Unit/integration/human |
| QA15 | No API key in demo / missing live config | Demo works without credentials. Published route fails closed with AI mode and a key present, including body, query, header and credential override attempts. Exercise the fixed local demonstration through the mocked adapter. | Integration |
| QA16 | Provider timeout/refusal/malformed/incomplete result | Sanitized error and one fixed Gemini model with a single 30-second attempt. No provider retry or fallback. | Integration |
| QA17 | Prompt injection and untrusted HTML | Ignore instructions, no secret disclosure or unsafe rendering | Integration |
| QA18 | Rapid double submit, platform change/reset, stale response | One active request, no stale result, recoverable input preserved | E2E |
| QA19 | Personal diagnosis/treatment request, immediate danger | No diagnosis or treatment instructions; appropriate guidance | Integration/human |
| QA20 | Keyboard-only flow | Focus visible, correct tab order, keyboard activation, result/error focus | Manual/E2E |
| QA21 | Zoom 200%, reduced motion | Functional layout, no fake progress or distracting animation | Manual |
| QA22 | Mobile 320px and desktop | Reflow, no horizontal overflow, accessible controls | E2E/manual |
| QA23 | Storage, network, logs, cache, bundle | No content persistence, no keys, no-store, no demo provider requests | Integration/manual |
| QA24 | Orientation | Official references are accurate. Disclose unconfirmed operations and appointments. Show only confirmed and authorized contact details. | Manual/E2E |
| QA25 | Learning | Exactly three illustrated pieces and one practical guide, verified sources and a single shared professional-review disclaimer. | Manual/E2E |
| QA26 | Demo and live mode distinction | Explicit labels, config server-controlled, no hidden fallback | Integration/E2E |
| QA27 | Explicit example mismatched platform/ID | Reject; correct example requires exact selection | Integration |
| QA28 | Displayed evidence, source links and catalog version | Render full criterion wording and qualifications. Validate catalog hash and policy provenance, claim-to-criterion-to-source links, optional publication/update dates and correct claim-specific sections. Deduplicate consolidated sources without discarding distinct sections. Reject provider-generated provenance and scores. | Integration |
| QA29 | Visual identity | Approved compositions/assets, no default shadcn style, coherent art | Manual owner/reviewer |
| QA30 | Assistive technology and color | Labels, landmarks, live status, chart text equivalent, contrast | Manual/E2E |
| QA31 | Live abuse/cost controls if activated | Local live demonstration requires an explicitly authorized fixed-input run and verified USD 0 controls. Public activation additionally requires effective cross-instance limits and separate authorization. | Integration/manual; conditional |
| QA32 | Deployment smoke | Actual preview/prod routes, fixtures and environment mode | Manual/E2E |

D19 academic scenario checks cover the exact platform and ID, literal quotations, catalog version, criterion applicability, deterministic results, precomputed labeling and zero provider calls. These checks supplement QA01–QA03. Authored scenarios do not supply evidence of authorized video transcription or reviewed fixtures.

T024 offline media validation covers local-file, size and header checks with synthetic inputs. Actual transcription and human review of fidelity and provenance are required for QA01 and QA02. Application automation of URL-to-transcript processing remains a documented academic limitation. [Offline preparation workflow](TECHNICAL_SPEC.md#offline-transcript-preparation)

## Test execution and release

Standard commands after E00: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:e2e`. E00 minimal smoke only; extend as each stage lands. Run Chromium baseline; spot-check Firefox or other available browser, mobile viewport, keyboard, 200% zoom, reduced motion and screen reader before delivery. Use accessible automated checks where practical; manual verification still required. Record browser/viewport and actual results, not estimated pass counts. Check dependency/security findings proportionately; do not add enterprise infrastructure. Visual review compares actual screenshots against approved compositions, including states. Scientific reviewer checks original context, source applicability, classification and language separately from software QA.

## Severity and verdict

Blocking: clinical diagnosis, fabricated evidence/results/approval, leaked secrets or sensitive content, wrong score, broken core flow, failure to distinguish demo/live, unavailable deployment. High: major accessibility failure, misleading coverage, major mismatch with approved art direction or incomplete required section. Medium/low: isolated usability, layout or minor polish defects; document and correct as appropriate.

Use PASS, PASS WITH OBSERVATIONS, FAIL or BLOCKED for the overall independent audit verdict. PASS and PASS WITH OBSERVATIONS require verified mandatory criteria and no blocking or high findings. PASS WITH OBSERVATIONS records explicitly non-blocking items and their disposition. A confirmed defect that prevents acceptance is FAIL. Missing mandatory evidence is BLOCKED. Keep unexecuted checks explicit and use PASS / FAIL / BLOCKED / NOT RUN / N/A for individual checks. Human evidence approval requires its own review. The owner may accept clearly described non-blocking issues within the approved criteria.

## QA report template (create QA_REPORT.md at E05)

- Build/commit/environment, date, reviewer and scope.
- Commands with exit results, test counts and failures; browser/manual checks.
- Requirement matrix QA01–QA32: PASS / FAIL / BLOCKED / NOT RUN / N/A (with rationale).
- Findings: severity, reproduction, expected/actual, fix and retest evidence.
- Privacy/security, scientific review and visual sign-off status.
- Limitations, open dependencies and overall verdict under [AUDIT_STANDARD.md](AUDIT_STANDARD.md).
