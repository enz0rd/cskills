// Spec F6.3: GitHub down on a refresh keeps serving the previous catalog with its old date.
// Offline: fetch is faked; the "good" response is the fixture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadIndex, type Source } from "./load.ts";
import type { Catalog } from "./normalize.ts";

const fixture = readFileSync(new URL("./__fixtures__/marketplace.sample.json", import.meta.url), "utf8");
const SRC: Source[] = [{ repo: "anthropics/claude-plugins-official", ref: "main", path: ".claude-plugin/marketplace.json" }];
const T1 = "2026-12-09T00:00:00.000Z";
const T2 = "2026-12-09T06:00:00.000Z";

const ok: typeof fetch = async () => new Response(fixture, { status: 200 });
const http500: typeof fetch = async () => new Response("boom", { status: 500 });
const offline: typeof fetch = async () => {
  throw new TypeError("fetch failed");
};

// Silence the expected warnings.
console.warn = () => {};

async function primed() {
  const lastGood = new Map<string, Catalog>();
  const first = await loadIndex(SRC, lastGood, ok, T1);
  return { lastGood, first };
}

for (const [nome, falha] of [["HTTP 500", http500], ["network error", offline]] as const) {
  test(`${nome} on refresh: previous catalog served with its old date`, async () => {
    const { lastGood, first } = await primed();
    const again = await loadIndex(SRC, lastGood, falha, T2);
    assert.equal(again.lidoEm, T1);
    assert.deepEqual(again.itens, first.itens);
    assert.equal(again.fontes[0].desatualizada, true);
    assert.equal(first.fontes[0].desatualizada, false);
  });

  test(`${nome} with no previous copy (build): throws, so the build fails`, async () => {
    await assert.rejects(loadIndex(SRC, new Map(), falha, T1));
  });
}

test("GitHub back up: next refresh serves fresh data and clears the flag", async () => {
  const { lastGood } = await primed();
  await loadIndex(SRC, lastGood, http500, T2);
  const back = await loadIndex(SRC, lastGood, ok, T2);
  assert.equal(back.lidoEm, T2);
  assert.equal(back.fontes[0].desatualizada, false);
});
