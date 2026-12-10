import { test, expect } from "@playwright/test";
import { PESOS } from "../src/lib/seguranca/rubrica.ts";
import { indice } from "./util.ts";

test.describe("API /api/catalog", () => {
  test("API-01 retorna o índice com total igual ao número de itens", async ({ request }) => {
    const c = await indice(request);
    expect(c.total).toBeGreaterThan(0);
    expect(c.itens).toHaveLength(c.total);
    expect(c.fontes.reduce((s, f) => s + f.total, 0)).toBe(c.total);
  });

  test("API-02 ids únicos: plugin <nome>@<marketplace>, skill <nome>@<dono>/<repo>", async ({ request }) => {
    const { itens } = await indice(request);
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    for (const i of itens) {
      if (i.tipo === "plugin") expect(i.id).toBe(`${i.nome}@${i.marketplace!.nome}`);
      else {
        expect(i.marketplace).toBeNull();
        expect(i.id).toBe(`${i.nome}@${i.repositorio}`);
      }
    }
  });

  // After bug B1: ordered by the name shown (titulo), ignoring case and accents.
  // (The list screen orders by score; the API keeps the stable name order.)
  test("API-03 índice em ordem alfabética pelo nome mostrado", async ({ request }) => {
    const nomes = (await indice(request)).itens.map((i) => i.titulo);
    const col = new Intl.Collator("pt-BR", { sensitivity: "base" });
    expect(nomes).toEqual([...nomes].sort((a, b) => col.compare(a, b)));
  });

  test("API-04 F5.3 todo item tem URL de origem https bem formada", async ({ request }) => {
    const ruins = (await indice(request)).itens.filter((i) => {
      try {
        return new URL(i.origem.url ?? "").protocol !== "https:";
      } catch {
        return true;
      }
    });
    expect(ruins.map((i) => i.id)).toEqual([]);
  });

  test("API-05 F4.3 comandos de instalação: plugin no formato da doc oficial; skill com git no commit", async ({ request }) => {
    for (const i of (await indice(request)).itens) {
      if (i.tipo === "plugin") {
        expect(i.instalar).toEqual([`/plugin marketplace add ${i.marketplace!.repo}`, `/plugin install ${i.nome}@${i.marketplace!.nome}`]);
        expect(i.marketplace!.repo).toMatch(/^[\w.-]+\/[\w.-]+$/);
      } else {
        expect(i.instalar).toHaveLength(1);
        expect(i.instalar[0]).toContain(`https://github.com/${i.repositorio}.git`);
        expect(i.instalar[0]).toContain(`~/.claude/skills/${i.nome}`);
      }
    }
  });

  // Offline builds (CSKILLS_SCAN=0) reuse the last index, so no freshness window here.
  test("API-06 F6 datas válidas: leitura e geração não estão no futuro", async ({ request }) => {
    const { lidoEm, geradoEm } = await indice(request);
    for (const d of [lidoEm, geradoEm]) {
      const t = Date.parse(d ?? "");
      expect(Number.isNaN(t)).toBe(false);
      expect(t).toBeLessThanOrEqual(Date.now() + 60_000);
    }
  });

  test("API-07 campos opcionais com tipo certo (categoria nula = Sem categoria)", async ({ request }) => {
    for (const i of (await indice(request)).itens) {
      expect(typeof i.descricao).toBe("string");
      expect(i.categoria === null || typeof i.categoria === "string").toBe(true);
      expect(Array.isArray(i.skills)).toBe(true);
      expect(["oficial", "curada", "descoberta"]).toContain(i.fonteTier);
      if (i.homepage) expect(i.homepage.startsWith("https://")).toBe(true);
    }
  });

  test("API-08 F7.3 nota 0–5 ou nula; abaixo de 5 tem motivo; a rubrica refaz a nota", async ({ request }) => {
    const c = await indice(request);
    for (const i of c.itens) {
      const s = i.seguranca;
      expect(s.rubricaVersao).toBe(c.rubricaVersao);
      for (const m of s.motivos) expect(Object.keys(PESOS)).toContain(m.codigo);
      if (s.nota === null) continue;
      expect([0, 1, 2, 3, 4, 5]).toContain(s.nota);
      if (s.nota < 5) expect(s.motivos.filter((m) => m.tipo !== "info").length, i.id).toBeGreaterThan(0);
      const portao = s.motivos.some((m) => m.tipo === "portao");
      const soma = s.motivos.reduce((t, m) => t + m.pontos, 0);
      // D11 v2.1 (decisão do humano 2026-12-10): 0 só por portão; sem portão o mínimo é 1.
      expect(s.nota, i.id).toBe(portao ? 0 : Math.max(1, 5 + soma));
    }
  });
});
