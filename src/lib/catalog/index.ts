import { cacheLife } from "next/cache";
import { normalize, type Catalog, type Item } from "./normalize";
import sources from "./sources.json";

export type { Item } from "./normalize";

// One entry per marketplace read (spec D7: starts with the official one only).
export type Fonte = Catalog["marketplace"] & Pick<Catalog, "total" | "descartados">;
export type CatalogIndex = { lidoEm: string; total: number; fontes: Fonte[]; itens: Item[] };

async function read({ repo, ref, path }: (typeof sources)[number], lidoEm: string) {
  const url = `https://raw.githubusercontent.com/${repo}/${ref}/${path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const c = normalize(await res.json(), repo, lidoEm);
  for (const d of c.descartados) console.warn(`[catalog] ${repo} entrada ${d.indice} descartada: ${d.motivo}`);
  return c;
}

// Built into the static output at `next build`, then regenerated in the background
// at most every 6 hours (spec D3/F6). raw.githubusercontent.com needs no token.
// If GitHub fails during a background refresh, the previous copy keeps being served;
// if it fails during the build, the build fails and the last deploy stays up.
export async function getCatalog(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });

  const lidoEm = new Date().toISOString();
  const lidos = await Promise.all(sources.map((s) => read(s, lidoEm)));
  const itens = lidos.flatMap((c) => c.itens).sort((a, b) => a.nome.localeCompare(b.nome));
  const fontes = lidos.map((c) => ({ ...c.marketplace, total: c.total, descartados: c.descartados }));
  return { lidoEm, total: itens.length, fontes, itens };
}
