import { readFileSync } from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { CatalogIndex } from "./load";
import seed from "./index.seed.json";

export type { Item, FonteTier, TipoItem } from "./normalize";
export type { CatalogIndex, Fonte, Source } from "./load";
export type { Seguranca, Motivo } from "../seguranca/rubrica";

// index.json is written by the indexer (scripts/scan.ts, run by `prebuild`), so the site
// itself never calls GitHub and the build works offline (CSKILLS_SCAN=0). Spec D3: later the
// indexer publishes it on a data branch and this reads it from there; until the repository
// exists it ships with the build. Read again at most every 6 hours ('use cache').
// Missing file (fresh checkout without prebuild): the empty seed.
export async function getCatalog(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "src/lib/catalog/generated/index.json"), "utf8"));
  } catch {
    return seed as CatalogIndex;
  }
}
