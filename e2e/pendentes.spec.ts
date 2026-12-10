import { test, expect, type Page } from "@playwright/test";
import { PESOS, RUBRICA_VERSAO } from "../src/lib/seguranca/rubrica.ts";
import { textoMotivo } from "../src/lib/ui/nota.ts";
import {
  abrirLista,
  busca,
  buscar,
  cartoes,
  contagem,
  esperado,
  href,
  indice,
  semRolagemHorizontal,
  textoContagem,
  titulos,
  type Item,
} from "./util.ts";

// The interface cases from qa/plano.md, updated for spec v2 (scores, filters, /pt and /en,
// skill route, Metodologia). Desktop project only (config); the 320 px cases set their own
// viewport. Expected lists come from the app's filtrar() and search (e2e/util.ts).

const focoVisivel = (page: Page) =>
  page.locator(":focus").evaluate((el) => {
    const s = getComputedStyle(el);
    const card = el.closest("article");
    const c = card && getComputedStyle(card);
    const contorno = (x: CSSStyleDeclaration) => x.outlineStyle !== "none" && parseFloat(x.outlineWidth) > 0;
    return contorno(s) || s.boxShadow !== "none" || Boolean(c && contorno(c));
  });

const titulosDe = (itens: Item[]) => itens.slice(0, 60).map((i) => i.titulo);

test.describe("Interface", () => {
  test("F1-01 F1.1 cartão: nome, tipo, descrição em 2 linhas, categoria, nota, fonte e repositório", async ({ page, request }) => {
    const primeiro = esperado(await indice(request)).itens[0];
    await page.goto("/pt");
    const card = cartoes(page).first();
    await expect(card.getByRole("heading", { level: 2 })).toHaveText(primeiro.titulo);
    await expect(card).toContainText(primeiro.tipo === "plugin" ? "Plugin" : "Skill", { ignoreCase: true });
    const desc = card.getByText(primeiro.descricao, { exact: true });
    expect(await desc.evaluate((el) => getComputedStyle(el).webkitLineClamp)).toBe("2");
    await expect(card).toContainText(`Nota de segurança: ${primeiro.seguranca.nota}/5`);
    await expect(card).toContainText(primeiro.repositorio);
    await expect(card).toContainText(/Oficial|Curada|Descoberta/);
  });

  test("F1-04 F1.4 lotes de 60 com Mostrar mais; total continua correto", async ({ page, request }) => {
    const n = esperado(await indice(request)).itens.length;
    test.skip(n <= 60, "menos de 60 itens na visão padrão");
    await abrirLista(page);
    await expect(cartoes(page)).toHaveCount(60);
    await expect(contagem(page)).toHaveText(textoContagem(n));
    const mais = page.getByRole("button", { name: /^Mostrar mais/ });
    await expect(mais).toHaveText(`Mostrar mais (${n - 60} restantes)`);
    await mais.click();
    await expect(cartoes(page)).toHaveCount(Math.min(120, n));
    await expect(titulos(page).nth(60)).toBeFocused();
    await expect(contagem(page)).toHaveText(textoContagem(n));
  });

  // Timing under parallel workers is noisy (QA 2026-12-10: 1 failure in a full run, 3/3 alone).
  // Two retries keep the 100 ms bar; a real slowdown fails all three.
  test.describe(() => {
  test.describe.configure({ retries: 2 });
  test("F2-01 F2.1 busca filtra em até 100 ms sem ir ao servidor", async ({ page }) => {
    await abrirLista(page, "/pt?notaMin=0");
    await page.waitForLoadState("networkidle");
    const pedidos: string[] = [];
    // Next.js prefetches links to other pages (?_rsc=) that scroll into view when the list
    // shrinks (seen 2026-12-10: /pt/sobre, /pt/metodologia in the footer). That is navigation,
    // not search. Any request for the list page itself still fails the test.
    const lista = new URL(page.url()).pathname;
    page.on("request", (r) => {
      const u = new URL(r.url());
      // Also static JS chunks of those prefetched pages (code, not data; its chunk split moved with the logo/footer changes).
      if (u.pathname.startsWith("/_next/static/")) return;
      if (!(u.searchParams.has("_rsc") && u.pathname !== lista)) pedidos.push(r.url());
    });
    await busca(page).focus();
    await page.evaluate(() => {
      const w = window as unknown as { tecla: number; mudou: number };
      document.addEventListener("keyup", () => (w.tecla = performance.now()));
      new MutationObserver(() => (w.mudou = performance.now())).observe(document.querySelector("#conteudo")!, { childList: true, subtree: true, characterData: true });
    });
    await page.keyboard.type("figma");
    await expect(titulos(page).first()).toHaveText(/figma/i);
    const ms = await page.evaluate(() => {
      const w = window as unknown as { tecla: number; mudou: number };
      return w.mudou - w.tecla;
    });
    expect(ms).toBeLessThanOrEqual(100);
    expect(pedidos).toEqual([]);
  });
  });

  test("F2-02 F2.2 busca considera autor, skills, categoria (pt e en); nome pesa mais", async ({ page, request }) => {
    const c = await indice(request);
    await abrirLista(page, "/pt?notaMin=0");
    const autor = c.itens.find((i) => i.autor)!.autor!;
    const skill = c.itens.find((i) => i.skills.length)!.skills.at(-1)!;
    for (const termo of [autor, skill, "matemática", "security", "figma"]) {
      await buscar(page, termo);
      const e = esperado(c, `notaMin=0&q=${encodeURIComponent(termo)}`).itens;
      expect(e.length, termo).toBeGreaterThan(0);
      await expect(titulos(page), termo).toHaveText(titulosDe(e));
    }
    await expect(titulos(page).first()).toHaveText(/figma/i);
  });

  test("F2-03 F2.3 tolera erro de digitação (figam acha figma)", async ({ page }) => {
    await abrirLista(page, "/pt?notaMin=0");
    await buscar(page, "figam");
    await expect(titulos(page).first()).toHaveText(/figma/i);
  });

  test("F2-04 F2.4 prefixo (rev acha review)", async ({ page }) => {
    await abrirLista(page);
    await buscar(page, "rev");
    await expect(titulos(page).filter({ hasText: /review/i }).first()).toBeVisible();
  });

  test("F2-05 F2.5 sem resultado: mensagem e botão Limpar busca", async ({ page, request }) => {
    const n = esperado(await indice(request)).itens.length;
    await abrirLista(page);
    await buscar(page, "zzzqqq");
    await expect(page.getByRole("heading", { name: "Nada encontrado para “zzzqqq”" })).toBeVisible();
    await expect(contagem(page)).toHaveText(textoContagem(0));
    await page.getByRole("button", { name: "Limpar busca" }).click();
    await expect(contagem(page)).toHaveText(textoContagem(n));
    await expect(busca(page)).toHaveValue("");
    await expect(busca(page)).toBeFocused();
  });

  test("F2-06 F2.6 termo na URL ?q= reproduz o resultado", async ({ page, context }) => {
    await abrirLista(page);
    await buscar(page, "api");
    const primeiros = await titulos(page).allTextContents();
    const outra = await context.newPage();
    await abrirLista(outra, page.url());
    await expect(busca(outra)).toHaveValue("api");
    await expect(titulos(outra)).toHaveText(primeiros);
  });

  test("F3-01 F3.1 categorias vêm do índice com contagem", async ({ page, request }) => {
    const { total, itens } = await indice(request);
    await page.goto("/pt");
    const chips = page.getByRole("group", { name: "Filtrar por categoria" }).getByRole("button");
    await expect(chips).toHaveCount(new Set(itens.map((i) => i.categoria ?? "")).size + 1);
    await expect(chips.first()).toHaveText(`Todas${total}`);
    const textos = await chips.allTextContents();
    expect(textos.slice(1).reduce((s, t) => s + Number(t.match(/(\d+)$/)![1]), 0)).toBe(total);
    if (itens.some((i) => !i.categoria)) expect(textos.at(-1)).toMatch(/^Sem categoria\d+$/);
  });

  test("F3-02 F3.1/F3.5 categoria filtra e combina com a busca", async ({ page, request }) => {
    const c = await indice(request);
    await abrirLista(page);
    await page.getByRole("button", { name: /^Segurança/ }).click();
    await expect(page.getByRole("button", { name: /^Segurança/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?categoria=security$/);
    await expect(titulos(page)).toHaveText(titulosDe(esperado(c, "categoria=security").itens));
    await buscar(page, "api");
    await expect(titulos(page)).toHaveText(titulosDe(esperado(c, "categoria=security&q=api").itens));
    await expect(cartoes(page).filter({ hasNotText: "Segurança" })).toHaveCount(0);
  });

  test("F3-03 F3.2–F3.5 nota mínima, não avaliados, tipo, fonte e ordem; ficam na URL", async ({ page, request }) => {
    const c = await indice(request);
    await abrirLista(page);
    const sel = (nome: string) => page.getByRole("combobox", { name: nome });
    await sel("Nota mínima").selectOption("4");
    const semNota = page.getByRole("checkbox", { name: "Incluir não avaliados" });
    await semNota.click();
    await expect(semNota).not.toBeChecked();
    await sel("Tipo").selectOption("plugin");
    await sel("Fonte").selectOption("oficial");
    await sel("Ordenar por").selectOption("nome");
    await expect(page).toHaveURL(/notaMin=4/);
    const qs = new URL(page.url()).search.slice(1);
    for (const p of ["semNota=0", "tipo=plugin", "fonte=oficial", "ordem=nome"]) expect(qs).toContain(p);
    const e = esperado(c, qs).itens;
    expect(e.every((i) => (i.seguranca.nota ?? -1) >= 4 && i.tipo === "plugin")).toBe(true);
    await expect(titulos(page)).toHaveText(titulosDe(e));
    // Reload reproduces it (F2.6/E).
    await abrirLista(page, page.url());
    await expect(titulos(page)).toHaveText(titulosDe(e));
    await expect(sel("Nota mínima")).toHaveValue("4");
  });

  test("F3-05 P-15 mostrar os itens de nota 0: aparecem por último", async ({ page, request }) => {
    const c = await indice(request);
    const { ocultosZero } = esperado(c);
    test.skip(!ocultosZero, "nenhum item com nota 0");
    await abrirLista(page, "/pt?ordem=nota");
    await page.getByRole("button", { name: "mostrar", exact: true }).click();
    await expect(page).toHaveURL(/notaMin=0/);
    const e = esperado(c, "notaMin=0").itens;
    await expect(contagem(page)).toHaveText(textoContagem(e.length));
    const notas = e.map((i) => i.seguranca.nota);
    const primeiroZero = notas.indexOf(0);
    expect(notas.slice(primeiroZero).every((n) => n === 0 || n === null)).toBe(true);
  });

  test("F3-04 categoria na URL ?categoria=; Todas remove o filtro", async ({ page, request }) => {
    const n = esperado(await indice(request)).itens.length;
    await abrirLista(page);
    await page.getByRole("button", { name: /^Design/ }).click();
    await expect(page).toHaveURL(/\/pt\?categoria=design$/);
    await page.getByRole("button", { name: /^Todas/ }).click();
    await expect(page).toHaveURL(/\/pt$/);
    await expect(contagem(page)).toHaveText(textoContagem(n));
  });

  test("F4-01 F4.1 /pt/plugin/<marketplace>/<nome> abre o detalhe; 404 tem link para a lista", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.tipo === "plugin")!;
    expect((await page.goto(href(i)))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(i.titulo);
    expect((await page.goto(`/pt/plugin/${i.marketplace!.nome}/nao-existe-mesmo`))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver todos os itens" })).toHaveAttribute("href", "/pt");
  });

  test("F4-02 F4.2 detalhe mostra os campos, a data da análise e a da leitura", async ({ page, request }) => {
    const { itens, lidoEm } = await indice(request);
    const i = itens.find((x) => x.skills.length && x.autor && x.categoria && x.seguranca.analisadoEm)!;
    await page.goto(href(i));
    const main = page.locator("main");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(i.titulo);
    for (const t of [i.descricao, i.autor!, i.marketplace!.nome, i.repositorio, i.caminho || "(raiz)"]) await expect(main).toContainText(t);
    for (const s of i.skills) await expect(page.getByRole("listitem").filter({ hasText: new RegExp(`^${s}$`) })).toHaveCount(1);
    // Analysis and read can share a timestamp, so each label is checked with its time.
    await expect(main.getByRole("definition").filter({ has: page.locator(`time[datetime="${lidoEm}"]`) }).last()).toBeVisible();
    await expect(main.locator("dt", { hasText: "Lido em" })).toBeVisible();
    await expect(main.locator("dt", { hasText: "Analisado em" })).toBeVisible();
    await expect(main.locator(`time[datetime="${i.seguranca.analisadoEm}"]`).first()).toBeVisible();
  });

  test("F4-03 F4.3 plugin: os 2 comandos com botão Copiar", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.tipo === "plugin")!;
    await page.goto(href(i));
    await expect(page.locator("main pre code")).toHaveText(i.instalar);
    for (const cmd of i.instalar) await expect(page.getByRole("button", { name: `Copiar comando: ${cmd}` })).toBeVisible();
  });

  test("F4-04 F4.4 Copiar põe o texto exato e mostra Copiado por 2 s; Enter e Espaço", async ({ page, context, request }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const i = (await indice(request)).itens.find((x) => x.tipo === "plugin")!;
    await page.goto(href(i));
    const ler = () => page.evaluate(() => navigator.clipboard.readText());
    const [cmd1, cmd2] = i.instalar;
    const b1 = page.getByRole("button", { name: `Copiar comando: ${cmd1}` });
    const b2 = page.getByRole("button", { name: `Copiar comando: ${cmd2}` });
    await b1.click();
    expect(await ler()).toBe(cmd1);
    await expect(b1).toHaveText("Copiado ✓");
    await expect(b1).toHaveText("Copiar", { timeout: 3000 });
    await b2.focus();
    await page.keyboard.press("Enter");
    expect(await ler()).toBe(cmd2);
    await page.evaluate(() => navigator.clipboard.writeText(""));
    await b1.focus();
    await page.keyboard.press("Space");
    await expect(b1).toHaveText("Copiado ✓");
    expect(await ler()).toBe(cmd1);
  });

  test("F4-05 F4.5 não há botão Instalar", async ({ page, request }) => {
    await page.goto(href((await indice(request)).itens[0]));
    await expect(page.getByRole("button", { name: /^instalar/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^instalar/i })).toHaveCount(0);
  });

  test("F4-06 F4.1/F4.3 skill solta: /pt/skill/<dono>/<repo>/<nome>, comando git e pasta na origem", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.tipo === "skill");
    test.skip(!i, "índice atual não tem skill solta");
    const [dono, repo] = i!.repositorio.split("/");
    expect(href(i!)).toBe(`/pt/skill/${dono}/${repo}/${i!.nome}`);
    expect((await page.goto(href(i!)))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(i!.titulo);
    await expect(page.locator("main pre code")).toHaveText(i!.instalar);
    await expect(page.getByRole("link", { name: /^Ver a pasta da skill na origem/ })).toHaveAttribute("href", i!.origem.url!);
    expect((await page.goto(`/pt/skill/${dono}/${repo}/nao-existe-mesmo`))?.status()).toBe(404);
  });

  test("F5-01 F5.1 Ver origem no commit analisado, Ver no ramo principal e Site", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.homepage && x.seguranca.commit)!;
    await page.goto(href(i));
    const pasta = i.caminho ? `/${i.caminho}` : "";
    const links = {
      "Ver origem": `https://github.com/${i.repositorio}/tree/${i.seguranca.commit}${pasta}`,
      "Ver no ramo principal": `https://github.com/${i.repositorio}/tree/HEAD${pasta}`,
      Site: i.homepage!,
    };
    for (const [nome, url] of Object.entries(links)) {
      const l = page.getByRole("link", { name: new RegExp(`^${nome}`) });
      await expect(l).toHaveAttribute("href", url);
      await expect(l).toHaveAttribute("target", "_blank");
      await expect(l).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  test("F6-02 F6.2 rodapé com Dados atualizados em <data e hora>", async ({ page, request }) => {
    const { geradoEm, lidoEm } = await indice(request);
    await page.goto("/pt");
    const rodape = page.getByRole("contentinfo");
    await expect(rodape).toContainText(/Dados atualizados em \d{1,2} de \w+\.? de \d{4}/);
    await expect(rodape.locator("time")).toHaveAttribute("datetime", geradoEm ?? lidoEm);
    await page.goto("/en");
    await expect(page.getByRole("contentinfo")).toContainText(/Data updated [A-Z][a-z]{2} \d{1,2}, \d{4}/);
  });

  test("F7-01 F7.1/F7.3/F7.5 bloco de nota: número, rótulo, motivos com peso e arquivo, aviso e link", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.seguranca.nota !== null && x.seguranca.nota > 0 && x.seguranca.motivos.some((m) => m.arquivo && m.linha))!;
    await page.goto(href(i));
    const painel = page.getByRole("region", { name: "Segurança" });
    await expect(painel).toContainText(`${i.seguranca.nota}/5`);
    const motivos = i.seguranca.motivos.filter((m) => m.codigo !== "saude-nao-verificada");
    for (const m of motivos) await expect(painel).toContainText(textoMotivo(m.codigo, "pt"));
    const comLinha = motivos.find((m) => m.arquivo && m.linha)!;
    await expect(painel).toContainText(`${comLinha.arquivo}:${comLinha.linha}`);
    await expect(painel).toContainText(`no commit ${i.seguranca.commit!.slice(0, 7)}`);
    await expect(painel).toContainText("não garante que o item é seguro");
    await painel.getByRole("link", { name: "Como calculamos" }).click();
    await expect(page).toHaveURL(/\/pt\/metodologia$/);
  });

  test("F7-02 D11 Não avaliado: sem número, nem bom nem ruim, no cartão e no detalhe", async ({ page, request }) => {
    const c = await indice(request);
    const i = c.itens.find((x) => x.seguranca.nota === null);
    test.skip(!i, "nenhum item sem nota");
    await abrirLista(page, `/pt?q=${encodeURIComponent(i!.nome)}&notaMin=0`);
    const card = cartoes(page).filter({ has: page.getByRole("link", { name: i!.titulo, exact: true }) });
    await expect(card.locator("[data-nota]")).toHaveText("Nota de segurança: Não avaliado");
    await page.goto(href(i!));
    const painel = page.getByRole("region", { name: "Segurança" });
    await expect(painel).toHaveAttribute("data-faixa", "none");
    await expect(painel).toContainText("Não avaliado");
    await expect(painel).toContainText("não quer dizer que ele é bom nem ruim");
    await expect(painel).not.toContainText("/5");
  });

  test("F7-03 F4.5a nota 0 com portão: aviso forte no cartão e acima de Como instalar", async ({ page, request }) => {
    const i = (await indice(request)).itens.find((x) => x.seguranca.motivos.some((m) => m.tipo === "portao"));
    test.skip(!i, "nenhum item com portão");
    const portao = i!.seguranca.motivos.find((m) => m.tipo === "portao")!;
    const grave = `Sinal grave: ${textoMotivo(portao.codigo, "pt")}`;
    await abrirLista(page, `/pt?q=${encodeURIComponent(i!.nome)}&notaMin=0`);
    await expect(cartoes(page).filter({ has: page.getByRole("link", { name: i!.titulo, exact: true }) })).toContainText(grave);
    await page.goto(href(i!));
    const aviso = page.getByRole("note").filter({ hasText: grave });
    await expect(aviso).toBeVisible();
    const instalar = page.getByRole("heading", { name: "Como instalar" });
    expect((await aviso.boundingBox())!.y).toBeLessThan((await instalar.boundingBox())!.y);
  });

  test("F7-06 Metodologia: portões, sinais, pesos e versão vêm da rubrica, em pt e en", async ({ page }) => {
    for (const locale of ["pt", "en"] as const) {
      await page.goto(`/${locale}/metodologia`);
      const main = page.locator("main");
      await expect(main).toContainText(locale === "pt" ? `Versão da rubrica: ${RUBRICA_VERSAO}` : `Rubric version: ${RUBRICA_VERSAO}`);
      for (const [codigo, p] of Object.entries(PESOS)) {
        if (codigo === "saude-nao-verificada") continue;
        await expect(main, codigo).toContainText(textoMotivo(codigo, locale));
        if (p.tipo === "desconto")
          await expect(main.getByRole("row").filter({ hasText: textoMotivo(codigo, locale) })).toContainText(`−${-p.pontos}`);
      }
      await expect(main).toContainText(locale === "pt" ? "O que a análise não pega" : "What the analysis can’t catch");
    }
  });

  test("F8-03 seletor de idioma: mesma página e filtros no outro idioma; cookie salvo", async ({ page, context }) => {
    await abrirLista(page, "/pt?q=api&notaMin=3");
    const en = page.getByRole("link", { name: "English" });
    await expect(page.getByRole("link", { name: "Português" })).toHaveAttribute("aria-current", "page");
    await en.click();
    await expect(page).toHaveURL(/\/en\?q=api&notaMin=3$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find a plugin or skill for Claude Code");
    await expect(busca(page, "Search plugins and skills")).toHaveValue("api");
    expect((await context.cookies()).find((c) => c.name === "NEXT_LOCALE")?.value).toBe("en");
  });

  test("TEC-01 teclado: / foca a busca, Esc limpa", async ({ page, request }) => {
    const n = esperado(await indice(request)).itens.length;
    await abrirLista(page);
    await page.locator("body").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("/");
    await expect(busca(page)).toBeFocused();
    await page.keyboard.type("figma");
    await expect(page).toHaveURL(/\?q=figma/);
    await page.keyboard.press("Escape");
    await expect(busca(page)).toHaveValue("");
    await expect(contagem(page)).toHaveText(textoContagem(n));
  });

  test("TEC-02 teclado: ordem de Tab lógica e foco visível em lista, filtros, detalhe, voltar", async ({ page }) => {
    await abrirLista(page, "/pt?q=api");
    const esperadoInicio = ["Pular para o conteúdo", "cskills", "#busca", "PT", "EN", "Todas"];
    for (const nome of esperadoInicio) {
      await page.keyboard.press("Tab");
      const f = page.locator(":focus");
      if (nome === "#busca") await expect(f).toHaveAttribute("id", "busca");
      else if (nome === "cskills") await expect(f).toHaveAccessibleName(/^cskills/); // logo link: SVG + aria-label
      else await expect(f).toContainText(nome);
      expect(await focoVisivel(page)).toBe(true);
    }
    // Through the chips and the filter fields, every stop with a visible focus, to the first card.
    const primeiro = titulos(page).first();
    for (let k = 0; k < 60 && !(await primeiro.evaluate((el) => el === document.activeElement)); k++) {
      await page.keyboard.press("Tab");
      expect(await focoVisivel(page)).toBe(true);
    }
    await expect(primeiro).toBeFocused();
    const destino = await primeiro.getAttribute("href");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${destino}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveText("Como calculamos");
    expect(await focoVisivel(page)).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator(":focus")).toHaveText(/Todos os itens/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pt\?q=api$/);
    await expect(page.locator(`#lista a[href="${destino}"]`)).toBeFocused();
  });

  test("TEC-03 aria-live anuncia contagem de resultados e Copiado", async ({ page, context, request }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const c = await indice(request);
    await abrirLista(page);
    await expect(contagem(page)).toHaveAttribute("aria-live", "polite");
    await buscar(page, "api");
    await expect(contagem(page)).toHaveText(textoContagem(esperado(c, "q=api").itens.length));
    await page.goto(href(c.itens.find((x) => x.tipo === "plugin")!));
    await page.getByRole("button", { name: /^Copiar comando/ }).first().click();
    await expect(page.locator('[aria-live="polite"]').filter({ hasText: "Comando copiado." })).toHaveCount(1);
  });

  test.describe("320 px", () => {
    test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

    test("TEL-01 tela pequena: filtros recolhidos, comandos longos não estouram, alvos de 44 x 44 px", async ({ page, request }) => {
      const { itens } = await indice(request);
      await abrirLista(page);
      await expect(page.getByRole("group", { name: "Filtrar por categoria" })).toBeHidden();
      const menu = page.getByRole("combobox", { name: "Categoria" });
      await expect(menu).toBeHidden();
      const painel = page.getByRole("button", { name: /^Filtros/ });
      await expect(painel).toHaveAttribute("aria-expanded", "false");
      await painel.click();
      await expect(painel).toHaveAttribute("aria-expanded", "true");
      await menu.selectOption("design");
      await expect(page).toHaveURL(/categoria=design/);
      expect(await semRolagemHorizontal(page)).toBe(true);

      // Longest install command (QA bug B2), and a detail with file:line reasons.
      const longo = [...itens].sort((a, b) => b.comandoInstalacao.length - a.comandoInstalacao.length)[0];
      const comArquivo = itens.find((i) => i.seguranca.motivos.some((m) => m.arquivo))!;
      for (const i of [longo, comArquivo]) {
        await page.goto(href(i));
        expect(await semRolagemHorizontal(page)).toBe(true);
        const alvos = page.locator("main button, main a, header a, header input, footer a");
        for (const box of await alvos.evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent).map((e) => e.getBoundingClientRect()))) {
          expect(box.height).toBeGreaterThanOrEqual(44);
          expect(box.width).toBeGreaterThanOrEqual(44);
        }
      }
      for (const url of ["/pt/sobre", "/en/metodologia", "/pt/plugin/claude-plugins-official/nao-existe-mesmo"]) {
        await page.goto(url);
        expect(await semRolagemHorizontal(page), url).toBe(true);
      }
    });
  });

  test("EST-01 estado carregando o índice", async ({ page }) => {
    let libera!: () => void;
    const pronto = new Promise<void>((r) => (libera = r));
    await page.route("**/api/catalog", async (route) => {
      await pronto;
      await route.continue();
    });
    await page.goto("/pt?q=api");
    await expect(contagem(page)).toHaveText("Carregando…");
    await expect(page.locator('[aria-busy="true"]')).toBeVisible();
    libera();
    await expect(titulos(page).first()).toBeVisible();
  });

  test("EST-02 estado erro ao carregar o índice", async ({ page }) => {
    await page.route("**/api/catalog", (route) => route.fulfill({ status: 500, body: "erro" }));
    await page.goto("/pt?q=api");
    await expect(page.getByRole("heading", { name: "Não foi possível carregar a lista" })).toBeVisible();
    await page.unroute("**/api/catalog");
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(titulos(page).first()).toBeVisible();
  });

  test("SOB-01 Sobre: fontes com tipo, data e estado; aviso de site não oficial", async ({ page, request }) => {
    const c = await indice(request);
    await page.goto("/pt/sobre");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sobre o cskills");
    await expect(page.locator("main")).toContainText("Site não oficial");
    await expect(page.locator("main")).toContainText("Não tem vínculo com a Anthropic");
    const linhas = page.locator("main tbody tr");
    await expect(linhas).toHaveCount(c.fontes.length + (c.comToken ? 0 : 1));
    for (const f of c.fontes) {
      const linha = linhas.filter({ hasText: f.repo });
      await expect(linha).toContainText(/\d{4}/);
      await expect(linha).toContainText(/Atualizada|Desatualizada|Indisponível/);
    }
    if (!c.comToken) await expect(linhas.filter({ hasText: "Busca de código do GitHub" })).toContainText("Desligada");
  });

  test.fixme("SOB-02 Sobre: fonte desatualizada aparece marcada", async () => {
    // Needs a build where one source fails after a good read. The UI is in
    // src/app/[locale]/sobre/page.tsx ("Desatualizada" + explanation); covered by review only.
  });

  test("NAV-01 voltar do detalhe preserva busca e filtros", async ({ page }) => {
    await abrirLista(page, "/pt?q=api&categoria=security&notaMin=0");
    await titulos(page).first().click();
    await expect(page).toHaveURL(/\/pt\/(plugin|skill)\//);
    await page.getByRole("link", { name: /Todos os itens/ }).click();
    await expect(page).toHaveURL(/\/pt\?q=api&categoria=security&notaMin=0$/);
    await expect(busca(page)).toHaveValue("api");
    await expect(page.getByRole("button", { name: /^Segurança/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("combobox", { name: "Nota mínima" })).toHaveValue("0");
  });
});
