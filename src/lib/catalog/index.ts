import { readFileSync } from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { CatalogIndex } from "./load";
import { lerIndiceRemoto } from "./remoto";
import seed from "./index.seed.json";
import type { Item } from "./normalize";
import { acharPlugin, acharSkill } from "../ui/plugin";
import { enxugar } from "./lista";
import { comCategoria } from "./categoria";

export type { Item, FonteTier, TipoItem } from "./normalize";
export type { CatalogIndex, Fonte, Source } from "./load";
export type { Seguranca, Motivo } from "../seguranca/rubrica";

// index.json is written by the indexer (scripts/scan.ts). Order (F6.1, D3):
// 1. CSKILLS_INDEX_URL set (raw URL of index.json on the `data` branch, published by
//    .github/workflows/indexar.yml): that copy, if it answers and is valid for this rubric.
//    A new index then goes live at the next re-read, without a deploy.
// 2. The copy generated at build time (`prebuild`), src/lib/catalog/generated/index.json.
// 3. The empty seed (fresh checkout without prebuild).
// The site never calls GitHub otherwise.
async function ler(): Promise<CatalogIndex> {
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

// One read shared by the cached functions below for a few minutes, outside Next's cache.
// Each page keeps in its cache only what it uses: the whole index (several MB) cached inside
// every page made the build send gigabytes between workers ("RangeError: Invalid string length").
let memo: { em: number; p: Promise<CatalogIndex> } | null = null;
function carregar(): Promise<CatalogIndex> {
  if (!memo || Date.now() - memo.em > 5 * 60_000) memo = { em: Date.now(), p: ler().then(comCategoria) };
  return memo.p;
}

// Read again at most every 6 hours ('use cache').
// The whole index: the home page and GET /api/catalog.
export async function getCatalog(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  return carregar();
}

// The list the browser searches (GET /api/lista): the index without detail-only fields.
export async function getLista(): Promise<CatalogIndex> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  return enxugar(await carregar());
}

// What every page shows in the footer, plus the sources for the Sobre page.
export type Resumo = Pick<CatalogIndex, "geradoEm" | "lidoEm" | "comToken" | "fontes" | "total">;
export async function getResumo(): Promise<Resumo> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  const { geradoEm, lidoEm, comToken, fontes, total } = await carregar();
  return { geradoEm, lidoEm, comToken, fontes, total };
}

// One item for its detail page (null: not in the current index → 404).
export type Detalhe = { i: Item; lidoEm: string; comToken: boolean } | null;
export async function getPlugin(marketplace: string, nome: string): Promise<Detalhe> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  const c = await carregar();
  const i = acharPlugin(c, marketplace, nome);
  return i && { i, lidoEm: c.lidoEm, comToken: c.comToken };
}
export async function getSkill(repositorio: string, nome: string): Promise<Detalhe> {
  "use cache";
  cacheLife({ revalidate: 6 * 60 * 60 });
  const c = await carregar();
  const i = acharSkill(c, repositorio, nome);
  return i && { i, lidoEm: c.lidoEm, comToken: c.comToken };
}
