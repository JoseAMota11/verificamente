# VerificaMente INTEC

**Menos ruido. Más claridad.**

Academic prototype for critical verification of social media information on anxiety and depression. Intended for INTEC Economics and Business students aged 18–23. Educational, not diagnostic. Independent academic project; no institutional endorsement is claimed.

## Current state

E00 provides a local Next.js foundation screen. The public target is a Next.js demo on Vercel using authorized, professionally reviewed examples. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for verification results, gate status and open dependencies.

## Root documentation

Start with [AGENTS.md](AGENTS.md). All planning files live here, not in `docs/`.

| File | Purpose |
|---|---|
| [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | Spanish source-derived academic summary with page references |
| [PROJECT_SCOPE.md](PROJECT_SCOPE.md) | Requirements, exclusions, demo boundary |
| [TECHNICAL_SPEC.md](TECHNICAL_SPEC.md) | Architecture, API, config and security |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Mandatory art direction, illustrations, UI and acceptance |
| [EVIDENCE_METHODOLOGY.md](EVIDENCE_METHODOLOGY.md) | Evidence review, classification, score and sources |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Stage-by-stage tasks and gates |
| [QA_PLAN.md](QA_PLAN.md) | Test inventory and quality rules |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Decisions, current stage and handoff |

## Local development

Use the Node.js LTS version in [.node-version](.node-version). E00 uses Node.js 26.13.0 with npm 11.20.0. Run these commands from the repository root in WSL or Linux:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The foundation screen runs without environment setup or external API credentials. [.env.example](.env.example) records the planned demo default and the server-side variable names. Keep local values in an ignored `.env.local` file when configuration is needed.

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Chromium smoke test starts the production build on `127.0.0.1:3100`. On Linux runners that need system packages for the browser, use `npx playwright install --with-deps chromium`. GitHub Actions defines the `Foundation checks` job for pull requests targeting `main` and pushes to `main`.

The direct dependency versions are recorded in [package.json](package.json) and the resolved versions in [package-lock.json](package-lock.json). The foundation uses Next.js App Router with React, strict TypeScript, Tailwind CSS via PostCSS, ESLint with the Next.js rules, Vitest for unit tests and Playwright for Chromium. Deployment requires separate owner authorization at E06.

## License and review

Code license not selected yet. Do not assume permission to distribute third-party assets, institutional marks or social media content. Record asset and media permissions. Scientific criteria, examples, materials and contact details require the review/confirmation described in EVIDENCE_METHODOLOGY.md.
