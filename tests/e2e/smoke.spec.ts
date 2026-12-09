import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { formatPercent } from "../../src/components/results/status";
import { browserResult } from "../fixtures/analysis/browser-results";

const routes = [
  { path: "/", title: "VerificaMente", heading: /Que lo veas en redes/ },
  { path: "/verificar", title: "Verificar — VerificaMente", heading: /Revisa lo que viste/ },
  { path: "/aprender", title: "Aprender — VerificaMente", heading: /Lecturas breves/ },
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
  for (const [name, path] of [["Verificar", "/verificar"], ["Aprender", "/aprender"], ["Orientación", "/orientacion"]] as const) {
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
  await menu.getByRole("link", { name: "Aprender" }).click();
  await expect(page).toHaveURL("/aprender");
  await expect(menu).toBeHidden();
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

test("production verification assets exclude the server catalog, fixture data and provider code", async () => {
  const catalog: typeof import("../../src/data/evidence/catalog.json") =
    JSON.parse(await readFile("src/data/evidence/catalog.json", "utf8"));
  const entries = await readdir(".next/static", { recursive: true, withFileTypes: true });
  const files = entries.filter((file) => file.isFile() && /\.(?:js|css|map)$/.test(file.name));
  const assets = await Promise.all(files.map((file) => readFile(join(file.parentPath, file.name), "utf8")));
  expect(assets.some((asset) => asset.includes("/api/analyze"))).toBe(true);
  const prerender = await readFile(".next/server/app/verificar.html", "utf8");
  const privateMarkers = [
    ...catalog.criteria.map(({ id }) => id),
    "generativelanguage.googleapis.com", "GEMINI_API_KEY", "gemini-3.5-flash-lite",
    "limitExceeded", "controlledAnalysisAuthorized", "synthetic-nonclinical", "synthetic-library-example", "synthetic-blue-shelf",
    "browser-synthetic-library", "Contenido ilustrativo para revisar el dise",
  ];
  expect(privateMarkers.filter((marker) => [prerender, ...assets].some((asset) => asset.includes(marker)))).toEqual([]);
});

test.describe("verification flow", () => {
  test("invalid link shows a focused error summary and keeps the input", async ({ page }) => {
    await page.goto("/verificar");
    const field = page.getByLabel("Pega el enlace del video");
    await field.fill("https://vm.tiktok.com/ZM123/");
    await page.getByRole("button", { name: "Analizar contenido" }).click();
    await expect(page.getByText("Revisa un dato antes de continuar")).toBeVisible();
    await expect(page.locator(".error-summary")).toBeFocused();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveValue("https://vm.tiktok.com/ZM123/");
    await expectNoAxeViolations(page);
  });

  test("shared validation rejects embedded credentials and oversized text", async ({ page }) => {
    await page.goto("/verificar");
    const submit = page.getByRole("button", { name: "Analizar contenido" });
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
    await expect(page.getByText(`Catálogo de criterios ${result.evidenceVersion}`)).toBeVisible();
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
        status: "error", code: "PROVIDER_ERROR", message: "No pudimos completar el análisis. Intenta de nuevo.",
      } });
    });
    await page.goto("/verificar");
    await submitLink(page);
    await expect(page.locator(".state-panel")).toBeFocused();
    await expect(page.getByText(/El servicio de análisis no está disponible/)).toBeVisible();
    await page.getByRole("button", { name: "Intentar de nuevo" }).click();
    await expect(page.getByText(/Intenta de nuevo. Tu contenido sigue/)).toBeVisible();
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
      await page.getByRole("button", { name: "Analizar contenido" }).click();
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
    await page.getByRole("button", { name: "Analizar contenido" }).click();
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
    await expect(page.getByText("Los escenarios académicos muestran resultados precalculados, sin análisis en vivo.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Ejemplo de/ })).toHaveCount(0);
    await expect(page.locator("article.claim")).toHaveCount(0);
    await page.getByRole("radio", { name: "WhatsApp" }).check();
    await page.getByRole("textbox").fill(token);
    const responsePromise = page.waitForResponse((response) => response.url().endsWith("/api/analyze"));
    await page.getByRole("button", { name: "Analizar contenido" }).click();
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

test("academic scenario previews and real results are keyboard accessible", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const external: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== "http://127.0.0.1:3100") external.push(request.url());
  });
  const gate = Promise.withResolvers<void>();
  await page.route(analyzeEndpoint, async (route) => {
    const response = await route.fetch();
    await gate.promise;
    await route.fulfill({ response });
  });
  await page.goto("/verificar");
  const selector = page.locator("summary").filter({ hasText: "Guion académico de TikTok" });
  await selector.focus();
  await expect(selector).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  const academicInventory: typeof import("../../src/data/examples/academic.json") =
    JSON.parse(await readFile("src/data/examples/academic.json", "utf8"));
  for (const fixture of academicInventory.examples) {
    const name = { tiktok: "TikTok", instagram: "Instagram", whatsapp: "WhatsApp" }[fixture.platform as "tiktok" | "instagram" | "whatsapp"];
    const disclosure = page.locator("summary").filter({ hasText: `de ${name}` });
    if (fixture.platform !== "tiktok") await disclosure.click();
    const quote = disclosure.locator("..").locator("figure");
    await expect(quote.locator("blockquote")).toHaveJSProperty("textContent", fixture.content);
    await expect(quote.locator("[aria-hidden=true]")).toHaveText("“");
    await expect(quote.locator("figcaption")).toContainText("para la demostración");
    await expect(quote).toHaveCSS("border-inline-start-width", "3px");
  }
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  await selector.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Ver resultado de TikTok" })).toBeFocused();
  const submitted = page.waitForRequest(analyzeEndpoint);
  await page.keyboard.press("Enter");
  expect((await submitted).postDataJSON()).toEqual({ platform: "tiktok", inputType: "example", exampleId: "academic-tiktok" });
  try {
    await expect(page.getByRole("status")).toHaveText("Abriendo el ejemplo…");
    await expect(page.locator(".lens-anim .frag").first()).toHaveCSS("animation-name", "none");
  } finally {
    gate.resolve();
  }
  await expect(page.getByText("Ejemplo académico precalculado · Sin revisión profesional")).toBeVisible();
  await expect(page.locator("h1")).toBeFocused();
  await expect(page.getByText("Síntomas y características").first()).toBeVisible();
  await expect(page.getByText("Publicado 2026-09-15").first()).toBeVisible();
  const claimLink = page.getByRole("link", { name: "Afirmación 1" }).first();
  await claimLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#afirmacion-1$/);
  await expect(page.locator("#afirmacion-1")).toBeInViewport();
  const source = page.getByRole("link", { name: /Abrir fuente.*Trastornos de ansiedad/ }).first();
  await expect(source).toHaveAttribute("href", /^https:\/\/www\.who\.int\//);
  await expect(source).toHaveAttribute("rel", "noopener noreferrer");
  expect(external).toEqual([]);
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
});
