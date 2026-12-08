# Evidence methodology — VerificaMente

Status: protocol proposed and accepted as planning direction; no clinical criteria or examples are approved by this document. Human Psychology review is required. The methodology estimates support of claims in a limited catalog, not the truth of all video content, a probability of a disorder or a measure of user health.

## 1. Source selection and review

Initial candidate official sources (verify exact live page, date, sections and applicability during E02):

- WHO anxiety disorders: https://www.who.int/es/news-room/fact-sheets/detail/anxiety-disorders/
- WHO depressive disorder: https://www.who.int/es/news-room/fact-sheets/detail/depression
- WHO mental disorders: https://www.who.int/es/news-room/fact-sheets/detail/mental-disorders

Use authoritative guidelines/official material and relevant peer-reviewed literature, not social posts as clinical evidence. Carter, HOPE, Fides and Mente Sana in PROJECT_CONTEXT.md support the rationale and educational strategy; they do not automatically substantiate clinical claims. Verify accessible source text, sections, date and population. Prefer paraphrases over long quotations. Record relevant excerpts/section references within applicable copyright limits. Do not invent references or presume missing evidence disproves a statement.

Initial target around 20 criteria (not academic requirement). Focus only anxiety/depression: everyday emotions versus disorders; symptoms and context; risk factors; treatments supported by evidence; myths and overgeneralizations; limits of self-diagnosis. Adapt based on questionnaire findings if available. Avoid diagnostic checklists and individualized recommendations.

## 2. Catalog schema

Version controlled JSON, validated at build/test and server boundary; unique IDs and valid references. Example TypeScript contract (schema types should be inferred from Zod):

```ts
interface EvidenceSource {
  id: string;
  title: string;
  organization: string;
  url: string;
  publishedAt: string | null;
  accessedAt: string;
  relevantSection: string;
}
interface EvidenceCriterion {
  id: string;
  topic: "anxiety" | "depression";
  category: string;
  statement: string;
  explanation: string;
  sourceIds: string[];
  reviewStatus: "draft" | "approved";
  reviewedAt: string | null;
  reviewRef: string | null;
}
```

Maintain a deterministic catalog version (explicit version increment or reproducible hash) including the evidence used. Source URLs must be legitimate verified HTTPS. `approved` requires a documented qualified human reviewer decision and date; record review reference without publishing unnecessary personal data. Agent research produces drafts only. Changes to approved clinical wording or source support invalidate approval until re-reviewed. Catalog validation checks references, not scientific entailment; human review remains necessary.

## 3. Extraction

Extract atomic, distinct, verifiable claims about anxiety/depression from the provided text. Preserve exact original span and enough surrounding context to interpret negation, modality, speaker attribution, quoted myths, sarcasm, questions and corrective statements. Do not count a myth quoted only to refute it as endorsed misinformation. Split compound claims if independently assessable; deduplicate semantic repeats without inflating the score. Exclude out-of-scope content, subjective opinions, personal experiences without general factual assertions, and motivational phrases. Do not infer symptoms from the student or diagnose them. If source context is incomplete, abstain rather than invent. No silent truncation to meet claim limits; report inability to assess complete content.

## 4. Classification

| Status | Rule |
|---|---|
| SUPPORTED | Relevant approved criteria substantiate the claim as stated and contextualized. |
| PARTIAL | A core claim is supported but important qualifications, context or scope are missing; explain both. |
| UNSUPPORTED | Approved consulted evidence contradicts it or directly establishes lack of support for the particular assertion. Distinguish reasons `contradicted` and `not_supported_by_consulted_evidence`. Do not use this solely because the catalog lacks a match. |
| INSUFFICIENT_EVIDENCE | The available approved catalog/context cannot adequately evaluate the claim, including ambiguous statements or missing relevant evidence. Explain limitation; never label false by default. |

Every assessed claim must cite relevant approved criteria and source IDs resolved by backend. Insufficient claims may have no source; do not fabricate one. If generated references are invalid, discard invalid assessment or return controlled failure; do not preserve a favorable classification with no evidence. Confirm exact quote/span in source text, deduplication and schema. Structured outputs cannot prove scientific correctness. Do not use model confidence as probability or evidence weight. Use simple Spanish, non-stigmatizing, without advice to start/stop/change treatments. Treat model output as orientative, not reviewed individually.

## 5. Score and coverage

Let R=supported, P=partial, U=unsupported, I=insufficient; T=R+P+U+I; E=R+P+U. Each distinct in-scope claim receives equal weight.

- Unsupported percentage = 100 × U/E if E>0, otherwise null (display N/D).
- Coverage = 100 × E/T if T>0, otherwise null (display N/D).
- Partial claims count as evaluated, not unsupported; show count explicitly. Excluded nonclaims never enter T.
- Compute in pure TypeScript from validated claims, not model output. Keep full precision internally, round display to one decimal consistently (integer display acceptable for whole numbers). Show counts so denominator is obvious.

| R | P | U | I | Unsupported % | Coverage % |
|---:|---:|---:|---:|---:|---:|
| 3 | 1 | 4 | 2 | 50 | 80 |
| 4 | 0 | 0 | 0 | 0 | 100 |
| 0 | 0 | 4 | 0 | 100 | 100 |
| 0 | 0 | 0 | 4 | N/D | 0 |
| 0 | 0 | 0 | 0 | N/D | N/D |
| 0 | 3 | 0 | 1 | 0 | 75 |
| 1 | 0 | 1 | 8 | 50 | 20 |

The result label must say «de las afirmaciones evaluadas, según los criterios utilizados». Low coverage must be visible, with a qualitative limitation rather than an arbitrary reliability cutoff. Zero unsupported does not mean the whole publication is scientifically true; 100% unsupported does not mean every word of the video is false. No unsupported score for content outside scope or insufficient evidence only.

## 6. Demo fixtures and validation workflow

Prepare at least three: TikTok authorized video, Instagram authorized video, WhatsApp prepared educational text. Fixture fields: ID/platform, optional actual authorized canonical URL, content/transcript, media provenance/permission, extraction source (manual or provider transcription), approved claim references, reviewed result, reviewer decision/date/reference, catalog version. No invented links. Recompute summary using the common score function; do not trust static percentage fields. Review transcript fidelity, segmentation, classification, explanation, evidence links and language. No fixture presented as validated until human review completed. Draft illustrative UI placeholders can be used privately during design, not published as clinical assessments.

E02: research drafts → qualified review → corrections → explicit approval record → enable approved catalog entries. E03: test model against reviewed cases, including adversarial inputs and context. E04: professional review of three educational pieces and guide; owner/group confirm institutional contacts. Record unresolved items in PROJECT_STATUS.md. If reviewer unavailable, continue technical development with synthetic nonclinical test fixtures and clearly marked design placeholders; do not certify academic release.

## 7. Professional resources

Record organization, service name, contact/URL, availability verification date, official evidence, authorization/review status. The 2020 Mente Sana article is historical, not proof of current operation. Publish only confirmed/authorized channels, no guessed details. If pending, show transparent unavailability and general professional guidance; confirm current emergency guidance before adding specific contact numbers. No appointment booking.
