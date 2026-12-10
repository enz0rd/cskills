// Reads every source and merges them. Pure apart from the injected `fetchImpl` (and the
// optional skills-repo reader), so tests run it offline with a fake fetch.
import { fonteTierDe, normalize, porTitulo, type Catalog, type FonteTier, type Item } from "./normalize.ts";

// One entry of sources.json.
// tipo "marketplace": a marketplace.json (official or third party), read from raw.githubusercontent.com.
// tipo "skills-repo": a repository of SKILL.md folders (read by the indexer from the repository tarball).
// obrigatoria: if it fails with no previous copy, the whole read fails (the build stops).
export type Source = {
  tipo: "marketplace" | "skills-repo";
  repo: string; // "owner/name"
  ref: string;
  path?: string; // marketplace: path of marketplace.json; skills-repo: folder holding the skills
  obrigatoria?: boolean;
  fonteTier?: FonteTier; // default: oficial for the official repo, curada otherwise; descoberta for code search
};

export type LerSkills = (src: Source, lidoEm: string) => Promise<Catalog>;

// ok: read now. desatualizada: this read failed, the previous good copy is served
// with its old lidoEm (spec F6.3). erro: failed and no copy, so 0 items.
export type Fonte = {
  nome: string;
  repo: string;
  tipo: Source["tipo"];
  estado: "ok" | "desatualizada" | "erro";
  erro: string | null;
  lidoEm: string | null;
  total: number;
  descartados: Catalog["descartados"];
};

// What loadIndex returns: the sources read and merged, before scores.
export type Leitura = { lidoEm: string; total: number; fontes: Fonte[]; itens: Item[] };

// index.json, written by scripts/scan.ts and served by getCatalog() and GET /api/catalog.
export type CatalogIndex = Leitura & {
  geradoEm: string | null; // when the indexer ran (null: seed, never ran)
  rubricaVersao: number; // rubric used for every item's score
  comToken: boolean; // GitHub token present: source 3 and full repository health on (D13)
  falhasDesde?: Record<string, string>; // F6.5: chave(item) → start of its failure streak (indexer state)
};

export const key = (s: Source) => `${s.tipo}:${s.repo}:${s.path ?? ""}`;

async function read(src: Source, lidoEm: string, fetchImpl: typeof fetch, lerSkills?: LerSkills): Promise<Catalog> {
  if (src.tipo === "marketplace") {
    const url = `https://raw.githubusercontent.com/${src.repo}/${src.ref}/${src.path}`;
    const res = await fetchImpl(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    const c = normalize(await res.json(), src.repo, lidoEm, src.fonteTier ?? fonteTierDe(src.repo), src.ref);
    for (const d of c.descartados) console.warn(`[catalog] ${src.repo} entrada ${d.indice} descartada: ${d.motivo}`);
    return c;
  }
  if (src.tipo === "skills-repo" && lerSkills) return lerSkills(src, lidoEm);
  throw new Error(`tipo ${src.tipo} ainda não suportado`);
}

// Sources are read in parallel and independently: one failing never drops the others.
// lastGood (one copy per source) is updated in place.
export async function loadIndex(
  sources: Source[],
  lastGood: Map<string, Catalog>,
  fetchImpl: typeof fetch,
  agora: string,
  lerSkills?: LerSkills,
): Promise<Leitura> {
  const results = await Promise.allSettled(sources.map((s) => read(s, agora, fetchImpl, lerSkills)));

  const lidos = results.map((r, i): { c: Catalog | null; fonte: Fonte } => {
    const src = sources[i];
    const base = { repo: src.repo, tipo: src.tipo };
    if (r.status === "fulfilled") {
      lastGood.set(key(src), r.value);
      return { c: r.value, fonte: fonte(r.value, base, "ok", null) };
    }
    const erro = String(r.reason instanceof Error ? r.reason.message : r.reason);
    const prev = lastGood.get(key(src));
    if (prev) {
      console.warn(`[catalog] ${src.repo}: ${erro}; servindo cópia de ${prev.lidoEm}`);
      return { c: prev, fonte: fonte(prev, base, "desatualizada", erro) };
    }
    if (src.obrigatoria) throw new Error(`fonte obrigatória ${src.repo}: ${erro}`);
    console.warn(`[catalog] ${src.repo}: ${erro}; fonte ignorada`);
    const nome = src.repo.split("/")[1] ?? src.repo;
    return { c: null, fonte: { nome, ...base, estado: "erro", erro, lidoEm: null, total: 0, descartados: [] } };
  });

  // Sources are in priority order (official first). An id already taken by an earlier
  // source (same marketplace name and plugin name) is dropped from the later one.
  const vistos = new Set<string>();
  const itens: Item[] = [];
  for (const { c, fonte } of lidos) {
    for (const item of c?.itens ?? []) {
      if (vistos.has(item.id)) {
        // indice -1: the position in the source file is not kept on Item; the reason names the id.
        fonte.descartados = [...fonte.descartados, { indice: -1, motivo: `id já usado por outra fonte: ${item.id}` }];
        fonte.total--;
        continue;
      }
      vistos.add(item.id);
      itens.push(item);
    }
  }
  itens.sort(porTitulo);
  const fontes = lidos.map(({ fonte }) => fonte);
  // The index is as old as its oldest source that has data.
  const lidoEm = fontes.flatMap((f) => (f.lidoEm ? [f.lidoEm] : [])).sort()[0] ?? agora;
  return { lidoEm, total: itens.length, fontes, itens };
}

function fonte(
  c: Catalog,
  base: Pick<Fonte, "repo" | "tipo">,
  estado: Fonte["estado"],
  erro: string | null,
): Fonte {
  return { nome: c.marketplace?.nome ?? base.repo.split("/")[1] ?? base.repo, ...base, estado, erro, lidoEm: c.lidoEm, total: c.total, descartados: c.descartados };
}