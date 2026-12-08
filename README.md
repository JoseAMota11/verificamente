# VerificaMente INTEC

**Menos ruido. Más claridad.**

Academic prototype for critical verification of social media information on anxiety and depression. Intended for INTEC Economics and Business students aged 18–23. Educational, not diagnostic. Independent academic project; no institutional endorsement is claimed.

## Current state

E03 implements the verification engine and credential-free public demo. The production example inventory is empty, so unmatched inputs return unavailable. Educational and orientation content is pending professional review. The owner selected Google Gemini with `gemini-3.5-flash-lite` as the sole intended text analysis model after a controlled synthetic evaluation. Public live analysis remains disabled and professional validation is pending. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for results and open gates.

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
| [AUDIT_STANDARD.md](AUDIT_STANDARD.md) | Required method and reporting for independent audits |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Decisions, current stage and handoff |

## Local development

Use [fnm](https://github.com/Schniz/fnm) to install the version pinned in [.node-version](.node-version). Node.js 26.14.0 includes npm 11.21.3. Run these commands from the repository root in Bash with fnm available:

```bash
fnm install --node-dist-mirror https://nodejs.org/dist 26.14.0
eval "$(fnm env --shell bash)"
fnm use 26.14.0
node --version
npm --version
npm ci
npm run dev
```

Open `http://localhost:3000`. The app runs without environment setup or external API credentials. [.env.example](.env.example) lists `ANALYSIS_MODE=demo` (also the default when unset) and the optional server-only `GEMINI_API_KEY`. A key and `ANALYSIS_MODE=ai` cannot enable live processing through the published route. The model ID is fixed in server code.

For design review, the development server alone accepts `/verificar?estado=<state>` with `inicial`, `invalido`, `procesando`, `no-disponible`, `sin-afirmaciones`, `error`, `resultado` or `insuficiente`. Production builds compile this hook out.

## Preparing reviewed video examples

Use owner-authorized local media and prepare a transcript manually or with externally installed offline transcription tools. The local validation command checks the media file before preparation. Follow the [offline preparation and review workflow](TECHNICAL_SPEC.md#offline-transcript-preparation).

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Chromium end-to-end suite starts the production build on `127.0.0.1:3100`. It covers navigation, the mobile menu, the verification states reachable in production, 320 px reflow and automated WCAG checks with axe-core. On Linux runners that need system packages for the browser, use `npx playwright install --with-deps chromium`. GitHub Actions defines the `Foundation checks` job for pull requests targeting `main` and pushes to `main`.

The direct dependency versions are recorded in [package.json](package.json) and the resolved versions in [package-lock.json](package-lock.json). The foundation uses Next.js App Router with React, strict TypeScript, Tailwind CSS via PostCSS, ESLint with the Next.js rules, Vitest for unit tests and Playwright with axe-core for Chromium. Fraunces and Geist are self-hosted through `next/font` at build time, so pages make no runtime font requests. Deployment requires separate owner authorization at E06.

### Local workflow validation

Install [actionlint 1.7.12](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) at user level. Use the release archive for your system. On Linux x86-64, verify the archive before installing:

```bash
verificamente_tools_dir=$(mktemp -d)
curl -fsSL https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz \
  -o "$verificamente_tools_dir/actionlint.tar.gz" &&
  printf '%s  %s\n' 8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 "$verificamente_tools_dir/actionlint.tar.gz" | sha256sum -c - &&
  tar -xzf "$verificamente_tools_dir/actionlint.tar.gz" -C "$verificamente_tools_dir" actionlint &&
  install -Dm755 "$verificamente_tools_dir/actionlint" "$HOME/.local/bin/actionlint"
"$HOME/.local/bin/actionlint" --version
"$HOME/.local/bin/actionlint" .github/workflows/ci.yml
```

## License and review

Code license not selected yet. Do not assume permission to distribute third-party assets, institutional marks or social media content. Record asset and media permissions. Scientific criteria, examples, materials and contact details require the review/confirmation described in EVIDENCE_METHODOLOGY.md.
