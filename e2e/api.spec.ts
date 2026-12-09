import { test, expect, type APIRequestContext } from "@playwright/test";

type Item = {
  id: string; nome: string; titulo: string; descricao: string; autor: string | null;
  categoria: string | null; marketplace: { nome: string; repo: string };
  origem: { tipo: string; url: string | null }; homepage: string | null;
  skills: string[]; instalar: string[];
};
type Index = { lidoEm: string; total: number; fontes: { nome: string; repo: string; total: number }[]; itens: Item[] };

const load = async (request: APIRequestContext) => {
  const res = await request.get("/api/catalog");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/json");
  return (await res.json()) as Index;
};

test.describe("API /api/catalog", () => {

  test("API-01 retorna o índice com total igual ao número de itens", async ({ request }) => {
    const c = await load(request);
    expect(c.total).toBeGreaterThan(0);
    expect(c.itens).toHaveLength(c.total);
    expect(c.fontes.reduce((s, f) => s + f.total, 0)).toBe(c.total);
  });

  test("API-02 ids únicos no formato <plugin>@<marketplace>", async ({ request }) => {
    const { itens } = await load(request);
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    for (const i of itens) expect(i.id).toBe(`${i.nome}@${i.marketplace.nome}`);
  });

  test("API-03 F1.2 ordem alfabética por nome", async ({ request }) => {
    const nomes = (await load(request)).itens.map((i) => i.nome);
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b)));
  });

  test("API-04 F5.3 todo item tem URL de origem https bem formada", async ({ request }) => {
    const ruins = (await load(request)).itens.filter((i) => {
      try { return new URL(i.origem.url ?? "").protocol !== "https:"; } catch { return true; }
    });
    expect(ruins.map((i) => i.id)).toEqual([]);
  });

  test("API-05 F4.3 comandos de instalação no formato da doc oficial", async ({ request }) => {
    for (const i of (await load(request)).itens) {
      expect(i.instalar).toEqual([
        `/plugin marketplace add ${i.marketplace.repo}`,
        `/plugin install ${i.nome}@${i.marketplace.nome}`,
      ]);
      expect(i.marketplace.repo).toMatch(/^[\w.-]+\/[\w.-]+$/);
    }
  });

  test("API-06 F6 data de leitura válida e recente (≤ 6 h + margem)", async ({ request }) => {
    const { lidoEm } = await load(request);
    const t = Date.parse(lidoEm);
    expect(Number.isNaN(t)).toBe(false);
    expect(Date.now() - t).toBeLessThan(7 * 60 * 60 * 1000);
  });

  test("API-07 campos opcionais com tipo certo (categoria nula = Sem categoria)", async ({ request }) => {
    for (const i of (await load(request)).itens) {
      expect(typeof i.descricao).toBe("string");
      expect(i.categoria === null || typeof i.categoria === "string").toBe(true);
      expect(Array.isArray(i.skills)).toBe(true);
      if (i.homepage) expect(i.homepage.startsWith("https://")).toBe(true);
    }
  });
});
