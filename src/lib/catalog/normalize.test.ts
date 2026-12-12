// Runs offline on a trimmed copy of the real marketplace.json (__fixtures__).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { itemSkill, normalize, porTitulo, type Item } from "./normalize.ts";

const REPO = "anthropics/claude-plugins-official";
const raw = JSON.parse(
  readFileSync(new URL("./__fixtures__/marketplace.sample.json", import.meta.url), "utf8"),
);
const cat = normalize(raw, REPO, "2026-12-09T00:00:00.000Z");
const get = (nome: string): Item => cat.itens.find((i) => i.nome === nome)!;

test("keeps valid entries, drops broken ones with a reason", () => {
  assert.equal(cat.total, 5);
  assert.deepEqual(cat.descartados, [
    { indice: 5, motivo: "sem name" },
    { indice: 6, motivo: "sem source" },
  ]);
});

test("sorts by name and builds unique ids", () => {
  assert.deepEqual(
    cat.itens.map((i) => i.id),
    [
      "42crunch-api-security-testing@claude-plugins-official",
      "agent-sdk-dev@claude-plugins-official",
      "ai-plugins@claude-plugins-official",
      "box@claude-plugins-official",
      "xcode@claude-plugins-official",
    ],
  );
});

test("install commands follow the documented format", () => {
  assert.deepEqual(get("box").instalar, [
    "/plugin marketplace add anthropics/claude-plugins-official",
    "/plugin install box@claude-plugins-official",
  ]);
});

test("resolves the origin link for every source kind", () => {
  assert.deepEqual(get("agent-sdk-dev").origem, {
    tipo: "relativo",
    url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/agent-sdk-dev",
    sha: null,
  });
  assert.deepEqual(get("42crunch-api-security-testing").origem, {
    tipo: "git-subdir",
    url: "https://github.com/42Crunch-AI/claude-plugins/tree/v1.5.5/plugins/api-security-testing",
    sha: "faf5305385de8afed9468904e8639be737aff39e",
  });
  assert.deepEqual(get("ai-plugins").origem, {
    tipo: "url",
    url: "https://github.com/endorlabs/ai-plugins",
    sha: "2de00883bd2be8b8578b46ab09baf2c8731376de",
  });
  // "command" has no repository: falls back to the homepage
  assert.deepEqual(get("xcode").origem, {
    tipo: "command",
    url: "https://developer.apple.com/xcode/",
    sha: null,
  });
});

test("every item has an https origin (spec F5.3)", () => {
  for (const i of cat.itens) assert.match(i.origem.url ?? "", /^https:\/\//, i.id);
});

test("optional fields: missing author/category become null, displayName and skills are read", () => {
  const ai = get("ai-plugins");
  assert.equal(ai.autor, null);
  assert.equal(ai.categoria, null);
  assert.equal(get("xcode").titulo, "Xcode");
  assert.equal(get("agent-sdk-dev").titulo, "agent-sdk-dev");
  assert.deepEqual(get("box").skills, [
    "box",
    "box-legal-workflows",
    "box-legal-workflows-contract",
    "box-legal-workflows-intake",
    "box-legal-workflows-ma",
  ]);
});

test("garbage input gives an empty catalog, not a crash", () => {
  const empty = normalize(null, REPO, "x");
  assert.equal(empty.total, 0);
  assert.equal(empty.marketplace!.nome, "claude-plugins-official");
});

test("B1: sorts by the shown title, ignoring case and accents", () => {
  const item = (titulo: string, id = titulo) => ({ titulo, id }) as Item;
  const ordem = [item("Zeta"), item("beta"), item("Ábaco"), item("alfa"), item("Beta", "beta@b")]
    .sort(porTitulo)
    .map((i) => i.id);
  assert.deepEqual(ordem, ["Ábaco", "alfa", "beta", "beta@b", "Zeta"]);
});

test("B1: displayName decides the position, not the install name", () => {
  const raw = {
    name: "m",
    plugins: [
      { name: "zz-plugin", displayName: "Alpha Tool", source: "./a" },
      { name: "aa-plugin", displayName: "Omega", source: "./b" },
      { name: "mm-plugin", source: "./c" },
    ],
  };
  const titulos = normalize(raw, "o/r", "x").itens.map((i) => i.titulo);
  assert.deepEqual(titulos, ["Alpha Tool", "mm-plugin", "Omega"]);
});

test("SKILL.md: YAML block scalar description (>-) is read as its text", () => {
  const skillMd = "---\nname: pdf\ndescription: >-\n  Read and fill\n  PDF forms.\nlicense: MIT\n---\nbody";
  const i = itemSkill({ repo: "a/b", sha: "0".repeat(40), caminho: "pdf", skillMd, fonteTier: "curada" });
  assert.equal(typeof i === "object" && i.descricao, "Read and fill PDF forms.");
  const j = itemSkill({ repo: "a/b", sha: "0".repeat(40), caminho: "x", skillMd: "---\nname: x\ndescription: one line\n---", fonteTier: "curada" });
  assert.equal(typeof j === "object" && j.descricao, "one line");
});
