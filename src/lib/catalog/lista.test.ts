import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalize } from "./normalize.ts";
import { curta, enxugar, restaurar } from "./lista.ts";

const raw = JSON.parse(readFileSync(new URL("./__fixtures__/marketplace.sample.json", import.meta.url), "utf8"));
const base = normalize(raw, "anthropics/claude-plugins-official", "2026-12-09T00:00:00.000Z");

test("lista: keeps what the list and search use, drops detail-only fields, keeps the gate", () => {
  const i = { ...base.itens[0], seguranca: { ...base.itens[0].seguranca, nota: 0 as const, motivos: [
    { codigo: "x", tipo: "portao" as const, pontos: 0, arquivo: "a.sh", linha: 3, trecho: "rm -rf" },
    { codigo: "y", tipo: "desconto" as const, pontos: -1 },
  ] } } as never;
  const c = enxugar({ ...base, itens: [i], fontes: [], geradoEm: null, rubricaVersao: 2, comToken: false });
  assert.equal(c.itens[0].id, "");
  const o = restaurar(c).itens[0];
  for (const k of ["id", "tipo", "nome", "titulo", "autor", "categoria", "marketplace", "skills", "fonteTier", "repositorio"] as const)
    assert.deepEqual(o[k], (i as Record<string, unknown>)[k]);
  assert.equal(o.descricao, curta((i as { descricao: string }).descricao));
  assert.deepEqual(o.instalar, []);
  assert.deepEqual(o.seguranca.motivos, [{ codigo: "x", tipo: "portao", pontos: 0 }]);
  assert.equal(o.seguranca.nota, 0);
});

test("lista: long descriptions are cut at a word, with an ellipsis", () => {
  assert.equal(curta("curta"), "curta");
  const longa = "palavra ".repeat(40).trim();
  const c = curta(longa);
  assert.ok(c.length <= 121, String(c.length));
  assert.ok(c.endsWith("palavra…"));
});

test("lista: restaurar rebuilds the ids the indexer gives (plugin and skill)", () => {
  const p = { ...base.itens[0], titulo: base.itens[0].nome };
  const sk = { ...base.itens[0], tipo: "skill" as const, marketplace: null, nome: "s", titulo: "S", id: "s@dono/repo", repositorio: "dono/repo" };
  const c = restaurar(enxugar({ ...base, itens: [p, sk], fontes: [], geradoEm: null, rubricaVersao: 2, comToken: false }));
  assert.deepEqual(c.itens.map((i) => [i.id, i.titulo]), [[p.id, p.titulo], ["s@dono/repo", "S"]]);
});
