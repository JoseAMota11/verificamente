# Implementation plan — VerificaMente

## Governance

Use seven stages, one formal gate per stage. E01 has internal owner design checkpoints, not separate release gates. No automatic advancement. Before merge to main, an independent review under [AUDIT_STANDARD.md](AUDIT_STANDARD.md) must verify every mandatory criterion and issue PASS or PASS WITH OBSERVATIONS. Owner approval and qualified Psychology approval are separate. Branch names below are targets after Git baseline exists. Main remains stable. E01 and E02 may proceed in parallel only if explicitly authorized, with isolated branches and a shared contract. E03 depends on integrated E01/E02 work; E04 depends on the approved design system and traceable source material under D17; E05 depends on all product work; E06 depends on G05 and release authorization. No fabricated dates or outcomes. Earlier planning suggested eight equivalent workdays as an indicative engineering effort, not a delivery promise; human approvals and availability are excluded.

## E00 — Foundation and planning

Branch `feat/00-foundation`; gate G00. Owner assignment required. Read root docs, inspect Git status and existing files. Preserve planning pack. If directory is empty except planning docs, initialize Git and establish owner-authorized docs baseline; scaffold in temporary directory if needed and copy without overwriting root docs.

| ID | Task | Owner role |
|---|---|---|
| T001 | Initialize Next App Router, strict TS, Tailwind; stable dependency/runtime versions, npm lockfile | Lead |
| T002 | Configure ESLint, Vitest, Playwright, minimal nonclinical smoke test | Lead |
| T003 | Establish minimal folder structure, no empty speculative modules | Lead |
| T004 | Check root specs and record actual technical choices | Lead |
| T005 | GitHub Actions with lint/typecheck/test/build/E2E | Lead |
| T006 | Env example and secret ignores; demo default | Lead |
| T007 | Confirm AGENTS.md, README and status handoff | Lead |

G00: baseline documented; stable dependency install and reproducible build; lint, typecheck, initial tests and smoke pass locally; CI configured and verified on GitHub Actions before final approval; no secrets or product features. Independent verdict and owner approval. Stop. Do not implement final UI, clinical data, AI engine or deploy.

## E01 — Design system and interface

Branch `feat/01-interface`; gate G01. Owner approval of E01-A direction and E01-C compositions before E01-D. Follow DESIGN_SYSTEM.md.

| Phase | Tasks | Deliverable |
|---|---|---|
| E01-A | T008a creative concept, logo directions, typography, palette | Owner-approved visual direction |
| E01-B | T008b original asset family, tokens, icons; T009 reusable primitives | Coherent assets and system documented |
| E01-C | T010a navigation/layout designs; T011a–T013a page, verification and result mockups; all states and mobile layouts | Owner-approved desktop/mobile designs |
| E01-D | T010b navigation; T011 home; T012 verification; T013 results shell; T014 responsive/accessibility | Implemented four routes with isolated illustrative placeholders |

G01: visual criteria in DESIGN_SYSTEM.md, all four routes navigable, designed states, responsive and accessible, owner visual sign-off; no generic default template. No false analysis from mock data. Stop for review.

## E02 — Scientific evidence

Branch `feat/02-evidence`; gate G02. Research/Content + Lead; qualified Psychology reviewer external to agent approval.

| ID | Task |
|---|---|
| T015 | Define and validate source/criterion schema and review records |
| T016 | Verify official sources and relevant sections |
| T017 | Draft anxiety criteria |
| T018 | Draft depression criteria |
| T019 | Prepare at least three authorized examples and reviewed transcripts/results |
| T020 | Implement catalog and fixture validation; deterministic version |
| T021 | Document professional approval, pending items and provenance |

G02 technical: schema/validation works, draft vs approved is enforced, sources traceable, no invented approvals. Human review may remain BLOCKED while technical work passes; clinical publication remains blocked. Record exact approved entries (if any). No agent self-approval. Stop.

## E03 — Verification engine

Branch `feat/03-verification`; gate G03. Backend/AI + frontend integration.

| ID | Task |
|---|---|
| T022 | Validate all inputs and content limits |
| T023 | Resolve exact known URL and explicit example selection, no arbitrary fetching |
| T024 | Validate authorized local media and prepare a transcript through the documented offline workflow. Actual transcript generation and human fidelity review remain pending. |
| T025 | Demo adapter uses prepared fixtures, no API calls |
| T026 | Isolated Gemini text analysis adapter, fixed model, strict structured output, deadline and one attempt |
| T027 | Extract/classify distinct claims using approved evidence and validate references |
| T028 | Pure deterministic score and coverage functions |
| T029 | API endpoint, mode config, status/error contracts and no-store |
| T030 | Connect approved frontend and backend |
| T031 | Loading, no-claims, insufficient, unavailable and provider-error states |
| T032 | Show all claims, explanations, citations, disclaimer and source version |

G03: all three reviewed demo examples work with correct score and matching input; unknown content not fabricated; errors handled; mocked AI adapter tests pass; controlled real provider test only with credentials/permission and record if not run. No unreviewed clinical content publicly represented as valid. Stop.

The owner selected Gemini after the two bounded evaluations and approved offline fixture preparation for T024. The validator does not generate a transcript. The remaining local transcription and human review evidence blocks video fixture acceptance under B03 and full G03. The historical G03 technical verdict applies to its audited revision. D20 confirms the separate academic requirement for in-app automatic URL transcription. B05 still gates live runs and public activation. [Gemini authorization](TECHNICAL_SPEC.md#gemini-analysis-and-authorization) · [Consolidation checkpoint](PROJECT_STATUS.md#gemini-provider-consolidation-checkpoint--2026-12-08)

## E04 — Education and orientation

Branch `feat/04-education-orientation`. Gate G04 covers content, frontend and the D17/D18 technical completion.

| ID | Task |
|---|---|
| T033 | Exactly three short illustrated pieces, adjusted to research results if available |
| T034 | One verification guide with practical steps |
| T035 | Professional orientation page |
| T036 | Review sources, ethical copy and educational materials |
| T037 | Verify official orientation references. Confirm current operations and contact details separately. |
| D17 | Enable a local, explicitly authorized academic demonstration using eligible criteria and fixed non-personal text. Preserve strict approval and public route authorization. |
| D18 | Resolve per-claim catalog citations and available date/section metadata. Consolidate sources without losing distinct sections. |

G04 requires three accessible pieces and one guide with traceable sources and a shared unreviewed label, official orientation references with transparent operational limitations, and verified D17/D18 technical behavior. Qualified Psychology review remains open for clinical validation and broader deployment. B05 authorization is required for a real provider run. Independent audit and owner acceptance are separate. Stop at the gate.

## E05 — QA and hardening

Branch `feat/05-qa`; gate G05. Independent reviewer tests integrated product; implementer corrects findings.

| ID | Task |
|---|---|
| T038 | Unit tests including score and schema |
| T039 | Integration tests including provider failure and privacy |
| T040 | End-to-end demo flow and all routes |
| T041 | Responsive, keyboard, zoom, contrast, reduced motion and screen reader checks |
| T042 | Security/privacy and dependency review |
| T043 | Scientific traceability and reviewed examples audit |
| T044 | Correct defects; rerun relevant tests and regression suite |
| T045 | Create root `QA_REPORT.md` with actual findings and verdict |

G05: all mandatory checks pass, no blocking/high defects; explicit documentation of remaining limitations and human dependencies. Do not certify clinical accuracy from automation alone. Stop.

E05-E1 records the owner-required real-link capability under D20 and assesses a controlled path within E05. Canonical G05 remains blocked on that capability, B03/QA01–QA03 and outstanding manual evidence. The audited E05 checkpoint and the feasibility report do not authorize implementation or a live experiment. [Feasibility report](E05_E1_FEASIBILITY_REPORT.md)

Under D22, use bounded, permitted experiments to qualify selected original TikTok and Reels URLs. Before host selection, demonstrate automatic acquisition, transcription and scientific verification in the local web application on both platforms. Retain explicit fixture and manual QA requirements. Candidate tooling and fail-closed evidence alone do not close G05. E05-E4 (D23–D26) implements the Instagram path locally behind server-owned enrollment. TikTok, live execution of the integrated flow, B03, QA01–QA03 and the owner manual checks remain required.

D30 completes the S2 product integration assignment within E05. The public demo retains its historical scenarios, and the authorized local Groq path uses the corrected draft inventory. The owner closed research and excluded new TikTok acquisition work from this assignment. Existing G05 requirements remain open until resolved or explicitly dispositioned. Review the implemented delta and pending owner evidence before E06.

## E06 — Deployment and delivery

Branch `feat/06-delivery`; gate G06. Lead + owner.

| ID | Task |
|---|---|
| T046 | After local end-to-end validation, connect GitHub and the selected free host with owner authorization. Prefer Vercel Hobby. |
| T047 | Configure environments, demo default and no exposed secrets |
| T048 | Validate preview deployment |
| T049 | Smoke tests against preview and approved production URL |
| T050 | Complete README, status and QA documentation |
| T051 | Owner-authorized public deployment from main |
| T052 | Tag/release v1.0.0 after approved delivery |

G06: actual accessible URL, three validated examples, four navigable routes, education and orientation, visible limitations, demo default, no secrets, documented test results and owner approval. Confirmed institutional channels remain a dependency for full academic acceptance; if unavailable, transparent fallback and owner decision on incomplete delivery. Never silently waive professional review. No automatic real AI public activation.

## Git and delivery rules

Conventional Commits (English), e.g. `chore: initialize verificamente project`, `feat(ui): implement editorial verification interface`, `test: cover scoring edge cases`. No direct unreviewed feature work on main. No destructive Git actions. No empty PR claims, no merge with failed mandatory checks. Track actual branch, commit, reviewer, gate and owner approval in PROJECT_STATUS.md. Proposed QA artifacts stay at root, no duplicated docs tree.
