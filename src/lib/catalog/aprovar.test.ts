import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aprovarCategoria, aprovarFonte, campos, repoDe } from "./aprovar.ts";
import pt from "../../i18n/pt.ts";
import type { Source } from "./load.ts";

const validas = Object.keys(pt.categorias).filter((k) => k !== "semCategoria");

test("issue form body → fields; empty answer → ''", () => {
  assert.deepEqual(campos("### Item\n\na@b\n\n### Pasta das skills\n\n_No response_\n"), { Item: "a@b", "Pasta das skills": "" });
});

test("categoria: valid id + key → sorted categorias.json; bad input rejected", () => {
  const r = aprovarCategoria({ Item: "pdf@dono/repo", Categoria: "documents (Documentos)" }, { "z@m": "design" }, validas);
  assert.ok(typeof r === "object");
  assert.deepEqual(JSON.parse(r.conteudo), { "pdf@dono/repo": "documents", "z@m": "design" });
  assert.match(aprovarCategoria({ Item: "x@y; rm -rf /", Categoria: "design" }, {}, validas) as string, /id de item inválido/);
  assert.match(aprovarCategoria({ Item: "x@y", Categoria: "hacking" }, {}, validas) as string, /categoria inválida/);
});

test("the categoria issue form lists exactly the labelled categories", () => {
  const yml = readFileSync(new URL("../../../.github/ISSUE_TEMPLATE/categoria.yml", import.meta.url), "utf8");
  assert.deepEqual([...yml.matchAll(/^ {8}- ([a-z-]+) \(/gm)].map((m) => m[1]).sort(), [...validas].sort());
});

test("nova fonte: checks repo, blocklist, duplicates, visibility and files", () => {
  const sources: Source[] = [{ tipo: "skills-repo", repo: "ja/existe", ref: "main", obrigatoria: false }];
  const info = { publico: true, ramo: "master", arquivos: ["skills/a/SKILL.md", "README.md"] };
  const c = (repo: string, tipo = "skills (pastas com SKILL.md)", pasta = "") => ({ "Repositório": repo, Tipo: tipo, "Pasta das skills": pasta });
  const r = aprovarFonte(c("https://github.com/novo/repo.git", undefined, "skills/"), sources, [], info);
  assert.ok(typeof r === "object");
  assert.deepEqual(JSON.parse(r.conteudo).at(-1), { tipo: "skills-repo", repo: "novo/repo", ref: "master", path: "skills", obrigatoria: false });
  assert.equal(repoDe("../etc"), null);
  assert.match(aprovarFonte(c("JA/existe"), sources, [], info) as string, /já é uma fonte/);
  assert.match(aprovarFonte(c("mal/vado"), sources, ["Mal/Vado"], info) as string, /blocklist/);
  assert.match(aprovarFonte(c("novo/repo"), sources, [], null) as string, /não existe/);
  assert.match(aprovarFonte(c("novo/repo"), sources, [], { ...info, publico: false }) as string, /não é público/);
  assert.match(aprovarFonte(c("novo/repo", "marketplace (.claude-plugin/marketplace.json)"), sources, [], info) as string, /marketplace\.json/);
  assert.match(aprovarFonte(c("novo/repo", undefined, "../x"), sources, [], info) as string, /pasta inválida/);
});
