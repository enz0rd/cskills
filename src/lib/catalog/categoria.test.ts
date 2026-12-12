import { test } from "node:test";
import assert from "node:assert/strict";
import { comCategoria, inferirCategoria } from "./categoria.ts";
import type { Item } from "./normalize.ts";

test("guesses a category from name + description, keeps the source's, leaves misses null", () => {
  const mk = (nome: string, descricao: string, categoria: string | null = null) => ({ nome, titulo: nome, descricao, categoria }) as Item;
  assert.equal(inferirCategoria(mk("pdf", "Read and fill PDF forms")), "documents");
  assert.equal(inferirCategoria(mk("owasp-check", "Find vulnerabilities in code")), "security");
  assert.equal(inferirCategoria(mk("x", "Nothing relevant here")), null);
  const { itens } = comCategoria({ itens: [mk("pdf", "PDF tools", "design"), mk("pg", "Postgres helper")] });
  assert.deepEqual(itens.map((i) => i.categoria), ["design", "database"]);
  const fixo = comCategoria({ itens: [{ ...mk("pdf", "PDF tools", "design"), id: "pdf@a/b" }] }, { "pdf@a/b": "documents" });
  assert.equal(fixo.itens[0].categoria, "documents");
});
