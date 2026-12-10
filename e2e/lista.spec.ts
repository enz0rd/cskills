import { test, expect } from "@playwright/test";
import { cartoes, esperado, href, indice, semRolagemHorizontal, textoContagem, titulos } from "./util.ts";

// The list at /pt and /en, the language routes (spec F8) and /api/catalog. Runs on desktop
// and at 320 px (config).
test.describe("Lista e idiomas", () => {
  test("LIST-01 F1 primeiro lote de até 60, na visão padrão (nota ≥ 1)", async ({ page, request }) => {
    const e = esperado(await indice(request));
    await page.goto("/pt");
    await expect(cartoes(page)).toHaveCount(Math.min(60, e.itens.length));
  });

  test("LIST-02 F1.3/F3.5 total no topo e itens de nota 0 ocultos", async ({ page, request }) => {
    const e = esperado(await indice(request));
    await page.goto("/pt");
    await expect(page.getByRole("status").first()).toHaveText(textoContagem(e.itens.length));
    if (e.ocultosZero) await expect(page.getByText(new RegExp(`^${e.ocultosZero} ite(m|ns) com nota 0 oculto`))).toBeVisible();
  });

  test("LIST-03 F1.2 ordem padrão: nota maior primeiro, empate pelo nome", async ({ page, request }) => {
    const e = esperado(await indice(request));
    await page.goto("/pt");
    const nomes = (await titulos(page).allTextContents()).map((s) => s.trim());
    expect(nomes).toEqual(e.itens.slice(0, 60).map((i) => i.titulo));
  });

  test("LIST-04 F5.2 links externos do detalhe abrem em nova aba com rel noopener noreferrer", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.homepage)!;
    await page.goto(href(i));
    const links = page.locator('main a[href^="http"]');
    expect(await links.count()).toBeGreaterThan(0);
    const ruins = await links.evaluateAll((as: HTMLAnchorElement[]) =>
      as.filter((a) => a.getAttribute("target") !== "_blank" || !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.href),
    );
    expect(ruins).toEqual([]);
  });

  test("LIST-05 F3.1 item sem categoria aparece como \"Sem categoria\"", async ({ page, request }) => {
    const c = await indice(request);
    const n = esperado(c, "categoria=sem-categoria").itens.length;
    test.skip(n === 0, "índice atual não tem item sem categoria com nota ≥ 1");
    await page.goto("/pt?categoria=sem-categoria");
    await expect(cartoes(page).filter({ hasText: "Sem categoria" })).toHaveCount(Math.min(60, n));
  });

  test("LIST-06 tela pequena: sem rolagem horizontal (pt e en)", async ({ page }) => {
    for (const url of ["/pt", "/en", "/pt/metodologia", "/en/sobre"]) {
      await page.goto(url);
      expect(await semRolagemHorizontal(page), url).toBe(true);
    }
  });

  test("LIST-07 teclado: Tab leva ao primeiro link (Pular para o conteúdo) com foco visível", async ({ page }) => {
    await page.goto("/pt");
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveText("Pular para o conteúdo");
    await expect(focused).toHaveAttribute("href", "#conteudo");
    const visivel = await focused.evaluate((el) => {
      const s = getComputedStyle(el);
      return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
    });
    expect(visivel).toBe(true);
  });

  test("LIST-08 visita não chama o GitHub (spec 6, limites)", async ({ page }) => {
    const github: string[] = [];
    page.on("request", (r) => {
      if (/github(usercontent)?\.com/.test(new URL(r.url()).hostname)) github.push(r.url());
    });
    await page.goto("/pt");
    await page.waitForLoadState("networkidle");
    expect(github).toEqual([]);
  });

  test("LIST-09 F8.6 lang e hreflang em pt e en", async ({ page }) => {
    await page.goto("/pt/sobre");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/sobre$/);
    await page.goto("/en/sobre");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute("href", /\/pt\/sobre$/);
  });

  test("LIST-10 F4.1 rota inexistente devolve 404 nos dois idiomas", async ({ page }) => {
    expect((await page.goto("/pt/plugin/nao-existe/nada"))?.status()).toBe(404);
    expect((await page.goto("/en/qualquer/coisa"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  });
});

test.describe("F8.2 redirecionamento sem prefixo", () => {
  test.describe("navegador em português", () => {
    test.use({ locale: "pt-BR" });
    test("I18N-01 / vai para /pt, mantendo a busca", async ({ page }) => {
      await page.goto("/?q=figma");
      await expect(page).toHaveURL(/\/pt\?q=figma$/);
    });
  });
  test.describe("navegador em inglês", () => {
    test.use({ locale: "en-US" });
    test("I18N-02 / vai para /en; o idioma salvo (NEXT_LOCALE) vence o navegador", async ({ page, context, baseURL }) => {
      await page.goto("/sobre");
      await expect(page).toHaveURL(/\/en\/sobre$/);
      await context.addCookies([{ name: "NEXT_LOCALE", value: "pt", url: baseURL! }]);
      await page.goto("/metodologia");
      await expect(page).toHaveURL(/\/pt\/metodologia$/);
    });
  });
});

test.describe("QA B6/B7", () => {
  test("B6 busca cujos achados são só nota 0 não diz 'Nada encontrado' e oferece mostrar", async ({ page }) => {
    await page.goto("/pt?q=teamcity-cli");
    await expect(page.getByRole("heading", { name: /Nenhum item com nota 1 ou mais/ })).toBeVisible();
    await expect(page.getByText("Nada encontrado")).toHaveCount(0);
    await page.getByRole("button", { name: /Mostrar \d+ item/ }).click();
    await expect(page).toHaveURL(/notaMin=0/);
    await expect(page.locator("#lista h2 a").first()).toHaveText(/teamcity-cli/);
  });

  test("B7 cabeçalho Link não traz hreflang (o HTML é o único sinal)", async ({ request }) => {
    const r = await request.get("/pt/sobre");
    expect(r.headers()["link"] ?? "").not.toMatch(/hreflang/i);
    expect(await r.text()).toMatch(/hrefLang="x-default" href="https:\/\/[^"]+\/en\/sobre"/);
  });
});
