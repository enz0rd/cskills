import { test, expect } from "@playwright/test";
import { gzipSync } from "node:zlib";
import { abrirLista, cartoes, href, indice, titulos, type Item } from "./util.ts";

// QA cases for spec v2 that check the screen against the spec's own rules, not against the
// app's filtrar() (see qa/plano.md, section 4). Desktop only.
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "só desktop"));

// F1.2, written out from the spec: 5..1, then 0, then not rated; ties by the shown name.
const rank = (i: Item) => (i.seguranca.nota == null ? -2 : i.seguranca.nota === 0 ? -1 : i.seguranca.nota);
const col = new Intl.Collator("pt-BR", { sensitivity: "base" });
const ordemSpec = (a: Item, b: Item) => rank(b) - rank(a) || col.compare(a.titulo, b.titulo);

test("LIST-11 F1.2 ordem padrão conferida pela regra da spec (sem usar filtrar)", async ({ page, request }) => {
  const c = await indice(request);
  // Default view: score ≥ 1 plus not rated (F3.2).
  const visiveis = c.itens.filter((i) => i.seguranca.nota == null || i.seguranca.nota >= 1).sort(ordemSpec);
  await abrirLista(page, "/pt");
  await expect(titulos(page)).toHaveText(visiveis.slice(0, 60).map((i) => i.titulo));
});

test("F3-06 F1.2/F3.5 com notaMin=0: 5..1, depois 0, depois Não avaliado", async ({ page, request }) => {
  const c = await indice(request);
  const todos = [...c.itens].sort(ordemSpec);
  await abrirLista(page, "/pt?notaMin=0");
  let mais = page.getByRole("button", { name: /^Mostrar mais/ });
  while (await mais.isVisible()) {
    await mais.click();
    mais = page.getByRole("button", { name: /^Mostrar mais/ });
  }
  await expect(cartoes(page)).toHaveCount(todos.length);
  await expect(titulos(page)).toHaveText(todos.map((i) => i.titulo));
});

test("F4-07 F4.5 nota 1 ou 2: aviso acima de Como instalar", async ({ page, request }) => {
  const i = (await indice(request)).itens.find((x) => x.seguranca.nota === 1 || x.seguranca.nota === 2);
  test.skip(!i, "nenhum item com nota 1 ou 2");
  await page.goto(href(i!));
  const aviso = page.getByRole("note").filter({ hasText: "Encontramos sinais de risco; leia os motivos antes de instalar." });
  await expect(aviso).toBeVisible();
  const y = (await aviso.boundingBox())!.y;
  expect(y).toBeLessThan((await page.getByRole("heading", { name: "Como instalar" }).boundingBox())!.y);
});

test("F4-08 F4.1 rota de skill inexistente dá 404 com link para a lista (pt e en)", async ({ page }) => {
  for (const [l, h1, volta] of [["pt", "Página não encontrada", "/pt"], ["en", "Page not found", "/en"]]) {
    expect((await page.goto(`/${l}/skill/dono-x/repo-y/nome-z`))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.locator("main a").filter({ hasText: /todos os itens|all items/i }).first()).toHaveAttribute("href", volta);
  }
});

test("F7-04 F7.3 motivos com arquivo:linha abrem o arquivo no commit analisado (#L<n>)", async ({ page, request }) => {
  const i = (await indice(request)).itens.find((x) => x.caminho && x.seguranca.commit && x.seguranca.motivos.some((m) => m.arquivo && m.linha))!;
  const m = i.seguranca.motivos.find((x) => x.arquivo && x.linha)!;
  await page.goto(href(i));
  const link = page.getByRole("region", { name: "Segurança" }).getByRole("link", { name: new RegExp(`${m.arquivo}:${m.linha}`) }).first();
  await expect(link).toHaveAttribute("href", `https://github.com/${i.repositorio}/blob/${i.seguranca.commit}/${i.caminho}/${m.arquivo}#L${m.linha}`);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  // A file-level reason (no line) shows no ":undefined".
  await expect(page.locator("main")).not.toContainText("undefined");
});

test("F8-04 F8.3 seletor mantém todos os filtros da lista e a mesma página no detalhe, Metodologia e 404", async ({ page, request }) => {
  const qs = "?q=api&categoria=security&notaMin=0&semNota=0&tipo=plugin&fonte=oficial&ordem=nome";
  await abrirLista(page, `/pt${qs}`);
  await page.getByRole("link", { name: "English" }).click();
  await page.waitForURL(/\/en\?/);
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(`/en${qs}`);
  const i = (await indice(request)).itens[0];
  for (const p of [href(i), "/pt/metodologia", "/pt/sobre", "/pt/plugin/x/nao-existe"]) {
    await page.goto(p);
    await expect(page.getByRole("link", { name: "English" })).toHaveAttribute("href", p.replace(/^\/pt/, "/en"));
  }
});

test("I18N-03 F8.2 Accept-Language: qualquer pt vai para /pt; outro idioma vai para /en; caminho e busca mantidos", async ({ request }) => {
  const casos: [string, string][] = [["pt-PT", "pt"], ["pt-BR,en;q=0.5", "pt"], ["pt", "pt"], ["fr-FR", "en"], ["", "en"]];
  for (const [al, l] of casos) {
    const r = await request.get("/plugin/a/b?q=x&notaMin=0", { headers: { "Accept-Language": al }, maxRedirects: 0 });
    expect(r.status(), al).toBe(307);
    const u = new URL(r.headers()["location"], "http://x");
    expect(u.pathname + u.search, al).toBe(`/${l}/plugin/a/b?q=x&notaMin=0`);
  }
});

test("NF-02 §6/D4 índice do navegador ≤ 300 KB comprimido", async ({ request }) => {
  const corpo = await (await request.get("/api/catalog")).body();
  expect(gzipSync(corpo).length).toBeLessThanOrEqual(300 * 1024);
});

// Objetivo 6 / F6: the 6 h lag is from the indexer run to the site, which a local build with
// CSKILLS_SCAN=0 cannot show (it reuses an old index). Runs only after a fresh scan:
// E2E_INDICE_FRESCO=1 npx playwright test
test("API-09 objetivo 6: índice gerado há no máximo 6 h (só com E2E_INDICE_FRESCO=1)", async ({ request }) => {
  test.skip(!process.env.E2E_INDICE_FRESCO, "rodar logo depois de npm run scan, com E2E_INDICE_FRESCO=1");
  const { geradoEm } = await indice(request);
  expect(Date.now() - Date.parse(geradoEm!)).toBeLessThanOrEqual(6 * 3600_000);
});
