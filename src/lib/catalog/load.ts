// Reads every source and merges them. Pure apart from the injected `fetchImpl`,
// so tests run it offline with a fake fetch.
import { normalize, type Catalog, type Item } from "./normalize.ts";

export type Source = { repo: string; ref: string; path: string };

// One entry per marketplace read. desatualizada: the last read failed and the
// previous good copy (with its old lidoEm) is being served (spec F6.3).
export type Fonte = Catalog["marketplace"] &
  Pick<Catalog, "lidoEm" | "total" | "descartados"> & { desatualizada: boolean };

export type CatalogIndex = { lidoEm: string; total: number; fontes: Fonte[]; itens: Item[] };

async function read(src: Source, lidoEm: string, fetchImpl: typeof fetch): Promise<Catalog> {
  const url = `https://raw.githubusercontent.com/${src.repo}/${src.ref}/${src.path}`;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const c = normalize(await res.json(), src.repo, lidoEm);
  for (const d of c.descartados) console.warn(`[catalog] ${src.repo} entrada ${d.indice} descartada: ${d.motivo}`);
  return c;
}

// lastGood is updated in place. A failed source falls back to its last good copy;
// with no copy yet (first read, e.g. at build) the error propagates and the build fails.
export async function loadIndex(
  sources: Source[],
  lastGood: Map<string, Catalog>,
  fetchImpl: typeof fetch,
  agora: string,
): Promise<CatalogIndex> {
  const lidos = await Promise.all(
    sources.map(async (src) => {
      try {
        const c = await read(src, agora, fetchImpl);
        lastGood.set(src.repo, c);
        return { c, desatualizada: false };
      } catch (err) {
        const prev = lastGood.get(src.repo);
        if (!prev) throw err;
        console.warn(`[catalog] ${src.repo}: ${err}; servindo cópia de ${prev.lidoEm}`);
        return { c: prev, desatualizada: true };
      }
    }),
  );
  const itens = lidos.flatMap(({ c }) => c.itens).sort((a, b) => a.nome.localeCompare(b.nome));
  const fontes = lidos.map(({ c, desatualizada }) => ({
    ...c.marketplace,
    lidoEm: c.lidoEm,
    total: c.total,
    descartados: c.descartados,
    desatualizada,
  }));
  // The index is as old as its oldest source.
  const lidoEm = fontes.map((f) => f.lidoEm).sort()[0] ?? agora;
  return { lidoEm, total: itens.length, fontes, itens };
}
