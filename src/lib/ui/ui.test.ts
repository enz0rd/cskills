// Offline tests for the list/search/detail helpers, on the trimmed real fixture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalize, type Item } from "../catalog/normalize.ts";
import { criarBusca, fuzzy } from "./busca.ts";
import { categorias, naCategoria, rotulo, SEM_CATEGORIA } from "./categorias.ts";
import { acharPlugin, formatarData, hrefPlugin } from "./plugin.ts";

const raw = JSON.parse(readFileSync(new URL("../catalog/__fixtures__/marketplace.sample.json", import.meta.url), "utf8"));
const base = normalize(raw, "anthropics/claude-plugins-official", "2026-12-09T00:00:00.000Z").itens;
const mk = (nome: string, extra: Partial<Item> = {}): Item => ({ ...base[0], id: `${nome}@m`, nome, titulo: nome, skills: [], ...extra });
const itens: Item[] = [
  mk("figma", { descricao: "Design files", categoria: "design" }),
  mk("code-review", { descricao: "Reviews pull requests", categoria: "productivity" }),
  mk("security-guidance", { descricao: "Warns about unsafe code", categoria: "security", autor: "Acme Labs" }),
  mk("box", { descricao: "Files", categoria: null, skills: ["box-legal-workflows"] }),
  mk("notes", { descricao: "Mentions review once", categoria: null }),
];
const busca = criarBusca(itens);
const nomes = (q: string) => busca(q).map((id) => id.split("@")[0]);

test("F2.3 typo: figam finds figma; fuzzy budget by term length", () => {
  assert.equal(nomes("figam")[0], "figma");
  assert.deepEqual([fuzzy("ab"), fuzzy("abc"), fuzzy("abcd"), fuzzy("abcde")], [0, 1, 1, 2]);
});

test("F2.4 prefix: rev finds review, name match first (F2.2)", () => {
  const r = nomes("rev");
  assert.ok(r.includes("code-review") && r.includes("notes"));
  assert.ok(r.indexOf("code-review") < r.indexOf("notes"));
});

test("F2.2 searches author, category (pt and en) and skill names", () => {
  assert.deepEqual(nomes("acme"), ["security-guidance"]);
  assert.ok(nomes("segurança").includes("security-guidance"));
  assert.ok(nomes("legal").includes("box"));
});

test("no match gives an empty list", () => assert.deepEqual(busca("zzzqqq"), []));

test("categories: pt labels, counts, 'Sem categoria' last", () => {
  const c = categorias(itens);
  assert.deepEqual(c.map((x) => x.rotulo), ["Design", "Produtividade", "Segurança", "Sem categoria"]);
  assert.equal(c.at(-1)!.total, 2);
  assert.equal(rotulo("math"), "Matemática");
  assert.equal(rotulo("brand-new"), "Brand-new");
  assert.equal(itens.filter((i) => naCategoria(i, SEM_CATEGORIA)).length, 2);
});

test("F4.1/F6.4 detail lookup: present item found, removed item null", () => {
  const c = { itens };
  assert.equal(acharPlugin(c, "m", "figma")?.nome, undefined); // marketplace.nome comes from the fixture
  const real = base[0];
  assert.equal(acharPlugin({ itens: base }, real.marketplace!.nome, real.nome)?.id, real.id);
  assert.equal(acharPlugin({ itens: base.slice(1) }, real.marketplace!.nome, real.nome), null);
  assert.equal(acharPlugin({ itens: base }, "outro", real.nome), null);
  assert.equal(hrefPlugin(real), `/plugin/${real.marketplace!.nome}/${real.nome}`);
});

test("dates use one fixed time zone", () => {
  assert.match(formatarData("2026-12-09T22:29:46.511Z"), /9 de dez\.? de 2026.*19:29 \(horário de Brasília\)/);
});
