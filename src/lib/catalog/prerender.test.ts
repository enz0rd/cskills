import { test } from "node:test";
import assert from "node:assert/strict";
import { paraPrerender } from "./prerender.ts";

const item = (id: string, tipo: "plugin" | "skill", fonteTier: "oficial" | "curada" | "descoberta", nota: number | null) =>
  ({ id, tipo, fonteTier, seguranca: { nota } }) as never;

test("prerender: only the requested kind, official first, then by score, capped", () => {
  const itens = [
    item("c@x", "plugin", "curada", 5),
    item("s@x", "skill", "oficial", 5),
    item("o@x", "plugin", "oficial", 2),
    item("n@x", "plugin", "curada", null),
    item("d@x", "plugin", "curada", 3),
  ];
  assert.deepEqual(paraPrerender(itens, "plugin", 3).map((i: { id: string }) => i.id), ["o@x", "c@x", "d@x"]);
  assert.deepEqual(paraPrerender(itens, "skill").map((i: { id: string }) => i.id), ["s@x"]);
});
