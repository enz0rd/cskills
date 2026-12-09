import { cacheLife } from "next/cache";
import { loadIndex, type CatalogIndex } from "./load";
import type { Catalog } from "./normalize";
import sources from "./sources.json";

export type { Item } from "./normalize";
export type { CatalogIndex, Fonte } from "./load";

// Last good read per source, for this server instance (spec F6.3).
const lastGood = new Map<string, Catalog>();

// Built into the static output at `next build`, then regenerated in the background
// at most every 6 hours (spec D3/F6). raw.githubusercontent.com needs no token.
// GitHub down on a refresh: loadIndex serves the last good copy with its old date;
// on a fresh instance with no copy it throws, and Next.js keeps serving the last
// generated output (docs: guides/incremental-static-regeneration.md, error handling).
// GitHub down at build: the build fails and the last deploy stays up.
export async function getCatalog(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  return loadIndex(sources, lastGood, fetch, new Date().toISOString());
}
