// Spec F1.2, F3.2–F3.5: filters, hidden score-0 count and order. Offline, pure.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalize, type Item } from "../catalog/normalize.ts";
import { filtrar, lerFiltro, paraParametros, PADRAO, ordemEfetiva } from "./filtros.ts";
import { rotulo, categorias } from "./categorias.ts";
import { faixa } from "./nota.ts";

const raw = JSON.parse(readFileSync(new URL("../catalog/__fixtures__/marketplace.sample.json", import.meta.url), "utf8"));
const base = normalize(raw, "anthropics/claude-plugins-official", "2026-12-09T00:00:00.000Z").itens[0];
const mk = (nome: string, nota: Item["seguranca"]["nota"], extra: Partial<Item> = {}): Item => ({
  ...base,
  id: `${nome}@m`,
  nome,
  titulo: nome,
  seguranca: { ...base.seguranca, nota },
  ...extra,
});
const itens = [
  mk("a-zero", 0),
  mk("b-cinco", 5),
  mk("c-nulo", null),
  mk("d-um", 1),
  mk("e-quatro-skill", 4, { tipo: "skill", fonteTier: "curada", marketplace: null }),
  mk("f-zero", 0),
  mk("g-cinco", 5),
];
const nomes = (r: { itens: Item[] }) => r.itens.map((i) => i.nome);
const url = (s: string) => lerFiltro(new URLSearchParams(s));

test("F3.5 default: no score 0, best first, not rated last, ties by name; hidden count", () => {
  const r = filtrar(itens, url(""));
  assert.deepEqual(nomes(r), ["b-cinco", "g-cinco", "e-quatro-skill", "d-um", "c-nulo"]);
  assert.equal(r.ocultosZero, 2);
});

test("F3.5 notaMin=0: score 0 after 1–5, not rated last; nothing hidden", () => {
  const r = filtrar(itens, url("notaMin=0"));
  assert.deepEqual(nomes(r).slice(-3), ["a-zero", "f-zero", "c-nulo"]);
  assert.equal(r.ocultosZero, 0);
});

test("F3.5 notaMin=4&tipo=skill&semNota=0", () => {
  const r = filtrar(itens, url("notaMin=4&tipo=skill&semNota=0"));
  assert.deepEqual(nomes(r), ["e-quatro-skill"]);
});

test("F3.3 source filter; F3.4 orders", () => {
  assert.deepEqual(nomes(filtrar(itens, url("fonte=curada"))), ["e-quatro-skill"]);
  assert.deepEqual(nomes(filtrar(itens, url("ordem=nome"))), ["b-cinco", "c-nulo", "d-um", "e-quatro-skill", "g-cinco"]);
  assert.deepEqual(nomes(filtrar(itens, url("ordem=nota-asc&notaMin=0"))), ["a-zero", "f-zero", "d-um", "e-quatro-skill", "b-cinco", "g-cinco", "c-nulo"]);
});

test("search keeps relevance order by default; filters still apply", () => {
  const r = filtrar(itens, url("q=x"), ["f-zero@m", "d-um@m", "b-cinco@m"]);
  assert.deepEqual(nomes(r), ["d-um", "b-cinco"]);
  assert.equal(r.ocultosZero, 1);
  assert.equal(ordemEfetiva(url("q=x")), "rel");
  assert.equal(ordemEfetiva(url("")), "nota");
});

test("URL round trip: defaults are left out, bad values fall back", () => {
  assert.deepEqual(url("notaMin=9&tipo=x&fonte=y&ordem=z"), PADRAO);
  assert.deepEqual(paraParametros({ notaMin: 1, semNota: true }), { notaMin: "", semNota: "" });
  assert.deepEqual(paraParametros({ notaMin: 0, semNota: false }), { notaMin: "0", semNota: "0" });
});

test("categories and score bands in both languages; not rated is its own band", () => {
  assert.equal(rotulo("security", "en"), "Security");
  assert.equal(rotulo(null, "en"), "Uncategorized");
  assert.equal(categorias([{ categoria: null }, { categoria: "design" }], "en").at(-1)!.rotulo, "Uncategorized");
  assert.deepEqual([5, 4, 3, 2, 1, 0, null].map((n) => faixa(n as never)), ["good", "good", "warn", "high", "bad", "bad", "none"]);
});
