import { expect, test } from "@playwright/test";

test("serves the Spanish foundation screen in a production build", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("VerificaMente");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("main").getByRole("heading", { level: 1, name: "VerificaMente" })).toBeVisible();
});
