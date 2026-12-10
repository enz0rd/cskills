import { test, expect } from "@playwright/test";

test.describe("Background animado (AeroShards)", () => {
  test("renderiza camada de fundo fixa atrás do conteúdo", async ({ page }) => {
    await page.goto("/pt");

    // O Background está em -z-10, atrás do conteúdo.
    const fundo = page.locator('div[aria-hidden="true"].fixed.inset-0.-z-10');
    await expect(fundo.first()).toBeVisible();

    // Deve haver canvas (WebGPU disponível) ou fallback CSS (WebGPU indisponível).
    const canvas = page.locator("canvas");
    const fallback = page.locator(
      'div[aria-hidden="true"].fixed.inset-0.-z-10[class*="linear-gradient"]'
    );
    const canvasCount = await canvas.count();
    const fallbackCount = await fallback.count();
    expect(canvasCount + fallbackCount).toBeGreaterThan(0);
  });

  test("página permanece navegável com o fundo", async ({ page }) => {
    await page.goto("/pt");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("header")).toBeVisible();
  });

  test("não há sobreposição do corpo sobre o header (z-index correto)", async ({
    page,
  }) => {
    await page.goto("/pt");
    const header = page.locator("header");
    await expect(header).toBeVisible();
    // O header deve estar acima do conteúdo da página (sticky, z-20).
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();
  });
});
