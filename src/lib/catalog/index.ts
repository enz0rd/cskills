import { readFileSync } from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { CatalogIndex } from "./load";
import { lerIndiceRemoto } from "./remoto";
import seed from "./index.seed.json";

export type { Item, FonteTier, TipoItem } from "./normalize";
export type { CatalogIndex, Fonte, Source } from "./load";
export type { Seguranca, Motivo } from "../seguranca/rubrica";

// index.json is written by the indexer (scripts/scan.ts). Order (F6.1, D3):
// 1. CSKILLS_INDEX_URL set (raw URL of index.json on the `data` branch, published by
//    .github/workflows/indexar.yml): that copy, if it answers and is valid for this rubric.
//    A new index then goes live at the next re-read, without a deploy.
// 2. The copy generated at build time (`prebuild`), src/lib/catalog/generated/index.json.
// 3. The empty seed (fresh checkout without prebuild).
// The site never calls GitHub otherwise. Read again at most every 6 hours ('use cache').
export async function getCatalog(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  const url = process.env.CSKILLS_INDEX_URL;
  if (url) {
    const remoto = await lerIndiceRemoto(url);
    if (remoto) return remoto;
    console.warn(`[catalog] ${url} indisponível ou inválido; usando o índice local`);
  }
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "src/lib/catalog/generated/index.json"), "utf8"));
  } catch {
    return seed as CatalogIndex;
  }
}
