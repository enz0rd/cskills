import { cacheLife } from "next/cache";
import { loadIndex, type CatalogIndex, type Source } from "./load";
import type { Catalog } from "./normalize";
import sources from "./sources.json";

export type { Item } from "./normalize";
export type { CatalogIndex, Fonte, Source } from "./load";

// Last good read per source (key: tipo:repo:path), for this server instance (spec F6.3).
const lastGood = new Map<string, Catalog>();

// Built into the static output at `next build`, then regenerated in the background
// at most every 6 hours (spec D3/F6). raw.githubusercontent.com needs no token.
// Each source fails on its own (see loadIndex): a refresh serves its last good copy
// with the old date, or marks it "erro". Only a required source (obrigatoria) with no
// copy throws: at build the build fails and the last deploy stays up; on a fresh
// instance Next.js keeps serving the last generated output
// (docs: guides/incremental-static-regeneration.md, error handling).
export async function getCatalog(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  return loadIndex(sources as Source[], lastGood, fetch, new Date().toISOString());
}
