// F6.1: the site reads index.json from the `data` branch (raw URL in CSKILLS_INDEX_URL), so a
// new index goes live without a deploy. Pure apart from the injected fetch, so it is tested offline.
import { RUBRICA_VERSAO } from "../seguranca/rubrica.ts";
import type { CatalogIndex } from "./load.ts";

// Enough shape to render: an array of items, the sources and the same rubric as this build
// (the Metodologia page and the score labels come from the code, so an index scored by another
// rubric version is not served; the local copy built with this code is used instead).
export function indiceValido(x: unknown): x is CatalogIndex {
  if (!x || typeof x !== "object") return false;
  const i = x as Record<string, unknown>;
  return Array.isArray(i.itens) && Array.isArray(i.fontes) && typeof i.total === "number" && i.rubricaVersao === RUBRICA_VERSAO;
}

// null on any failure (network, HTTP status, timeout, bad JSON, wrong shape): the caller falls back.
export async function lerIndiceRemoto(url: string, fetchImpl: typeof fetch = fetch, timeoutMs = 10_000): Promise<CatalogIndex | null> {
  if (!/^https:\/\//.test(url)) return null;
  try {
    const r = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!r.ok) return null;
    const j: unknown = await r.json();
    return indiceValido(j) ? j : null;
  } catch {
    return null;
  }
}
