import { cacheLife } from "next/cache";
import { normalize, type Catalog } from "./normalize";

export type { Catalog, Item } from "./normalize";

const REPO = "anthropics/claude-plugins-official";
const URL = `https://raw.githubusercontent.com/${REPO}/main/.claude-plugin/marketplace.json`;

// Built into the static output at `next build`, then regenerated in the background
// at most every 6 hours (spec D3/F6). raw.githubusercontent.com needs no token.
// If GitHub fails during a background refresh, the previous copy keeps being served;
// if it fails during the build, the build fails and the last deploy stays up.
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });

  const res = await fetch(URL);
  if (!res.ok) throw new Error(`marketplace.json: HTTP ${res.status}`);
  const catalog = normalize(await res.json(), REPO, new Date().toISOString());
  for (const d of catalog.descartados) console.warn(`[catalog] entrada ${d.indice} descartada: ${d.motivo}`);
  return catalog;
}
