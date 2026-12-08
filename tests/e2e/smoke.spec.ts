import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

  test("an example shows the labelled illustrative result shell, which resets cleanly", async ({ page }) => {
    await page.goto("/verificar");
    await page.getByRole("button", { name: /Ejemplo de TikTok/ }).click();
    const heading = page.getByRole("heading", { level: 1, name: "Lo que encontramos en este contenido" });
    await expect(heading).toBeFocused();
    await expect(page.getByText(/Contenido ilustrativo para revisar el diseño/)).toBeVisible();
    await expect(page.getByText("Cobertura: 80 %", { exact: true })).toBeVisible();
    await expect(page.locator("article.claim")).toHaveCount(5);
    await page.getByText("Ver el resumen como tabla").click();
    await expect(page.getByRole("table")).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "Analizar otro contenido" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: /Revisa lo que viste/ })).toBeFocused();
    await expect(page.getByLabel("Pega el enlace del video")).toHaveValue("");
  });

  test("all-insufficient and no-claims examples are distinct from a 0 % result", async ({ page }) => {
    await page.goto("/verificar");
    await page.getByRole("button", { name: /Ejemplo de Instagram/ }).click();
    await expect(page.locator(".big-figure")).toHaveText("N/D");
    await expect(page.getByText("Cobertura: 0 %", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Analizar otro contenido" }).first().click();
    await page.getByRole("button", { name: /Ejemplo de WhatsApp/ }).click();
    await expect(page.getByRole("heading", { name: /No encontramos afirmaciones verificables/ })).toBeVisible();
    await expect(page.getByText("Porcentaje sin respaldo: N/D · Cobertura: N/D")).toBeVisible();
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
    await page.goto("/verificar");
    await page.getByRole("button", { name: /Ejemplo de TikTok/ }).click();
    await expect(page.locator("article.claim")).toHaveCount(5);
    await expectNoHorizontalOverflow(page);
  });

  test("makes no network request to third parties", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      if (!request.url().startsWith("http://127.0.0.1:3100")) external.push(request.url());
    });
    await page.goto("/verificar");
    await page.getByLabel("Pega el enlace del video").fill("https://www.tiktok.com/@cuenta/video/123");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /Ejemplo de TikTok/ }).click();
    await expect(page.locator("article.claim")).toHaveCount(5);
    expect(external).toEqual([]);
  });
});
