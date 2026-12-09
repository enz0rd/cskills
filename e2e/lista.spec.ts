import { test, expect } from "@playwright/test";

// What exists today: the minimal list at / (one <li> per plugin) and /api/catalog.
const total = async (request: import("@playwright/test").APIRequestContext) =>
  (await (await request.get("/api/catalog")).json()) as { total: number; itens: { titulo: string; categoria: string | null }[] };

test.describe("Lista em / (o que já existe)", () => {
  test("LIST-01 F1 mostra um item por plugin do índice", async ({ page, request }) => {
    const c = await total(request);
    await page.goto("/");
    await expect(page.locator("main li")).toHaveCount(c.total);
  });

  test("LIST-02 F1.3 total no topo (\"<N> plugins\")", async ({ page, request }) => {
    const c = await total(request);
    await page.goto("/");
    await expect(page.getByText(new RegExp(`^${c.total} plugins`))).toBeVisible();
  });

  test("LIST-03 F1.2 ordem alfabética pelo nome que a pessoa vê", async ({ page }) => {
    await page.goto("/");
    const nomes = (await page.locator("main li > a").allTextContents()).map((s) => s.trim());
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });

  test("LIST-04 F5.2 links externos abrem em nova aba com rel noopener noreferrer", async ({ page }) => {
    await page.goto("/");
    const links = page.locator('main a[href^="http"]');
    expect(await links.count()).toBeGreaterThan(0);
    const ruins = await links.evaluateAll((as: HTMLAnchorElement[]) =>
      as.filter((a) => a.getAttribute("target") !== "_blank" || !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.href),
    );
    expect(ruins).toEqual([]);
  });

  test("LIST-05 F3.3 item sem categoria aparece como \"Sem categoria\"", async ({ page, request }) => {
    const semCat = (await total(request)).itens.filter((i) => !i.categoria).length;
    test.skip(semCat === 0, "índice atual não tem item sem categoria");
    await page.goto("/");
    await expect(page.locator("main li").filter({ hasText: "Sem categoria" })).toHaveCount(semCat);
  });

  test("LIST-06 tela pequena: sem rolagem horizontal", async ({ page }) => {
    await page.goto("/");
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });

  test("LIST-07 teclado: Tab leva ao primeiro link com foco visível", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("href", /^https:\/\//);
    const visivel = await focused.evaluate((el) => {
      const s = getComputedStyle(el);
      return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
    });
    expect(visivel).toBe(true);
  });

  test("LIST-08 visita não chama o GitHub (spec 6, limites)", async ({ page }) => {
    const github: string[] = [];
    page.on("request", (r) => { if (/github(usercontent)?\.com/.test(new URL(r.url()).hostname)) github.push(r.url()); });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(github).toEqual([]);
  });

  test("LIST-09 página em português (lang pt-BR)", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  });

  test("LIST-10 F4.1 rota inexistente devolve 404", async ({ page }) => {
    const res = await page.goto("/plugin/nao-existe/nada");
    expect(res?.status()).toBe(404);
  });
});
