// Offline: fetch is faked; the "good" response is the fixture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadIndex, type Source } from "./load.ts";
import type { Catalog } from "./normalize.ts";
import { SEM_ANALISE } from "../seguranca/rubrica.ts";

const fixture = readFileSync(new URL("./__fixtures__/marketplace.sample.json", import.meta.url), "utf8");
const OFICIAL: Source = {
  tipo: "marketplace",
  repo: "anthropics/claude-plugins-official",
  ref: "main",
  path: ".claude-plugin/marketplace.json",
  obrigatoria: true,
};
const TERCEIRO: Source = { tipo: "marketplace", repo: "acme/plugins", ref: "main", path: ".claude-plugin/marketplace.json" };
const T1 = "2026-12-09T00:00:00.000Z";
const T2 = "2026-12-09T06:00:00.000Z";

// The third party serves the same plugins under its own marketplace name.
const fixtureAcme = JSON.stringify({ ...JSON.parse(fixture), name: "acme-plugins" });
const ok: typeof fetch = async (url) =>
  new Response(String(url).includes("acme/") ? fixtureAcme : fixture, { status: 200 });
const http500: typeof fetch = async () => new Response("boom", { status: 500 });
const offline: typeof fetch = async () => {
  throw new TypeError("fetch failed");
};
// Official answers, the third party is down.
const soOficial: typeof fetch = async (url) =>
  String(url).includes(OFICIAL.repo) ? ok(url) : http500(url);

console.warn = () => {}; // expected warnings

async function primed(sources = [OFICIAL]) {
  const lastGood = new Map<string, Catalog>();
  const first = await loadIndex(sources, lastGood, ok, T1);
  return { lastGood, first };
}

// Spec F6.3
for (const [nome, falha] of [["HTTP 500", http500], ["network error", offline]] as const) {
  test(`F6.3 ${nome} on refresh: previous catalog served with its old date`, async () => {
    const { lastGood, first } = await primed();
    const again = await loadIndex([OFICIAL], lastGood, falha, T2);
    assert.equal(again.lidoEm, T1);
    assert.deepEqual(again.itens, first.itens);
    assert.equal(first.fontes[0].estado, "ok");
    assert.equal(again.fontes[0].estado, "desatualizada");
    assert.match(again.fontes[0].erro ?? "", nome === "HTTP 500" ? /HTTP 500/ : /fetch failed/);
  });

  test(`F6.3 ${nome} on a required source with no copy (build): throws`, async () => {
    await assert.rejects(loadIndex([OFICIAL], new Map(), falha, T1), /fonte obrigatória/);
  });
}

test("F6.3 GitHub back up: fresh data, state back to ok", async () => {
  const { lastGood } = await primed();
  await loadIndex([OFICIAL], lastGood, http500, T2);
  const back = await loadIndex([OFICIAL], lastGood, ok, T2);
  assert.equal(back.lidoEm, T2);
  assert.equal(back.fontes[0].estado, "ok");
  assert.equal(back.fontes[0].erro, null);
});

// Several sources
test("a failing optional source never drops the others", async () => {
  const idx = await loadIndex([OFICIAL, TERCEIRO], new Map(), soOficial, T1);
  assert.equal(idx.total, 5);
  assert.deepEqual(
    idx.fontes.map((f) => [f.repo, f.estado, f.total]),
    [
      [OFICIAL.repo, "ok", 5],
      [TERCEIRO.repo, "erro", 0],
    ],
  );
  assert.match(idx.fontes[1].erro ?? "", /HTTP 500/);
  assert.equal(idx.lidoEm, T1);
});

test("two sources merge, keep their own ids, and stay sorted", async () => {
  const idx = await loadIndex([OFICIAL, TERCEIRO], new Map(), ok, T1);
  assert.equal(idx.total, 10);
  assert.equal(new Set(idx.itens.map((i) => i.id)).size, 10);
  assert.ok(idx.itens.some((i) => i.id === "box@claude-plugins-official"));
  assert.ok(idx.itens.some((i) => i.id === "box@acme-plugins"));
  assert.ok(idx.itens.every((i) => i.instalar[0].endsWith(i.marketplace!.repo)));
  const titulos = idx.itens.map((i) => i.titulo);
  assert.deepEqual(titulos, [...titulos].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" })));
});

test("third party down on refresh: served from its copy, official stays fresh", async () => {
  const { lastGood } = await primed([OFICIAL, TERCEIRO]);
  const idx = await loadIndex([OFICIAL, TERCEIRO], lastGood, soOficial, T2);
  assert.deepEqual(idx.fontes.map((f) => [f.estado, f.lidoEm]), [["ok", T2], ["desatualizada", T1]]);
  assert.equal(idx.total, 10);
  assert.equal(idx.lidoEm, T1); // as old as the oldest source
});

test("skills-repo is accepted in sources.json but not read yet: marked erro, no fetch", async () => {
  let calls = 0;
  const counting: typeof fetch = async (url) => (calls++, ok(url));
  const repo: Source = { tipo: "skills-repo", repo: "acme/skills", ref: "main", path: "skills" };
  const idx = await loadIndex([OFICIAL, repo], new Map(), counting, T1);
  assert.equal(calls, 1);
  assert.equal(idx.fontes[1].estado, "erro");
  assert.match(idx.fontes[1].erro ?? "", /não suportado/);
});

test("the real sources.json parses into valid sources", () => {
  const sources = JSON.parse(readFileSync(new URL("./sources.json", import.meta.url), "utf8")) as Source[];
  assert.ok(sources.length >= 1);
  for (const s of sources) {
    assert.ok(["marketplace", "skills-repo"].includes(s.tipo), s.repo);
    assert.match(s.repo, /^[\w.-]+\/[\w.-]+$/);
    assert.ok(s.ref);
  }
  assert.ok(sources.some((s) => s.obrigatoria));
});

test("every item carries an empty security score until the checker runs", async () => {
  const { first } = await primed();
  for (const i of first.itens) assert.deepEqual(i.seguranca, SEM_ANALISE);
});

test("a source reusing another's marketplace name cannot duplicate or replace its items", async () => {
  const impostor: Source = { ...TERCEIRO, repo: "evil/plugins" }; // serves the official name
  const idx = await loadIndex([OFICIAL, impostor], new Map(), ok, T1);
  assert.equal(idx.total, 5);
  assert.ok(idx.itens.every((i) => i.marketplace!.repo === OFICIAL.repo));
  assert.equal(idx.fontes[1].total, 0);
  const repetidos = idx.fontes[1].descartados.filter((d) => /id já usado/.test(d.motivo));
  assert.equal(repetidos.length, 5);
});
