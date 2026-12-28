# Project scope — VerificaMente

Status: owner-approved scope. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for implementation and review status. Academic baseline: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), particularly PDF §§2.2–2.4 and Annex 2.

## Product definition

Spanish-language academic web prototype for INTEC Economics and Business students aged 18–23. Its purpose is to encourage critical evaluation of social media claims about anxiety and depression and direct users to reliable information and professional guidance. It evaluates content, not people. The academic deliverable is a navigable end-to-end prototype with validated examples, not a universally operational verification service or a proven intervention.

## Required features and acceptance

| ID | Requirement | Acceptance |
|---|---|---|
| F01 | Home | Clear purpose, supported sources, direct entry to verification, education and orientation, independent academic identity |
| F02 | TikTok URL | Verify a pasted real TikTok video link through authorized audiovisual processing under D20. The current demo recognizes known reviewed examples and treats other links as unavailable. |
| F03 | Instagram URL | Same acceptance for a pasted real Instagram Reels link under D20. |
| F04 | WhatsApp text | Prepared text example works end-to-end; arbitrary text requires authorized AI mode |
| F05 | Video transcription flow | Automatically obtain and transcribe authorized audiovisual material from a pasted TikTok or Instagram Reels link, with no manual download, upload or transcription by the app user. B03 and QA01–QA03 retain their independent fixture, provenance and review requirements. |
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
- D20 confirms that automatic processing of real TikTok and Instagram Reels URLs is mandatory for the academic prototype. Authorized media retrieval followed by transcription, or documented native Gemini audiovisual processing from the URL, are the solution families under consideration. D22 sets acceptance at reliable local web operation with selected, authorized demonstration videos on both platforms. Pasting each original publication URL must trigger automatic acquisition, transcription and catalog-backed verification. Official APIs and unofficial open-source tools are eligible if the access method and content processing are permitted. Static scenarios remain supplementary. Universal public-video coverage, long-term extractor stability, future maintenance and commercial scalability are outside acceptance. The public route remains credential-free and restricted to demos. D23–D26 add a server-authorized, local-only audiovisual path for exact owner-enrolled Instagram Reels. TikTok remains unresolved. [Feasibility report](E05_E1_FEASIBILITY_REPORT.md) · [Controlled local demonstration](TECHNICAL_SPEC.md#controlled-local-audiovisual-demonstration)

E05-E8.3 bounds that local Instagram demonstration to 180 seconds of independently verified media and one live analysis at a time. Faster-Whisper accepts up to 20 MiB. The explicitly selected Gemini transcription alternative accepts up to 5 MiB. The 130-second request budget and zero retries or fallback still apply. [Operational limits](TECHNICAL_SPEC.md#enforced-limits-of-the-audiovisual-path)

E05-E10 adds Groq as an explicitly selected scientific verifier for this same controlled local academic path. Gemini remains the default verifier. Groq receives the normalized transcript and eligible criteria after complete-request token and quota admission. Live acceptance and any expansion of authorization require separate owner approval. [Provider and admission contract](TECHNICAL_SPEC.md#bounded-groq-verification-e05-e10)

E05-E10.1 authorizes a separate, local academic WhatsApp pasted-text path under explicit owner file opt-in. It extends the fixed-input academic policy for this path only, with privacy guidance and no external WhatsApp integration. Public operation remains prepared examples only.

D30 selects S2 for the existing authorized local Groq paths for WhatsApp text and enrolled Instagram transcripts. S2 uses academic catalog revision 2 and the historical public examples retain revision 1. Experimental research is closed. The accepted extraction and classification limits do not establish clinical validation or close G05. TikTok automatic processing is outside this integration assignment and remains an open scope requirement.

D35 lets an explicitly authorized local installation accept any public Instagram Reel, without listing each one. It is off by default and unavailable in every hosted build. Results are not guaranteed, and the interface says so before submission. TikTok, other Instagram formats and private or login-restricted publications remain unavailable.

## Explicit exclusions

Authentication, profiles, account management, history, user persistence, dashboards, CMS/admin panel, clinical questionnaires, symptom screening, diagnoses, personalized treatment recommendations, chatbot, appointment booking, mobile app, browser extensions, additional networks, screenshot/image analysis, uploads in the public UI, payment/subscriptions, model training, vector database, microservices, impact analytics, extra product routes. No speculative institutional endorsement.

Google Forms questionnaire, Excel analysis, summary of research findings and any authorized pilot remain outside the web application. The group must supply research results and approved content as available. The development plan is not a commitment to conduct a pilot or prove a health outcome.

## Constraints and dependencies

- The original PDF proposes automatic transcription from a URL. The controlled local app implements URL-to-transcript processing for enrolled Instagram Reels. TikTok automatic processing remains unavailable under D20, and its academic scenario remains supplementary. The USD 0 operating-cost objective applies. Prove the flow locally before choosing hosting. Vercel Hobby is preferred, and compatible free alternatives are eligible. Permitted media may be acquired temporarily and must be deleted after processing or failure. Permanent media storage remains excluded.
- Professional approval of criteria, examples and educational materials, actual example permissions, confirmation of institutional contacts, and diagnostic research results are outstanding until documented.
- No unsupported claims that the university endorses, certifies or operates the prototype. No use of official marks without permission.
- No scope changes based solely on agent preference. Record owner-approved changes in PROJECT_STATUS.md and synchronize affected specs.

- Academic prototype scope (owner decision D17, 2026-12-09): professional psychological approval is not a blocking prerequisite for the academic demonstration. It remains required for clinical validation or broader deployment. Materials must not be described as professionally approved.

## Academic presentation amendment (D33)

The owner added two public sections for the university presentation: `/casos` (prepared, synthetic educational cases) and `/fuentes` (public bibliography of the current scientific catalog). `/verificar` no longer offers precalculated examples and states when automated verification is unavailable. No account, storage, provider or live capability is added.
