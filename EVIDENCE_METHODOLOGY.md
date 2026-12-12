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
  kind: "health-agency-fact-sheet" | "health-agency-publication" | "health-literacy-guidance";
  url: string;
  publishedAt: string | null;
  updatedAt?: string;
  accessedAt: string;
  verificationStatus: "verified";
  relevantSection: string;
  limitations: string;
}
interface EvidenceCriterion {
  id: string;
  topic: "anxiety" | "depression" | "self-diagnosis" | "social-media-literacy";
  category: string;
  statement: string;
  explanation: string;
  limitations: string;
  sourceIds: string[];
  relevantSection: string;
  reviewStatus: "draft" | "approved";
  reviewedAt: string | null;
  reviewRef: string | null;
  reviewDigest: string | null;
}
```

Source and criterion `id`, criterion `category` and each non-null `reviewRef` use lowercase ASCII kebab-case and must match `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`.

Maintain a deterministic catalog version (explicit version increment or reproducible hash) including the evidence used. Source URLs must be legitimate verified HTTPS. `approved` requires a documented qualified human reviewer decision and date; record review reference without publishing unnecessary personal data. Agent research produces drafts only. Changes to approved clinical wording or source support invalidate approval until re-reviewed. Catalog validation checks references, not scientific entailment; human review remains necessary.

E02 stores sources and criteria together in `src/data/evidence/catalog.json` (schema version 1). Each criterion records its supporting section and applicability limits. `publishedAt` records the full publication date of the cited edition when available. An explicitly labeled full update date goes in `updatedAt`. If the page supplies only a year, preserve it in the source notes. Access and verification dates are distinct from both. Source verification records direct reading of the publisher's page and is independent of criterion review. Sources awaiting verification are omitted. Self-diagnosis and social-media literacy are contextual topics. The `professionally-approved-v1` projection admits only approved anxiety and depression criteria and their referenced sources. Under D17, `academic-demonstration-v1` admits approved and draft criteria for those same topics in an explicitly authorized local run of fixed authored text. Under D19, `academic-static-v1` uses the same clinical eligibility as the local academic policy for authored static examples selected explicitly in the web demo. The historical projections use the revision 1 catalog. The authorized local Groq S2 path projects 24 eligible draft clinical criteria from revision 2 and validates matching capability records. Both retain catalog file order and require valid references to verified clinical sources. Unknown review statuses, including rejected and withdrawn, are invalid under schema version 1. An invalid catalog fails closed as a whole. Eligibility leaves approval records untouched. The policy identifier and catalog hash reproduce the eligible inventory, and claim citations record the criterion and source IDs used for each result.

The internal catalog version is `sha256-` plus the SHA-256 of the validated catalog serialized as compact JSON using schema field order and file array order. It stays on the server, where it binds fixtures, results and reproduction. Consumers receive a readable public revision such as `academic-1`, shown as «Catálogo científico · Versión académica 1». `src/lib/evidence/revisions.ts` binds each revision to one exact digest. The list is append only: a material catalog change needs a new revision, and an issued revision is never pointed at another digest. A revision identifies content. It carries no review date and implies no professional review or approval; the current catalog is draft. A draft has null review fields. After a qualified review is documented, the approval must include the decision reference, date and the lowercase SHA-256 hex digest of the UTF-8 bytes from JavaScript `JSON.stringify({ content, sources, reviewedAt, reviewRef })`. Use that exact top-level key order, with no replacer, indentation or trailing newline. For `content`, use the schema-parsed criterion in field order and omit `reviewStatus`, `reviewedAt`, `reviewRef` and `reviewDigest`. For `sources`, use the full schema-parsed source objects in their field order and arrange the array in the criterion’s `sourceIds` order. Hash the parsed values, including any schema trimming. Review must cover the recorded source access dates. Updating the wording or source data breaks the digest and requires the approval to be cleared pending re-review. The digest binds the recorded decision to a revision. Verification of reviewer qualifications and the actual decision remains a human control.

## 3. Extraction

Extract atomic, distinct, verifiable claims about anxiety/depression from the provided text. Preserve the exact original span and read the complete segmented source to interpret negation, modality, speaker attribution, quoted myths, sarcasm, questions and corrective statements. Application-generated segment IDs locate verbatim quotes. The application combines compatible lexical repeats after localization. It relies on model interpretation and further validation for semantic repeats and compound-claim boundaries. Do not count a myth quoted only to refute it as endorsed misinformation. Split compound claims if independently assessable; deduplicate semantic repeats without inflating the score. Exclude out-of-scope content, subjective opinions, personal experiences without general factual assertions, and motivational phrases. Do not infer symptoms from the student or diagnose them. If source context is incomplete, abstain rather than invent. No silent truncation to meet claim limits; report inability to assess complete content.

## 4. Classification

| Status | Rule |
|---|---|
| SUPPORTED | Relevant criteria eligible under the effective policy substantiate the claim as stated and contextualized. |
| PARTIAL | A core claim is supported but important qualifications, context or scope are missing; explain both. |
| UNSUPPORTED | Eligible consulted evidence contradicts it or directly establishes lack of support for the particular assertion. Distinguish reasons `contradicted` and `not_supported_by_consulted_evidence`. Do not use this solely because the catalog lacks a match. |
| INSUFFICIENT_EVIDENCE | The available eligible catalog criteria or context cannot adequately evaluate the claim, including ambiguous statements or missing relevant evidence. Explain limitation; never label false by default. |

Every assessed proposal must select relevant eligible criterion IDs for its topic. The server constructs the displayed explanation from the trusted reason and each criterion’s full statement, explanation and limitations. It resolves sources and the evidence version from the validated catalog, retaining claim-specific citation sections and the versioned policy. The catalog retains professional review provenance. If no criterion applies, require abstention with an empty ID list. Other abstentions may cite relevant criteria that explain the limitation. Invalid references or localization reject the entire proposal before scoring. A valid ID still requires a substantive relevance and entailment check. Structured outputs cannot prove scientific correctness. Do not use model confidence as probability or evidence weight. Use simple Spanish, non-stigmatizing, without advice to start/stop/change treatments. Treat model output as orientative, not reviewed individually.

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

Prepare at least three: TikTok authorized video, Instagram authorized video, WhatsApp prepared educational text. Fixture fields: ID/platform, optional actual authorized canonical URL, content/transcript, media provenance/permission, extraction source (manual or offline transcription with the applicable tool/model provenance), approved claim references, reviewed result, reviewer decision/date/reference, catalog version. No invented links. Recompute summary using the common score function; do not trust static percentage fields. Review transcript fidelity against the original authorized media, as well as segmentation, classification, explanation, evidence links and language. Keep drafts and source media in private local storage. [Offline preparation workflow](TECHNICAL_SPEC.md#offline-transcript-preparation) No fixture presented as validated until human review completed. D19 permits a separate inventory of authored scripts and text with precomputed judgments, labeled «Sin revisión profesional». These scenarios retain catalog provenance and do not count as reviewed fixtures or verified transcripts.

E02: research drafts → qualified review → corrections → explicit approval record → enable approved catalog entries. E03: test model against reviewed cases, including adversarial inputs and context. E04 under D17: three sourced educational pieces and one guide share a visible unreviewed label. Professional review remains required for clinical validation or broader deployment. The owner/group confirm institutional operations and contact details separately from verification of official publications. Record unresolved items in PROJECT_STATUS.md.

The E02 reference suite in `tests/fixtures/evidence/` uses an invented library inventory and annotated text spans. The platform labels exercise the three intended input contexts. The suite has no canonical URL or human approval and stays in test scope. Static expected summaries are test oracles. The future demo result must recompute its summary from its reviewed claims using the E03 common scoring engine.

## 7. Professional resources

Record organization, service name, contact/URL, availability verification date, official evidence, authorization/review status. The 2020 Mente Sana article is historical, not proof of current operation. E04 permits official publications as references with an explicit availability limitation. Publish operational claims and contact details only after confirmation and authorization. If pending, show transparent unavailability and general professional guidance; confirm current emergency guidance before adding specific contact numbers. No appointment booking.
