# Project scope — VerificaMente

Status: owner-approved scope. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for implementation and review status. Academic baseline: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), particularly PDF §§2.2–2.4 and Annex 2.

## Product definition

Spanish-language academic web prototype for INTEC Economics and Business students aged 18–23. Its purpose is to encourage critical evaluation of social media claims about anxiety and depression and direct users to reliable information and professional guidance. It evaluates content, not people. The academic deliverable is a navigable end-to-end prototype with validated examples, not a universally operational verification service or a proven intervention.

## Required features and acceptance

| ID | Requirement | Acceptance |
|---|---|---|
| F01 | Home | Clear purpose, supported sources, direct entry to verification, education and orientation, independent academic identity |
| F02 | TikTok URL | Recognize a supported authorized example; unknown links unavailable, not analyzed |
| F03 | Instagram URL | Same behavior for Instagram |
| F04 | WhatsApp text | Prepared text example works end-to-end; arbitrary text requires authorized AI mode |
| F05 | Video transcription flow | Authorized local media with a human-reviewed transcript and provenance from a documented offline workflow. Arbitrary URL audio extraction is outside the prototype. |
| F06 | Claim extraction | Identify distinct in-scope verifiable statements, preserve context and original wording |
| F07 | Scientific comparison | Use professionally approved clinical criteria for reviewed examples and controlled application analysis. The authorized local academic demonstration may use eligible clinical drafts under D17. |
| F08 | Estimated unsupported share | Deterministic formula, explicit denominator, coverage, N/D when none assessed |
| F09 | Claim explanations/sources | Plain Spanish explanation and trusted catalog citations per claim and in a consolidated list. Show available publication or update dates and claim-relevant sections. Explain abstentions. |
| F10 | Educational pieces | Exactly three short illustrated pieces |
| F11 | Verification guide | Exactly one concise practical guide |
| F12 | Professional guidance | Non-diagnostic guidance and official institutional references. State when operations or appointments have not been confirmed. Publish contact details only after confirmation and authorization. |

Four public routes only: `/`, `/verificar`, `/aprender`, `/orientacion`. Result is a state on `/verificar`, not a new persisted resource. One main endpoint: `POST /api/analyze`. Public release is demo mode; real AI integration is isolated for controlled testing, not automatically public.

## Demonstration and real processing boundary

- Minimum three fixtures: authorized TikTok video, authorized Instagram video, prepared WhatsApp text. Use team-created or properly permitted material. Do not invent public URLs or imply actual publication when none exists. Provide explicit example selection so users can exercise a fixture without needing a live link.
- Public demo matches known inputs (or explicit fixture selection) to their own reviewed transcript, claims and result; no generic fallback result. No live provider calls in demo. Unknown URLs/text get a clear explanation; do not imply a live manual-transcript analyzer is available unless it is enabled.
- Controlled application AI uses professionally approved evidence for authorized text analysis. The separate local academic demonstration uses one fixed, authored non-personal text and eligible catalog criteria under D17. The public route keeps live analysis disabled. Authorized local video transcripts are prepared offline for reviewed examples.
- If validated examples are unavailable, previews may show clearly labeled illustrative layout placeholders without presenting clinical conclusions as approved. Reviewed public example acceptance depends on example permission and review. The local academic demonstration is independent of those examples. D19 permits three separately labeled static academic scenarios under `academic-static-v1`. Their authored scripts and text carry precomputed judgments based on eligible catalog criteria and are available only by explicit platform and example selection. They do not satisfy the reviewed video, transcript or example requirements.

## Explicit exclusions

Authentication, profiles, account management, history, user persistence, dashboards, CMS/admin panel, clinical questionnaires, symptom screening, diagnoses, personalized treatment recommendations, chatbot, appointment booking, mobile app, browser extensions, additional networks, screenshot/image analysis, uploads in the public UI, payment/subscriptions, model training, vector database, microservices, impact analytics, extra product routes. No speculative institutional endorsement.

Google Forms questionnaire, Excel analysis, summary of research findings and any authorized pilot remain outside the web application. The group must supply research results and approved content as available. The development plan is not a commitment to conduct a pilot or prove a health outcome.

## Constraints and dependencies

- The original PDF proposes automatic transcription from a URL. The prototype covers the transcript-to-verification flow through authorized examples and prepared transcripts. Automated in-application URL-to-transcript processing remains unimplemented.
- Professional approval of criteria, examples and educational materials, actual example permissions, confirmation of institutional contacts, and diagnostic research results are outstanding until documented.
- No unsupported claims that the university endorses, certifies or operates the prototype. No use of official marks without permission.
- No scope changes based solely on agent preference. Record owner-approved changes in PROJECT_STATUS.md and synchronize affected specs.

- Academic prototype scope (owner decision D17, 2026-12-09): professional psychological approval is not a blocking prerequisite for the academic demonstration. It remains required for clinical validation or broader deployment. Materials must not be described as professionally approved.
