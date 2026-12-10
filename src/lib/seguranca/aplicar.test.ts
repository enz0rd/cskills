import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Leitura } from "../catalog/load.ts";
import { normalize } from "../catalog/normalize.ts";
import { aplicar, chave, VAZIO, type Resultado } from "./aplicar.ts";
import { RUBRICA_VERSAO, type Seguranca } from "./rubrica.ts";

const raw = JSON.parse(readFileSync(new URL("../catalog/__fixtures__/marketplace.sample.json", import.meta.url), "utf8"));
const c = normalize(raw, "anthropics/claude-plugins-official", "t");
const idx: Leitura = { lidoEm: "t", total: c.total, fontes: [], itens: c.itens };
const get = (i: typeof idx, nome: string) => i.itens.find((x) => x.nome === nome)!;
const nota = (n: Seguranca["nota"], commit: string | null): Seguranca => ({ nota: n, motivos: [], analisadoEm: "t", commit, rubricaVersao: RUBRICA_VERSAO });
const SHA_42 = "faf5305385de8afed9468904e8639be737aff39e";

const r = (itens: Record<string, Seguranca>, rubrica = RUBRICA_VERSAO): Resultado => ({ ...VAZIO, rubricaVersao: rubrica, itens });

test("score is applied to the item with the same source and id", () => {
  const box = get(idx, "box");
  const out = aplicar(idx, r({ [chave(box)]: nota(4, box.origem.sha) }));
  assert.equal(get(out, "box").seguranca.nota, 4);
});

test("no scan result: every item is 'não avaliado ainda'", () => {
  const out = aplicar(idx, VAZIO);
  assert.ok(out.itens.every((i) => i.seguranca.nota === null && i.seguranca.motivos[0].codigo === "nao-avaliado-sem-analise"));
});

test("source now pins another commit: not rated, reason commit changed", () => {
  const x = get(idx, "42crunch-api-security-testing");
  assert.equal(x.origem.sha, SHA_42);
  const out = aplicar(idx, r({ [chave(x)]: nota(5, "0".repeat(40)) }));
  const s = get(out, "42crunch-api-security-testing").seguranca;
  assert.equal(s.nota, null);
  assert.equal(s.motivos[0].codigo, "nao-avaliado-commit-mudou");
});

test("relative plugins (no pinned sha) keep the score of the scanned commit", () => {
  const a = get(idx, "agent-sdk-dev");
  const out = aplicar(idx, r({ [chave(a)]: nota(5, "1".repeat(40)) }));
  assert.equal(get(out, "agent-sdk-dev").seguranca.nota, 5);
});

test("a result from an older rubric version is ignored", () => {
  const box = get(idx, "box");
  const out = aplicar(idx, r({ [chave(box)]: nota(4, null) }, RUBRICA_VERSAO - 1));
  assert.equal(get(out, "box").seguranca.nota, null);
});

test("scores are keyed per source repository, so an impostor cannot borrow one", () => {
  const box = get(idx, "box");
  const outro = { ...box, marketplace: { ...box.marketplace!, repo: "evil/plugins" } };
  assert.notEqual(chave(box), chave(outro));
});

test("an impostor marketplace with the same name and plugin does not get the official score", () => {
  const evil = normalize(raw, "evil/plugins", "t");
  const box = get(idx, "box");
  const evilBox = evil.itens.find((x) => x.nome === "box")!;
  assert.equal(evilBox.id, box.id); // same install pair, on purpose (loadIndex drops the later one)
  const out = aplicar({ ...idx, itens: evil.itens }, r({ [chave(box)]: nota(5, box.origem.sha) }));
  assert.equal(out.itens.find((x) => x.nome === "box")!.seguranca.nota, null);
});

test("a result without the current rubric version on the item is not applied", () => {
  const box = get(idx, "box");
  const velho = { ...nota(5, box.origem.sha), rubricaVersao: RUBRICA_VERSAO - 1 };
  assert.equal(get(aplicar(idx, r({ [chave(box)]: velho })), "box").seguranca.nota, null);
});
