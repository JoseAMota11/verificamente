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
| Pending | — | — | — | Not created |
