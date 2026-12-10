import { test } from "node:test";
import assert from "node:assert/strict";
import { lerIndiceRemoto } from "./remoto.ts";
import { RUBRICA_VERSAO } from "../seguranca/rubrica.ts";

const bom = { lidoEm: "t", total: 0, fontes: [], itens: [], geradoEm: "t", rubricaVersao: RUBRICA_VERSAO, comToken: false };
const responder = (corpo: unknown, status = 200): typeof fetch => async () => new Response(JSON.stringify(corpo), { status });

test("F6.1: remote index.json is used when valid; anything else returns null (fallback to the local file)", async () => {
  const url = "https://raw.githubusercontent.com/o/r/data/index.json";
  assert.deepEqual(await lerIndiceRemoto(url, responder(bom)), bom);
  assert.equal(await lerIndiceRemoto(url, responder(bom, 404)), null);
  assert.equal(await lerIndiceRemoto(url, responder({ itens: "x" })), null);
  assert.equal(await lerIndiceRemoto(url, responder({ ...bom, rubricaVersao: RUBRICA_VERSAO - 1 })), null);
  assert.equal(await lerIndiceRemoto(url, async () => new Response("not json")), null);
  assert.equal(await lerIndiceRemoto(url, async () => Promise.reject(new Error("offline"))), null);
  assert.equal(await lerIndiceRemoto("http://insecure/index.json", responder(bom)), null);
});
