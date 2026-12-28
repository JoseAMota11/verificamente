import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { formatPercent } from "../../src/components/results/status";
import { browserResult } from "../fixtures/analysis/browser-results";
import { ACADEMIC_PRESENTATION } from "../../src/lib/analysis/academic-presentation";

// These flows submit the form, which the academic presentation disables. They stay for the live-capable build.
const submissionTest = ACADEMIC_PRESENTATION ? test.skip : test;
const submissionDescribe = ACADEMIC_PRESENTATION ? test.describe.skip : test.describe;

const routes = [
  { path: "/", title: "VerificaMente", heading: /Que lo veas en redes/ },
  { path: "/verificar", title: "Verificar — VerificaMente", heading: /Revisa lo que viste/ },
  { path: "/casos", title: "Casos de análisis — VerificaMente", heading: /Una publicación/ },
  { path: "/casos/ansiedad-cotidiana", title: "Caso: ¿Sentir ansiedad ya es un trastorno? — VerificaMente", heading: /Sentir ansiedad/ },
  { path: "/casos/perdida-de-interes", title: "Caso: Perder el interés no es un diagnóstico — VerificaMente", heading: /Perder el interés/ },
  { path: "/fuentes", title: "Fuentes científicas — VerificaMente", heading: /Cada conclusión/ },
  { path: "/aprender", title: "Aprende — VerificaMente", heading: /Lecturas breves/ },
  { path: "/orientacion", title: "Orientación — VerificaMente", heading: /Hablarlo/ },
];

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const route of routes) {
  test(`${route.path} renders in Spanish with landmarks and passes automated accessibility checks`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(route.title);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByRole("main").getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.getByText("Prototipo académico", { exact: true })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test(`${route.path} reflows at 320 px without horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(route.path);
    await expectNoHorizontalOverflow(page);
  });
}

test("primary navigation reaches every route and marks the current page", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principal" });
  for (const [name, path] of [
    ["Verificar", "/verificar"], ["Casos de análisis", "/casos"], ["Fuentes científicas", "/fuentes"],
    ["Aprende", "/aprender"], ["Orientación", "/orientacion"], ["Inicio", "/"],
  ] as const) {
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
});

test("mobile menu opens, closes with Escape and navigates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Menú" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await menu.getByRole("link", { name: "Aprende" }).click();
  await expect(page).toHaveURL("/aprender");
  await expect(menu).toBeHidden();
});

// Document width alone is not enough: a link can be clipped or pushed off screen without widening the page.
// 640 px and 720 px are a 1280 px and a 1440 px desktop window at 200 % zoom.
for (const width of [320, 375, 390, 430, 640, 720, 768, 991]) {
  test(`every menu destination is a full-width row inside the viewport at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/casos");
    const toggle = page.locator(".menu-btn");
    const logo = page.locator(".header-row .logo");
    const sharesRow = async () => {
      const [a, b] = [(await logo.boundingBox())!, (await toggle.boundingBox())!];
      return b.y < a.y + a.height && b.x >= a.x + a.width;
    };
    expect(await sharesRow()).toBe(true);
    await toggle.click();
    expect(await sharesRow()).toBe(true);
    const menu = page.getByRole("navigation", { name: "Menú principal" });
    const links = menu.getByRole("link");
    await expect(links).toHaveText(["Inicio", "Verificar", "Casos de análisis", "Fuentes científicas", "Aprende", "Orientación"]);
    const boxes = await links.evaluateAll((items) => items.map((item) => {
      const box = item.getBoundingClientRect();
      const label = item.querySelector("span")!;
      return {
        left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height,
        lines: Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)),
        clipped: item.scrollWidth > item.clientWidth,
      };
    }));
    const viewport = await page.evaluate(() => document.documentElement.clientWidth);
    for (const [index, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(viewport);
      expect(box.width).toBeGreaterThanOrEqual(viewport * 0.8);
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.lines).toBe(1);
      expect(box.clipped).toBe(false);
      if (index > 0) expect(box.top).toBeGreaterThanOrEqual(boxes[index - 1].bottom);
    }
    // The rest of the header, including the academic notice, stays inside the viewport too.
    const outside = await page.locator(".band *, .header-row *").evaluateAll((items) => items.filter((item) => {
      const box = item.getBoundingClientRect();
      return box.width > 0 && (box.left < 0 || box.right > document.documentElement.clientWidth);
    }).length);
    expect(outside).toBe(0);
  });
}

for (const width of [992, 1024, 1280]) {
  test(`the horizontal navigation fits on one line at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/casos");
    await expect(page.getByRole("button", { name: "Menú" })).toBeHidden();
    const boxes = await page.getByRole("navigation", { name: "Principal", exact: true }).getByRole("link").evaluateAll(
      (items) => items.map((item) => item.getBoundingClientRect().toJSON() as DOMRect),
    );
    expect(boxes).toHaveLength(6);
    for (const box of boxes) {
      expect(box.right).toBeLessThanOrEqual(width);
      expect(box.top).toBe(boxes[0].top);
      expect(box.height).toBeLessThan(60);
    }
  });
}

test("following the current page link closes the menu and keeps focus on the toggle", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/casos");
  const toggle = page.getByRole("button", { name: "Menú" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await expect(menu.getByRole("link", { name: "Inicio" })).toBeFocused();
  await menu.getByRole("link", { name: "Casos de análisis" }).press("Enter");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("skip link moves keyboard users to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

const analyzeEndpoint = "**/api/analyze";
const sampleUrl = "https://www.tiktok.com/@test/video/123";

async function submitLink(page: Page) {
  await page.getByLabel("Pega el enlace del video").fill(sampleUrl);
  await page.keyboard.press("Enter");
}

async function mockResult(page: Page, id: string) {
  const result = browserResult(id);
  await page.route(analyzeEndpoint, (route) => route.fulfill({ json: result }));
  return result;
}

const transcriptSelector = ".transcript-disclosure";
const transcriptTitle = "Transcripción del contenido";
const reelUrl = "https://www.instagram.com/reel/Synthetic1/";

function audiovisualResult(id: string, content: string) {
  return {
    ...browserResult(id), mode: "ai", inputOrigin: "transcript", evidencePolicy: "academic-demonstration-v1",
    transcript: { content },
  };
}

async function submitReel(page: Page) {
  await page.getByLabel("Instagram").check();
  await page.getByLabel("Pega el enlace del video").fill(reelUrl);
  await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
}

submissionTest("shows exact plain-text transcription with accessible disclosure and clipboard feedback", async ({ page }) => {
  const content = `Texto sintético.\n<img src=x onerror=alert(1)> ${"a".repeat(220)} 🍜`;
  await page.route(analyzeEndpoint, (route) => route.fulfill({ json: audiovisualResult("all-insufficient", content) }));
  await page.addInitScript(() => {
    let copied = "";
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async (text: string) => { copied = text; },
      readText: async () => copied,
    } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/verificar");
  await submitReel(page);

  const disclosure = page.locator(transcriptSelector);
  const summary = disclosure.getByText(transcriptTitle, { exact: true });
  const text = disclosure.locator(".transcript-content");
  await expect(summary).toBeVisible();
  await expect(text).toBeHidden();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(text).toBeVisible();
  expect(await text.textContent()).toBe(content);
  await expect(disclosure.locator("img")).toHaveCount(0);
  await expect(disclosure.getByText("Transcripción generada automáticamente y sin revisión humana.")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);

  const copy = disclosure.getByRole("button", { name: "Copiar transcripción" });
  const status = disclosure.getByRole("status");
  await copy.click();
  await expect(status).toHaveText("Transcripción copiada al portapapeles.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(content);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error("Clipboard permission denied"); };
  });
  await copy.click();
  await expect(status).toHaveText(/No pudimos copiar la transcripción/);
  await expect(copy).toBeFocused();
  await summary.focus();
  await page.keyboard.press("Space");
  await expect(text).toBeHidden();
});

submissionTest("clears a zero-claim transcript when replaced or reset", async ({ page }) => {
  const first = audiovisualResult("no-evaluable-claims", "Primer texto sintético.");
  const second = audiovisualResult("all-supported", "Segundo texto sintético.");
  let result = first;
  await page.route(analyzeEndpoint, (route) => route.fulfill({ json: result }));
  await page.goto("/verificar");
  await submitReel(page);

  const disclosure = page.locator(transcriptSelector);
  const summary = disclosure.getByText(transcriptTitle, { exact: true });
  await expect(page.getByText(/Porcentaje sin respaldo: N\/D · Cobertura: N\/D/)).toBeVisible();
  await expect(disclosure.locator(".transcript-content")).toBeHidden();
  await summary.click();
  await expect(disclosure.getByText(first.transcript.content)).toBeVisible();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);

  result = second;
  await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
  await expect(page.getByRole("heading", { name: "Lo que encontramos en este contenido" })).toBeFocused();
  await expect(page.getByText(first.transcript.content)).toHaveCount(0);
  await expect(disclosure.getByText(second.transcript.content)).toBeHidden();
  await summary.click();
  await expect(disclosure.getByText(second.transcript.content)).toBeVisible();

  await page.getByRole("button", { name: "Analizar otro contenido" }).first().click();
  await expect(disclosure).toHaveCount(0);
  await expect(page.getByText(second.transcript.content)).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
});

test("production verification assets exclude the server catalog, fixture data and provider code", async ({ request }) => {
  const catalog: typeof import("../../src/data/evidence/catalog.json") =
    JSON.parse(await readFile("src/data/evidence/catalog.json", "utf8"));
  const expanded: typeof import("../../src/data/evidence/academic-2/catalog.json") =
    JSON.parse(await readFile("src/data/evidence/academic-2/catalog.json", "utf8"));
  const entries = await readdir(".next/static", { recursive: true, withFileTypes: true });
  const files = entries.filter((file) => file.isFile() && /\.(?:js|css|map)$/.test(file.name));
  const assets = await Promise.all(files.map((file) => readFile(join(file.parentPath, file.name), "utf8")));
  expect(assets.some((asset) => asset.includes("/api/analyze"))).toBe(true);
  // The page is rendered per request so its mode notice reflects the running server.
  const rendered = await (await request.get("/verificar")).text();
  expect(rendered).toContain("La verificación automática no está disponible");
  const privateMarkers = [
    ...new Set([...catalog.criteria, ...expanded.criteria].map(({ id }) => id)),
    "generativelanguage.googleapis.com", "GEMINI_API_KEY", "gemini-3.5-flash-lite",
    "api.groq.com", "GROQ_API_KEY", "LIVE_VERIFICATION_PROVIDER", "openai/gpt-oss-120b",
    "js-tiktoken", "o200k_base", "bpe_ranks", "e10-groq-bundle-canary", "e10-gemini-bundle-canary",
    "limitExceeded", "controlledAnalysisAuthorized", "synthetic-nonclinical", "synthetic-library-example", "synthetic-blue-shelf",
    "browser-synthetic-library", "Contenido ilustrativo para revisar el dise", "live-media.json", "ownerAuthorizedLocalDemonstration",
    "criterionId", "whisperMaxBytes", "geminiMaxBytes", "sha256-10bd7c17", "sha256-b1db8e22",
    "draft-academic-metadata-not-professionally-reviewed", "catalog_capability_integrity", "PARTS. Describe what the source asserts",
    "transcription_media_too_large", "transcription_payload_too_large", "provider_rate_limited", "provider_unavailable",
    "not_enrolled", "live_not_configured", "verification_input_too_large", "PROVIDER_ERROR",
  ];
  expect(privateMarkers.filter((marker) => [rendered, ...assets].some((asset) => asset.includes(marker)))).toEqual([]);
  // In demo mode no external service receives content, so no engine or provider is named at all.
  expect([rendered, ...assets].filter((asset) => /gemini|groq|whisper|gpt-oss/i.test(asset))).toEqual([]);
});

test("answers an unknown route in Spanish and does not advertise the framework", async ({ page }) => {
  const response = await page.goto("/no-existe");
  expect(response?.status()).toBe(404);
  expect(response?.headers()["x-powered-by"]).toBeUndefined();
  await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole("link", { name: "Volver al inicio" }).click();
  await expect(page).toHaveURL("/");
});

submissionDescribe("verification flow", () => {
  test("invalid link shows a focused error summary and keeps the input", async ({ page }) => {
    await page.goto("/verificar");
    const field = page.getByLabel("Pega el enlace del video");
    await field.fill("https://vm.tiktok.com/ZM123/");
    await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
    await expect(page.getByText("Revisa un dato antes de continuar")).toBeVisible();
    await expect(page.locator(".error-summary")).toBeFocused();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveValue("https://vm.tiktok.com/ZM123/");
    await expectNoAxeViolations(page);
  });

  test("shared validation rejects embedded credentials and oversized text", async ({ page }) => {
    await page.goto("/verificar");
    const submit = page.getByRole("button", { name: "Consultar disponibilidad" });
    await page.getByLabel("Pega el enlace del video").fill("https://test@www.tiktok.com/@test/video/1");
    await submit.click();
    await expect(page.locator(".error-summary")).toBeFocused();
    await expect(page.locator(".error-summary")).toContainText("credenciales");

    await page.getByRole("radio", { name: "WhatsApp" }).click();
    const field = page.getByRole("textbox");
    const oversized = "x".repeat(5001);
    await field.fill(oversized);
    await submit.click();
    await expect(page.locator(".error-summary")).toBeFocused();
    await expect(page.locator(".error-summary")).toContainText("5000");
    await expect(field).toHaveValue(oversized);
  });

  test("a valid but unknown link is reported as unavailable, never as a result", async ({ page }) => {
    await page.goto("/verificar");
    await page.getByLabel("Pega el enlace del video").fill("https://www.tiktok.com/@cuenta/video/123");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "No podemos analizar este contenido" })).toBeVisible();
    await expect(page.locator(".state-panel")).toBeFocused();
    await expect(page.getByText("Esta demostración no analiza enlaces nuevos")).toBeVisible();
    await expect(page.getByText("Lo que encontramos")).toHaveCount(0);
    await expect(page.getByLabel("Pega el enlace del video")).toHaveValue("https://www.tiktok.com/@cuenta/video/123");
    await expectNoAxeViolations(page);
  });

  test("renders a mocked API result with focus, escaped text, version, trusted links and reset", async ({ page }) => {
    const result = await mockResult(page, "fractional");
    await page.goto("/verificar");
    await submitLink(page);
    const heading = page.getByRole("heading", { level: 1, name: "Lo que encontramos en este contenido" });
    await expect(heading).toBeFocused();
    await expect(page.getByText("Ejemplo preparado · demo")).toBeVisible();
    await expect(page.locator(transcriptSelector)).toHaveCount(0);
    await expect(page.getByText("Catálogo científico · Versión académica 1")).toBeVisible();
    await expect(page.getByText(`Cobertura: ${formatPercent(result.summary.coveragePercentage)}`, { exact: true })).toBeVisible();
    await expect(page.locator(".big-figure")).toHaveText(formatPercent(result.summary.unsupportedPercentage).replace(" ", ""));
    await expect(page.locator("article.claim")).toHaveCount(result.summary.totalClaims);
    await expect(page.getByText("<img src=x onerror=alert(1)>", { exact: false })).toBeVisible();
    await expect(page.locator("blockquote img")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Abrir fuente/ }).first()).toHaveAttribute("href", result.sources[0].url);
    await page.getByText("Ver el resumen como tabla").click();
    await expect(page.getByRole("table")).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "Analizar otro contenido" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: /Revisa lo que viste/ })).toBeFocused();
    await expect(page.getByLabel("Pega el enlace del video")).toHaveValue("");
  });

  test("distinguishes all-insufficient, zero claims and an evaluated 0 % result", async ({ page }) => {
    await mockResult(page, "all-insufficient");
    await page.goto("/verificar");
    await submitLink(page);
    await expect(page.locator(".big-figure")).toHaveText("N/D");
    await expect(page.getByText("Cobertura: 0 %", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Analizar otro contenido" }).first().click();

    await mockResult(page, "no-evaluable-claims");
    await submitLink(page);
    await expect(page.locator(".state-panel")).toBeFocused();
    await expect(page.getByText("Afirmaciones evaluadas: 0 · Porcentaje sin respaldo: N/D · Cobertura: N/D")).toBeVisible();
    await page.getByRole("button", { name: "Analizar otro contenido" }).click();

    await mockResult(page, "all-supported");
    await submitLink(page);
    await expect(page.locator(".big-figure")).toHaveText("0%");
    await expect(page.getByText("Cobertura: 100 %", { exact: true })).toBeVisible();
  });

  test("a recoverable server failure preserves the input and retry sends the same request", async ({ page }) => {
    const requests: unknown[] = [];
    await page.route(analyzeEndpoint, (route) => {
      requests.push(route.request().postDataJSON());
      if (requests.length === 1) return route.fulfill({ status: 503, json: {
        status: "error", code: "SERVICE_UNAVAILABLE", message: "El servicio de análisis no está disponible por ahora.",
      } });
      return route.fulfill({ status: 502, json: {
        status: "error", code: "ANALYSIS_FAILED", message: "No pudimos completar el análisis. Intenta de nuevo.",
      } });
    });
    await page.goto("/verificar");
    await submitLink(page);
    await expect(page.locator(".state-panel")).toBeFocused();
    await expect(page.getByText(/El servicio de análisis no está disponible/)).toBeVisible();
    await page.getByRole("button", { name: "Intentar de nuevo" }).click();
    await expect(page.getByText("No pudimos completar el análisis. Intenta de nuevo.")).toBeVisible();
    await expect(page.locator(".state-panel")).toBeFocused();
    await expect(page.getByLabel("Pega el enlace del video")).toHaveValue(sampleUrl);
    expect(requests).toEqual(Array(2).fill({ platform: "tiktok", inputType: "url", content: sampleUrl }));
  });

  test("cancels one active request and ignores its result even if the transport completes late", async ({ page }) => {
    // Keep the first mock transport alive after the UI abort so the stale-response guard is exercised.
    await page.addInitScript(() => {
      const nativeFetch = window.fetch.bind(window);
      let calls = 0;
      window.fetch = async (input, options) => {
        if (input !== "/api/analyze" || ++calls !== 1) return nativeFetch(input, options);
        options?.signal?.addEventListener("abort", () => { document.documentElement.dataset.aborted = "yes"; });
        const response = await nativeFetch(input, { ...options, signal: undefined });
        const read = response.json.bind(response);
        response.json = async () => {
          const data = await read();
          document.documentElement.dataset.staleDelivered = "yes";
          return data;
        };
        return response;
      };
    });
    const firstStarted = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    let requests = 0;
    await page.route(analyzeEndpoint, async (route) => {
      requests += 1;
      if (requests === 1) {
        firstStarted.resolve();
        await release.promise;
        await route.fulfill({ json: browserResult("mixed") });
      } else {
        await route.fulfill({ json: browserResult("no-evaluable-claims") });
      }
    });
    await page.goto("/verificar");
    try {
      await submitLink(page);
      await firstStarted.promise;
      await expect(page.getByRole("status")).toHaveText("Analizando el contenido…");
      await expect(page.getByRole("button", { name: "Analizando", exact: true })).toBeDisabled();
      await page.locator("form.desk-form").dispatchEvent("submit");
      await page.getByRole("button", { name: "Cancelar análisis" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-aborted", "yes");
      await expect(page.getByLabel("Pega el enlace del video")).toBeFocused();
      await expect(page.getByLabel("Pega el enlace del video")).toHaveValue(sampleUrl);

      await page.getByRole("radio", { name: "WhatsApp" }).check();
      await page.getByRole("textbox").fill("Fragmento sintético de prueba");
      await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
      await expect(page.getByRole("heading", { name: /No encontramos afirmaciones/ })).toBeVisible();
    } finally {
      release.resolve();
    }
    await expect(page.locator("html")).toHaveAttribute("data-stale-delivered", "yes");
    await expect(page.getByRole("heading", { name: /No encontramos afirmaciones/ })).toBeVisible();
    expect(requests).toBe(2);
  });

  test("editing or changing platforms during loading invalidates the active request", async ({ page }) => {
    await page.addInitScript(() => {
      const nativeFetch = window.fetch.bind(window);
      window.fetch = (input, options) => {
        if (input === "/api/analyze") {
          return new Promise((_resolve, reject) => {
            options?.signal?.addEventListener("abort", () => {
              document.documentElement.dataset.aborted = "yes";
              reject(options.signal?.reason);
            });
          });
        }
        return nativeFetch(input, options);
      };
    });
    await page.goto("/verificar");
    await submitLink(page);
    await expect(page.getByRole("status")).toHaveText("Analizando el contenido…");
    await page.getByRole("radio", { name: "Instagram" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-aborted", "yes");
    await expect(page.getByLabel("Pega el enlace del video")).toHaveValue("");
    await expect(page.getByRole("status")).toBeEmpty();
    await expect(page.locator(".state-panel")).toHaveCount(0);
  });

  test("changing platform clears the input and any error", async ({ page }) => {
    await page.goto("/verificar");
    await page.getByLabel("Pega el enlace del video").fill("texto");
    await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
    await expect(page.locator(".error-summary")).toBeVisible();
    await page.getByRole("radio", { name: /WhatsApp/ }).check();
    await expect(page.locator(".error-summary")).toHaveCount(0);
    await expect(page.getByLabel("Pega el texto del mensaje")).toHaveValue("");
  });

  test("result reflows at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const result = await mockResult(page, "mixed");
    await page.goto("/verificar");
    await submitLink(page);
    await expect(page.locator("article.claim")).toHaveCount(result.summary.totalClaims);
    await expectNoHorizontalOverflow(page);
  });

  test("the production demo sends content only in the analysis POST and leaves no browser or console record", async ({ page }) => {
    const token = "private-test-content-841";
    const external: string[] = [];
    const logged: string[] = [];
    page.on("console", (message) => logged.push(message.text()));
    page.on("request", (request) => {
      if (!request.url().startsWith("http://127.0.0.1:3100")) external.push(request.url());
    });
    await page.goto("/verificar?estado=resultado");
    await expect(page.getByRole("heading", { name: "La verificación automática no está disponible" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Ejemplo de|Ver resultado/ })).toHaveCount(0);
    await expect(page.locator("article.claim")).toHaveCount(0);
    await page.getByRole("radio", { name: "WhatsApp" }).check();
    await page.getByRole("textbox").fill(token);
    const responsePromise = page.waitForResponse((response) => response.url().endsWith("/api/analyze"));
    await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(422);
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(response.request().method()).toBe("POST");
    expect(response.request().postDataJSON()).toEqual({ platform: "whatsapp", inputType: "text", content: token });
    await expect(page.getByRole("heading", { name: "No podemos analizar este contenido" })).toBeVisible();
    expect(JSON.stringify(await page.context().storageState())).not.toContain(token);
    expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain(token);
    expect(page.url()).not.toContain(token);
    expect(await response.text()).not.toContain(token);
    expect(logged.join(" ")).not.toContain(token);
    expect(external).toEqual([]);
  });
});

test("presentation path: home, a prepared case claim by claim, and its sources", async ({ page }) => {
  const external: string[] = [];
  let analyses = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== "http://127.0.0.1:3100") external.push(request.url());
    if (request.url().endsWith("/api/analyze")) analyses += 1;
  });
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Explorar casos de análisis" }).click();
  await expect(page).toHaveURL("/casos");
  await page.getByRole("link", { name: "¿Sentir ansiedad ya es un trastorno?" }).click();
  await expect(page).toHaveURL("/casos/ansiedad-cotidiana");
  await expect(page.getByRole("navigation", { name: "Principal", exact: true }).getByRole("link", { name: "Casos de análisis" }))
    .toHaveAttribute("aria-current", "true");

  // Debate mode hides the conclusions and their markers until asked.
  const claim = page.locator("#afirmacion-1");
  const toggle = page.getByRole("checkbox", { name: /Ocultar conclusiones/ });
  // The takeaway gives the answer away too: gone from view and from the accessibility tree.
  const takeaway = page.locator(".case-takeaway");
  const takeawayHeading = page.getByRole("heading", { name: /Antes de ponerte una etiqueta/ });
  await expect(takeawayHeading).toBeVisible();
  await toggle.check();
  await expect(takeaway).toBeHidden();
  await expect(takeawayHeading).toHaveCount(0);
  expect(await page.locator("article.case").ariaSnapshot()).not.toMatch(/Para llevarte|Antes de ponerte una etiqueta/);
  await expect(claim.locator(".verdict")).toBeHidden();
  await expect(claim.locator("blockquote")).toBeVisible();
  // Every fragment must look the same, or colour would give the answer away.
  const looks = await page.locator(".post-text a").evaluateAll((links) => links.map((link) => {
    const style = getComputedStyle(link);
    return `${style.color} ${style.textDecorationColor} ${style.textDecorationStyle}`;
  }));
  expect(new Set(looks).size).toBe(1);
  await toggle.uncheck();
  await expect(takeawayHeading).toBeVisible();

  await page.locator(".post-text a").first().focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#afirmacion-1$/);
  await expect(claim).toBeInViewport();
  await expect(claim.locator(".status-chip")).toHaveText("Sin respaldo");

  // A criterion link opens the collapsed list on the sources page.
  await claim.getByRole("link", { name: "Ver el criterio en la bibliografía" }).click();
  await expect(page).toHaveURL(/\/fuentes#criterio-anxiety-occasional$/);
  const criterion = page.locator("#criterio-anxiety-occasional");
  await expect(criterion).toBeVisible();
  await expect(criterion).toBeInViewport();
  await expectNoAxeViolations(page);
  expect(analyses).toBe(0);
  expect(external).toEqual([]);
});

test("copies the APA reference exactly as shown", async ({ page }) => {
  await page.addInitScript(() => {
    let copied = "";
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async (text: string) => { copied = text; },
      readText: async () => copied,
    } });
  });
  await page.goto("/fuentes");
  const source = page.locator("#fuente-who-anxiety");
  await source.getByRole("button", { name: "Copiar cita" }).click();
  await expect(source.getByRole("status")).toHaveText("Cita copiada al portapapeles.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await source.locator(".apa p").textContent());
});

// E05-E8.2: error transparency, result metadata, transcript layout and responsible use. All responses are mocked.
const care = (page: Page) => page.getByRole("region", { name: /La tecnología orienta/ });

submissionTest("explains typed failures, keeps the link, offers the right recovery and leads to orientation", async ({ page }) => {
  const failures = [
    { status: 422, code: "CONTENT_UNAVAILABLE", category: "content_too_large", text: "El video supera el límite de 20 MiB", retry: false },
    { status: 422, code: "CONTENT_UNAVAILABLE", category: "content_too_large", text: "El video supera el límite de 180 segundos", retry: false },
    { status: 422, code: "CONTENT_UNAVAILABLE", category: "content_too_large", text: "El video supera el límite de 5 MiB", retry: false },
    { status: 422, code: "CONTENT_UNAVAILABLE", category: "analysis_unavailable", text: "La plataforma negó o restringió el acceso", retry: false },
    { status: 504, code: "ANALYSIS_TIMEOUT", category: "temporarily_unavailable", text: "La transcripción del audio tardó demasiado", retry: true },
    { status: 413, code: "INPUT_TOO_LONG", category: "content_too_large", text: "La transcripción supera el límite de 8000", retry: false },
    { status: 413, code: "INPUT_TOO_LONG", category: "content_too_large", next: "Prueba con otra publicación habilitada que tenga menos contenido hablado.", text: "La transcripción supera lo que podemos analizar en una sola solicitud, aunque el video cumpla los límites de tamaño y duración.", retry: false },
    { status: 503, code: "SERVICE_UNAVAILABLE", category: "temporarily_unavailable", text: "El servicio de análisis está temporalmente ocupado.", retry: true },
  ] as const;
  let current: (typeof failures)[number] = failures[0];
  let requests = 0;
  await page.route(analyzeEndpoint, (route) => {
    requests += 1;
    const { status, code, category, text } = current;
    const next = "next" in current ? current.next : undefined;
    return route.fulfill({ status, json: { status: "error", code, category, next, message: text } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/verificar");
  await expect(care(page)).toHaveCount(0);

  const field = page.getByLabel("Pega el enlace del video");
  for (const failure of failures) {
    current = failure;
    await page.getByLabel("Instagram").check();
    await field.fill(reelUrl);
    await page.getByRole("button", { name: "Consultar disponibilidad" }).click();
    const panel = page.locator(".state-panel");
    await expect(panel).toBeFocused();
    await expect(panel).toContainText(failure.text);
    await expect(panel).toHaveAccessibleDescription(new RegExp(failure.text));
    await expect(panel.getByRole("button", { name: "Intentar de nuevo" })).toHaveCount(failure.retry ? 1 : 0);
    if ("next" in failure) {
      await expect(panel).toContainText("Prueba con otra publicación habilitada que tenga menos contenido hablado.");
      await expect(panel).not.toContainText("8000");
    }
    await expect(field).toHaveValue(reelUrl);
    await expect(care(page)).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
  expect(requests).toBe(failures.length); // no automatic retry
  await expectNoAxeViolations(page);

  await page.getByRole("link", { name: "Revisar lo que compartiste" }).click();
  await expect(field).toBeFocused();
  await care(page).getByRole("link", { name: "Buscar orientación profesional" }).click();
  await expect(page).toHaveURL("/orientacion");
});

submissionTest("counts down a short limit, never resends by itself and allows one manual retry", async ({ page }) => {
  let requests = 0;
  await page.clock.install();
  await page.route(analyzeEndpoint, (route) => {
    requests += 1;
    return requests > 1 ? route.fulfill({ json: browserResult("mixed") }) : route.fulfill({ status: 503, json: {
      status: "error", code: "SERVICE_UNAVAILABLE", category: "temporary_limit", retryAfterSeconds: 42,
      message: "El servicio de análisis está al máximo.", next: "Cuando pase la espera, vuelve a intentarlo.",
    } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/verificar");
  await submitReel(page);
  const panel = page.locator(".state-panel");
  await expect(panel).toBeFocused();
  await expect(panel.getByRole("heading", { name: "Hay que esperar un momento" })).toBeVisible();
  await expect(panel).not.toContainText("No pudimos completar el análisis");
  await expect(panel.locator(".countdown")).toHaveText("0:42");
  const retry = panel.getByRole("button", { name: "Intentar de nuevo" });
  await expect(retry).toBeDisabled();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  await page.clock.runFor(30_000);
  await expect(panel.locator(".countdown")).toHaveText("0:12");
  await expect(panel.getByRole("status")).toBeEmpty();
  await page.clock.runFor(13_000);
  await expect(panel.locator(".countdown")).toHaveCount(0);
  await expect(panel.getByRole("status")).toHaveText("Ya puedes intentarlo de nuevo.");
  await expect(retry).toBeEnabled();
  await page.clock.runFor(120_000);
  expect(requests).toBe(1);
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Catálogo científico · Versión académica 1")).toBeVisible();
  expect(requests).toBe(2);
});

submissionTest("offers the prepared cases and no retry on a daily limit", async ({ page }) => {
  await page.route(analyzeEndpoint, (route) => route.fulfill({ status: 503, json: {
    status: "error", code: "SERVICE_UNAVAILABLE", category: "daily_limit",
    message: "Se alcanzó el límite diario.", next: "Vuelve a intentarlo más tarde o mañana.",
  } }));
  await page.goto("/verificar");
  await submitReel(page);
  const panel = page.locator(".state-panel");
  await expect(panel.getByRole("heading", { name: "Se alcanzó el límite de análisis de hoy" })).toBeVisible();
  await expect(panel.getByRole("button")).toHaveCount(0);
  await expect(panel.getByRole("link", { name: "Ver casos de análisis" })).toHaveAttribute("href", "/casos");
  await expectNoAxeViolations(page);
});

submissionTest("shows a paused analysis as waiting, then as processing, then its result", async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (input, init) => {
      if (!String(input).endsWith("/api/analyze")) return original(input, init);
      const encoder = new TextEncoder();
      return new Response(new ReadableStream({
        start(controller) {
          Object.assign(window, { emit: (event: unknown, last: boolean) => {
            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
            if (last) controller.close();
          } });
        },
      }), { headers: { "Content-Type": "application/x-ndjson" } });
    };
  });
  const emit = (event: unknown, last = false) => page.evaluate(
    ([value, end]) => (window as unknown as { emit: (event: unknown, last: unknown) => void }).emit(value, end), [event, last]);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/verificar");
  await submitReel(page);
  const panel = page.locator(".state-panel");
  await expect(panel.getByRole("heading", { name: "Analizando el contenido…" })).toBeVisible();
  await emit({ status: "waiting", retryAfterSeconds: 50 });
  await expect(panel.getByRole("heading", { name: "En espera: tu análisis sigue en curso" })).toBeVisible();
  await expect(panel.locator(".countdown")).toHaveText(/^0:(50|4\d)$/);
  await expect(page.getByRole("status").first()).toHaveText(/En espera por el límite por minuto/);
  await expect(page.getByRole("button", { name: "En espera" })).toBeDisabled();
  await expect(panel.getByRole("button", { name: "Cancelar análisis" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  await emit({ status: "processing" });
  await expect(panel.getByRole("heading", { name: "Analizando el contenido…" })).toBeVisible();
  await emit(browserResult("mixed"), true);
  await expect(page.getByText("Catálogo científico · Versión académica 1")).toBeVisible();
});

submissionTest("stops the transfer after an unreadable progress line or a cancellation, and accepts a new request", async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    const cancelled: number[] = [];
    let count = 0;
    window.fetch = async (input, init) => {
      if (!String(input).endsWith("/api/analyze")) return original(input, init);
      const id = ++count;
      return new Response(new ReadableStream({
        start(controller) {
          Object.assign(window, { cancelled, write: (text: string) => controller.enqueue(new TextEncoder().encode(text)) });
          init?.signal?.addEventListener("abort", () => { cancelled.push(id); controller.error(init.signal!.reason); });
        },
        cancel() { cancelled.push(id); },
      }), { headers: { "Content-Type": "application/x-ndjson" } });
    };
  });
  const write = (text: string) => page.evaluate((value) => (window as unknown as { write: (text: string) => void }).write(value), text);
  const cancelled = () => page.evaluate(() => (window as unknown as { cancelled: number[] }).cancelled);
  await page.goto("/verificar");
  await submitReel(page);
  const panel = page.locator(".state-panel");
  await write('{"status":"waiting","retryAfterSeconds":50}\n{"status":\n');
  await expect(panel.getByRole("heading", { name: "No pudimos completar el análisis" })).toBeVisible();
  expect(await cancelled()).toEqual([1]);
  await panel.getByRole("button", { name: "Intentar de nuevo" }).click();
  await write('{"status":"waiting","retryAfterSeconds":50}\n');
  await expect(panel.getByRole("heading", { name: "En espera: tu análisis sigue en curso" })).toBeVisible();
  await panel.getByRole("button", { name: "Cancelar análisis" }).click();
  await expect(panel).toHaveCount(0);
  expect(await cancelled()).toEqual([1, 2]);
});

submissionTest("shows the readable catalog revision and no digest at 320 px", async ({ page }) => {
  await page.route(analyzeEndpoint, (route) => route.fulfill({ json: browserResult("mixed") }));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/verificar");
  await submitLink(page);

  await expect(page.getByText("Catálogo científico · Versión académica 1")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("sha256");
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  await expect(care(page)).toBeVisible();
});

for (const id of ["no-evaluable-claims", "all-insufficient"]) {
  submissionTest(`gives a long transcript a wide, scrollable reading area in the ${id} result`, async ({ page }) => {
    const content = Array.from({ length: 40 }, (_, i) => `Oración sintética número ${i + 1} sobre una receta de cocina.`).join("\n");
    await page.route(analyzeEndpoint, (route) => route.fulfill({ json: audiovisualResult(id, content) }));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/verificar");
    await submitReel(page);

    const disclosure = page.locator(transcriptSelector);
    await disclosure.getByText(transcriptTitle, { exact: true }).click();
    const region = disclosure.getByRole("region", { name: "Texto de la transcripción" });
    await expect(region).toBeVisible();
    // The zero-claim panel previously confined it to the column beside the illustration.
    expect((await disclosure.boundingBox())!.width).toBeGreaterThan(900);
    const size = await region.evaluate((el) => ({ visible: el.clientHeight, total: el.scrollHeight }));
    expect(size.visible).toBeLessThanOrEqual(480);
    expect(size.total).toBeGreaterThan(size.visible);
    expect(await region.locator(".transcript-content").textContent()).toBe(content);
    const copy = disclosure.getByRole("button", { name: "Copiar transcripción" });
    expect((await copy.boundingBox())!.y).toBeLessThan((await region.boundingBox())!.y);
    await copy.focus();
    await page.keyboard.press("Tab");
    await expect(region).toBeFocused();
    await expect(care(page)).toBeVisible();
    await expectNoAxeViolations(page);
    await page.setViewportSize({ width: 320, height: 720 });
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);
  });
}

test("the academic presentation shows the form but cannot submit anything", async ({ page }) => {
  test.skip(!ACADEMIC_PRESENTATION, "Only the academic presentation disables submission.");
  const posts: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET") posts.push(request.url()); });
  await page.goto("/verificar");
  await expect(page.getByRole("heading", { name: "La verificación automática no está disponible" })).toBeVisible();
  const button = page.getByRole("button", { name: "Verificación no disponible" });
  await expect(button).toBeDisabled();
  await expect(button).toHaveAccessibleDescription(/El envío está desactivado/);
  const input = page.getByLabel("Pega el enlace del video");
  await input.fill("https://www.tiktok.com/@demo/video/1");
  await input.press("Enter");
  await page.locator("form.desk-form").dispatchEvent("submit");
  await expect(page).toHaveURL("/verificar");
  await expect(page.locator(".state-panel")).toHaveCount(0);
  expect(posts).toEqual([]);
  await page.getByRole("link", { name: "casos preparados" }).click();
  await expect(page).toHaveURL("/casos");
});
