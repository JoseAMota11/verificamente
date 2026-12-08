# VerificaMente INTEC

**Menos ruido. Más claridad.**

Academic prototype for critical verification of social media information on anxiety and depression. Intended for INTEC Economics and Business students aged 18–23. Educational, not diagnostic. Independent academic project; no institutional endorsement is claimed.

## Current state

Planning only. The application has not yet been initialized or deployed. The public target is a Next.js demo on Vercel using authorized, professionally reviewed examples. Arbitrary social media URL transcription is not guaranteed. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for actual state and blockers.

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

## Getting started (owner / WSL)

Create a Linux-side project directory (or use your existing workspace) and extract the Markdown pack into its root. Example:

```bash
mkdir -p ~/projects/verificamente
cd ~/projects/verificamente
ls -la
```

No npm commands are expected to work until E00 establishes the actual project scaffold. Ask the technical lead to read AGENTS.md and execute E00 only, preserving these files. Do not run a scaffolder that overwrites an existing root README or specifications. Once initialized, the agent updates this README with the actual Node version, install/run/test commands and deployment instructions. No API key is needed for the intended demo.

## License and review

Code license not selected yet. Do not assume permission to distribute third-party assets, institutional marks or social media content. Record asset and media permissions. Scientific criteria, examples, materials and contact details require the review/confirmation described in EVIDENCE_METHODOLOGY.md.
