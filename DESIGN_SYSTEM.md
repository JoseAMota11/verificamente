# Design system and art direction — VerificaMente

Status: creative direction approved in principle; final logo, illustrations and layouts require owner approval in E01. Visual identity is a core deliverable, not post-implementation polish. This is a visual specification, not a finished brand asset package.

## 1. Creative concept

**Clarity amid noise / Claridad entre el ruido.** Proposed slogan: **Menos ruido. Más claridad.**

Visual narrative: scattered social fragments and tangled lines become ordered, traceable knowledge. Human, editorial, contemporary, trustworthy and scientifically responsible. Organic forms convey care; precise grids, annotations and typographic hierarchy convey evidence. The brand evaluates information, never people. Avoid hospital imagery, stereotyped depictions of mental disorders, generic SaaS grids, AI-chatbot aesthetics, excessive cards, decorative gradients, and corporate stock art.

Use `VerificaMente` as the display brand and `VerificaMente INTEC` as the academic project name where appropriate. Do not imply institutional operation, endorsement or certification. No official INTEC mark without authorization. The mark should combine mind/clarity/verification through an original, simple, scalable form; avoid a generic shield-check as the final logo.

## 2. Proposed visual tokens

| Role | Value | Purpose |
|---|---|---|
| brand-primary | #176B63 | Evidence, actions and focus on suitable backgrounds |
| brand-deep | #123B38 | Headlines, strong contrast sections |
| brand-soft | #DDEEE9 | Calm accent backgrounds |
| canvas | #F5F4EC | Warm editorial canvas (supersedes earlier cool background as main canvas) |
| surface | #F7FAF9 | Secondary neutral surface |
| paper | #FFFFFF | Functional inputs and evidence panels |
| ink | #182B29 | Main text |
| muted | #52635D | Secondary copy, subject to contrast verification |
| context-accent | #D8AB68 | Warm detail, not text on light canvas without contrast check |

Semantic status colors: supported green, partial amber, unsupported red, insufficient gray. Use text labels, distinct marks/patterns and accessible contrast, not color alone. Final foreground/background pairs must be checked against WCAG 2.2 AA; adjust token values if needed and record the change. Do not use saturated status colors as the main brand palette or imply clinical risk scores.

Typography: Fraunces for editorial display/section headlines; Geist Sans for body, navigation, form controls, numbers, captions and scientific references. Load efficiently through supported Next font setup or properly licensed local assets. Use fluid sizing and readable line lengths; no decorative text in functional controls. Establish type scale, spacing scale (4/8 based), radii, border, focus, motion and responsive tokens in `src/styles/tokens.css` at E01-B. Use restrained shadows and intentional borders. Light theme only in scope; monochrome/dark-background logo variants are asset flexibility, not a dark-mode feature.

## 3. Original artwork and iconography

Create a cohesive original vector illustration family: shared palette, consistent rounded/organic geometry, line weights, proportions, limited detail, consistent perspective and restrained textures. Use visual metaphors relevant to each page, not unrelated imagery or misleading clinical symbolism. Depict diverse students respectfully without claiming visual traits indicate a disorder. No emoji as main UI iconography. Custom icons for key brand interactions, Lucide for simple utilities, consistent stroke/size and accessible labels for actionable icons. Platform labels must remain recognizable even if logos are not used; follow brand permissions for any platform marks.

| Asset | Purpose |
|---|---|
| `brand/logo.svg`, `logo-horizontal.svg`, `brandmark.svg`, `logo-monochrome.svg` | Original mark and variants for light/dark backgrounds |
| favicon and Open Graph image | Recognizable browser/social preview; no external publishing implied |
| `illustrations/hero.svg` | Student / digital noise transforming into clarity |
| `illustrations/verification.svg` | Claims, documents and sources connected through verification |
| `illustrations/anxiety.svg` | Complex thoughts without stigma |
| `illustrations/depression.svg` | Respectful human metaphor without stereotypes |
| `illustrations/self-diagnosis.svg` | Social posts versus professional evaluation |
| `illustrations/guidance.svg` | Listening, trust and professional support |
| `illustrations/empty-state.svg` | Unavailable/empty/error with coherent motif |

These are suggested file names and asset concepts, not completed files. Prefer optimized, hand-crafted or consistently generated SVG artwork; WebP/AVIF for raster when justified. Do not embed raster images into SVG merely to claim vector format. Do not use unlicensed stock or scraped illustrations. Document source, author/tool, license/permission and intended usage in an asset table here once produced. Provide meaningful alt text when informative, hide decorative imagery from assistive technology. Avoid unnecessary animated assets or heavy libraries.

## 4. Page compositions

### Home `/`

Editorial narrative, not generic SaaS template. Hero uses a deliberate asymmetrical composition with an original illustration, expressive headline (e.g. «Que lo veas en redes no significa que sea verdad»), purpose and primary CTA. Explain the three-step journey (Introduce, Contrasta, Comprende) using the noise-to-clarity motif. Link to education and professional orientation. Academic disclaimer visible. No invented metrics, social proof, testimonial, or partner logo. Design the mobile layout independently with sensible reading order.

### Verification `/verificar`

Task-oriented, warm and calm. Intro illustration supports rather than obstructs the form. Custom platform selector with clear selected/focus states and text labels. URL/text fields, input instructions, submit CTA, examples, privacy notice and non-diagnostic framing. Demo notice visible before and after analysis. Loading illustration may animate an abstract transformation but must not display fake progress or fabricated step completion. Include initial, invalid, unavailable, processing, no-claims, provider failure, completed and reset states; distinguish all-insufficient result from 0% unsupported.

### Result state (same route)

Guide the reading: summary → meaning/coverage → individual claims → cited evidence → professional guidance. Develop a custom responsive SVG/CSS visualization representing individual claims as marks or fragments organized by status; show counts and equivalent accessible text/table. No generic dashboard, gauge of personal health, or percentage alone. Ensure chart and labels derive from actual summary, including null and zero values. Distinct icon/label per status, accessible without color. Cite sources in well-designed reference blocks; make unknown/insufficient status explicit. Example mockups must be labeled illustrative, not validated.

When the audiovisual result supplies a transcript, place the collapsed «Transcripción del contenido» disclosure before the claims or within the zero-claim panel. Show the automatic, unreviewed status and that it may contain errors. Do not name the transcription engine; the pre-submission privacy notice describes each external service by its role and links the applicable policy. Preserve line breaks in plain text that wraps with the layout. The copy button announces success or failure without moving focus.

The transcript spans the full result width, never the column beside an illustration, keeps lines near 72 characters, and scrolls inside a focusable region when long. The copy control sits above the text.

Result metadata uses a short badge and one readable sentence with the methodological disclosure. After the sources (or in the zero-claim panel), one quiet line names the catalog: «Catálogo científico · Versión académica N». No digest is shown. Nothing essential depends on hover.

Every finished verification (result, zero claims, insufficient evidence, unavailable or failed) ends with the responsible-use section before the footer: warm ochre field, «Tu salud mental importa», «La tecnología orienta. Un profesional te acompaña.», the academic and non-clinical limits, and one link to `/orientacion`. It replaces the earlier guidance strip. It is not shown before an analysis, while processing or on a field error. It adds no contacts or services.

### Learning `/aprender`

Small editorial digital magazine: exactly three pieces with original covers (anxiety, depression, limitations of self-diagnosis) and one concise verification guide. Topics are provisional until questionnaire results and human review. Each piece has a title, concise accessible explanation, clear takeaway, source references and review status. Use inline sections or anchors, no extra product routes. No blog, courses or quizzes.

### Orientation `/orientacion`

Human, reassuring composition with original conversation illustration. Explain why professional support matters and provide only confirmed/authorized institutional resources. If unconfirmed, say so, offer general orientation and avoid dead/fictional contacts. No booking, diagnostic test or medical advice.

## 5. Component language

Candidate components: BrandMark, EditorialHero, NoiseToClarity, PlatformSelector, VerificationForm, AnalysisProgress, EvidenceVisualization, ClaimEvidenceCard, SourceReference, EducationalCover, GuidancePanel, IllustratedEmptyState. Names may be consolidated if justified. shadcn/ui is a behavior/accessibility foundation, never default visual design. Shared tokens and primitives, not repeated arbitrary colors, spacing and radii. Avoid decorative cards around everything. Interactive states: hover, focus-visible, active, disabled, loading, error, selected, default. Keep visible text in Spanish.

## 6. Accessibility and motion

WCAG 2.2 AA target (not certification). Semantic landmarks/headings, proper labels and descriptions, keyboard navigation, visible focus, live region for status, meaningful link labels, focus on errors/results, non-color status differentiation, adequate targets, responsive reflow at 320px and 200% browser zoom. Check normal text contrast 4.5:1, large text and non-text controls 3:1 where applicable. No horizontal overflow except intrinsically necessary content. Respect `prefers-reduced-motion`; use modest CSS/SVG transitions, not scrolling effects or fake progress. Test on mobile and desktop with keyboard and screen reader spot checks. Optimize illustration weight and avoid layout shifts.

## 7. E01 workflow and owner review

- E01-A: present concept, logo/isotype directions, rationale, palette and typography. Owner approves direction before investment in the final art family.
- E01-B: define tokens, iconography, illustration family and examples, asset provenance.
- E01-C: present desktop and mobile compositions for all four pages, result and key states. Owner approves designs before E01-D. Static design previews can use illustrative content explicitly marked.
- E01-D: implement approved visual system and pages, without building the final analysis engine. Use mock presentation data clearly labeled and isolated; remove misleading placeholder results by E03.

G01: original recognizable mark; coherent illustrations/icons; all four layouts reviewed; custom evidence graphic; no default shadcn look; loading/error/empty/result states designed; mobile/desktop and accessibility verified; assets optimized and provenance documented; owner visual sign-off. Independent review does not replace owner art direction approval.

## 8. Asset provenance register (to fill at E01)

| Asset | Author/tool | License/permission | Format | Review status |
|---|---|---|---|---|
| `design/e01/assets/brand/*` (brandmark A, alternative B, logos, favicon) | Original vector work hand-authored as SVG source for this project by the frontend implementer | Project-owned original work; no third-party marks | SVG | Proposal, pending owner approval |
| `design/e01/assets/illustrations/*` (7 illustrations) | Original vector work hand-authored as SVG source for this project; no generated raster, stock or traced material | Project-owned original work | SVG | Proposal, pending owner approval |
| `design/e01/assets/icons.svg` (25 icons) | Original 24 px icon set hand-authored for this project | Project-owned original work. Lucide (ISC) is allowed only as a utility fallback. | SVG sprite | Proposal, pending owner approval |
| Fraunces, Geist | Undercase Type; Vercel | SIL Open Font License 1.1. Upstream notices and license texts are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). | Web fonts. Google Fonts are used in the preview only; production self-hosts them through `next/font`. | Baseline typefaces |
| `public/illustrations/responsible-use.svg` (phone fragments → lens → two people in conversation) | Original vector work hand-authored as SVG source for this project in E05-E8.2; no generated raster, stock or traced material | Project-owned original work | SVG, about 3 KB | Pending owner approval |
| `public/brand/brandmark.svg`, `public/brand/brandmark-reversed.svg`, `src/app/icon.svg`, `public/icons.svg`, `public/illustrations/*` | Unmodified copies of the approved `design/e01/` assets above | Project-owned original work | SVG (60 KB in `public/`) | Owner-approved at `7561d3e`; shipped in E01-D |

## 9. E01 creative proposal — owner-approved

The proposal is in `design/e01/`. Open its design board as described in `design/e01/README.md`. Renders are in `design/e01/renders/`. The owner approved the creative proposal at commit `7561d3e` (see PROJECT_STATUS.md D13). E01-D implements it with logo direction A and the token deviations below. The tokens are in `src/styles/tokens.css`.

- **Concept rule:** fragment → lens → line. Short, tilted rounded bars represent social-media noise. A lens aligns them into horizontal lines that represent ordered, sourced information. The same rule drives the logo, illustrations, status glyphs, loading animation and claim map.
- **Logo:** direction A, «Filtro V», is recommended. It is a V whose left arm consists of aligning ochre fragments and whose right arm is a clean deep-green stroke. The arms converge without touching on a forest-green point. Direction B, «Lente», is a circle containing fragments and lines. B reads as a list or menu icon at small sizes. The full-logo SVGs use live Fraunces text, which must be outlined before final export. UI lockups pair the mark SVG with live text.
- **Proposed token deviations:** replace the cool `surface` `#F7FAF9` with warm `linen` `#ECE8DA`. Add `ochre-ink` `#8A5A1C` (5.35:1 on canvas) for ochre text and `line` `#7A8681` (3.43:1) for control borders. Fix the status pairs at supported `#2E6A3A`/`#E3EFDF` (5.46:1), partial `#8A5A12`/`#F6EAD3` (4.96:1), unsupported `#A63D2E`/`#F6E1DB` (5.02:1) and insufficient `#5A605D`/`#E9E8E2` (5.24:1). Fraunces and Geist are unchanged. The full set is in `design/e01/assets/tokens.css`.
- **Status glyphs:** non-color encodings are a solid bar for supported, a half-filled bar for partial, a broken bar for unsupported and a dashed outline for insufficient. Each glyph always appears with a text label.
- **Claim map:** each claim is a numbered fragment in source order, tilted like noise, connected to its status lane. Lanes show counts, link to each explanation and include an equivalent table. Mobile shows lanes only. The summary shows the unsupported percentage with its denominator and coverage. `N/D` and the no-claims state are visually distinct from 0%.
- **E01-D follow-ups:** Fonts are self-hosted. Automated accessibility checks run with axe-core in Playwright. Adding `eslint-plugin-jsx-a11y` 6.10.2 and `eslint-plugin-react` 7.37.5 is blocked, because their peer ranges stop at ESLint 9 and the project uses ESLint 10 with strict peer dependencies. The production UI pairs the mark SVG with live text, so it ships no SVG containing text. Outlining the text in the standalone `logo*.svg` exports remains open until those files are published. Manual screen reader and 200% zoom checks remain open.

## 10. Academic presentation identity (D33) — pending owner visual approval

Where this section differs from §2, §4 and §9, this section applies to the `feat/academic-presentation` work. The E01 proposal stays archived in `design/e01/`.

- **Brand colour:** INTEC's published red `#E4002B`, wine `#93070A`, gray `#63666A` and their 10 % tints, with warm white, near-black ink and a deep wine for headlines and dark fields. Red is an accent and the primary action; most surfaces are neutral.
- **Result colour is not brand colour:** supported `#1D6B4F`, partial `#7D5200`, unsupported `#5B3A94`, insufficient `#465A6B`. Each keeps its glyph and text label. Form errors use a separate interface token.
- **Type:** EB Garamond for display, Lato for text, following the serif and web body face named in INTEC's public guidance.
- **Mark:** the «Filtro V» symbol and the illustration family are recoloured, not redrawn. No university logo, seal or emblem is used, and no endorsement is implied.
- **Compositions:** `/` leads to `/casos` and `/fuentes`. A case shows the synthetic publication with marked statements, then one conclusion, explanation, wording note, evidence and limit per statement. `/fuentes` is an editorial bibliography grouped by topic, with educational support kept apart from verifier evidence.
