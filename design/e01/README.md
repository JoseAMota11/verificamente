# E01 creative direction preview

Self-contained design preview for E01-A, E01-B and E01-C. The owner approved it at commit `7561d3e`. It is **not** a production route, is not imported by the Next.js app and adds no dependencies. The canonical design specification remains [DESIGN_SYSTEM.md](../../DESIGN_SYSTEM.md). E01-D implemented it in `src/`. The production tokens are in `src/styles/tokens.css`, and the shipped assets are in `public/` and `src/app/icon.svg`. Keep this folder as the archived approved reference.

## View it

The pages reference a shared SVG icon sprite, so serve the folder over HTTP rather than opening files directly:

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory design/e01
```

Open `http://127.0.0.1:8765/` (design board) in a browser. The dark review bar at the top is a review tool only. On `/verificar`, use it to switch between the `inicial`, `invalido`, `procesando`, `no-disponible`, `sin-afirmaciones`, `error`, `resultado` and `insuficiente` states. Append `?shot` to hide the review bar.

The preview loads Fraunces and Geist from Google Fonts for convenience. Production will self-host them through `next/font`, with no runtime font requests.

Static renders of every page and state at 1440 px and 390 px are in [renders/](renders/).

## Contents

| Path | Purpose |
|---|---|
| `index.html` | Design board: concept, logo directions, color, type, icons, illustrations, components, evidence visualization, page frames, motion, accessibility, owner decisions |
| `inicio.html`, `verificar.html`, `aprender.html`, `orientacion.html` | Responsive compositions for `/`, `/verificar` (all states), `/aprender`, `/orientacion` |
| `assets/tokens.css` | Approved proposal tokens. The canonical copy is `src/styles/tokens.css`. |
| `assets/preview.css` | Preview component styles (reference for E01-D, not production code) |
| `assets/icons.svg` | Original 24 px icon sprite, including the four claim-status glyphs |
| `assets/brand/` | Brandmark (direction A), alternative mark (direction B), horizontal, stacked, reversed and monochrome logos, favicon |
| `assets/illustrations/` | Seven original illustrations |
| `renders/` | PNG captures produced with the project's Playwright Chromium |

All result, claim, source and educational text is illustrative placeholder copy, not analysis, evidence or reviewed content.
