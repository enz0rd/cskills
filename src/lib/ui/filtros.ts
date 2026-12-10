// List filters and order (spec F1.2, F3). Pure, so `node --test` runs it, and the server's
// first batch uses the same function as the browser (no flash on hydration).
import { porTitulo, type FonteTier, type Item, type TipoItem } from "../catalog/normalize.ts";
import { naCategoria } from "./categorias.ts";

export type Ordem = "rel" | "nota" | "nota-asc" | "nome";
export type Filtro = {
  q: string;
  categoria: string; // "" = all
  notaMin: number; // 0..5; default 1 hides score 0 (P-15)
  semNota: boolean; // include "Não avaliado"; default true
  tipo: TipoItem | "";
  fonte: FonteTier | "";
  ordem: Ordem | ""; // "" = default: relevance with a search, score otherwise
};

export const PADRAO: Filtro = { q: "", categoria: "", notaMin: 1, semNota: true, tipo: "", fonte: "", ordem: "" };

type Leitor = { get(k: string): string | null };

const um = <T extends string>(v: string | null, ok: readonly T[]): T | "" => (ok.includes(v as T) ? (v as T) : "");

// URL → filter. Unknown values fall back to the default.
export function lerFiltro(sp: Leitor): Filtro {
  const n = Number(sp.get("notaMin"));
  return {
    q: (sp.get("q") ?? "").trim(),
    categoria: sp.get("categoria") ?? "",
    notaMin: sp.get("notaMin") !== null && Number.isInteger(n) && n >= 0 && n <= 5 ? n : 1,
    semNota: sp.get("semNota") !== "0",
    tipo: um(sp.get("tipo"), ["plugin", "skill"] as const),
    fonte: um(sp.get("fonte"), ["oficial", "curada", "descoberta"] as const),
    ordem: um(sp.get("ordem"), ["rel", "nota", "nota-asc", "nome"] as const),
  };
}

// Filter → URL values; defaults are left out ("" deletes the key).
export function paraParametros(f: Partial<Filtro>): Record<string, string> {
  const r: Record<string, string> = {};
  if ("q" in f) r.q = f.q ?? "";
  if ("categoria" in f) r.categoria = f.categoria ?? "";
  if ("notaMin" in f) r.notaMin = f.notaMin === 1 ? "" : String(f.notaMin);
  if ("semNota" in f) r.semNota = f.semNota ? "" : "0";
  if ("tipo" in f) r.tipo = f.tipo ?? "";
  if ("fonte" in f) r.fonte = f.fonte ?? "";
  if ("ordem" in f) r.ordem = f.ordem ?? "";
  return r;
}

export const ordemEfetiva = (f: Pick<Filtro, "q" | "ordem">): Ordem => f.ordem || (f.q ? "rel" : "nota");

// F1.2: 5..1, then 0, then not rated. Ascending: 0..5, then not rated.
const rankDesc = (i: Item) => (i.seguranca.nota == null ? -2 : i.seguranca.nota === 0 ? -1 : i.seguranca.nota);
const rankAsc = (i: Item) => (i.seguranca.nota == null ? 99 : i.seguranca.nota);

export const filtrado = (f: Filtro) =>
  Boolean(f.q || f.categoria || f.tipo || f.fonte || f.notaMin !== 1 || !f.semNota);

// `porBusca`: ids from the search, best first (null = no search). Returns the items to show
// and how many score-0 items the minimum-score filter hid (for "3 itens com nota 0 ocultos").
export function filtrar(itens: Item[], f: Filtro, porBusca: string[] | null = null): { itens: Item[]; ocultosZero: number } {
  let base = itens;
  if (porBusca) {
    const porId = new Map(itens.map((i) => [i.id, i]));
    base = porBusca.flatMap((id) => porId.get(id) ?? []);
  }
  const resto = base.filter(
    (i) => (!f.categoria || naCategoria(i, f.categoria)) && (!f.tipo || i.tipo === f.tipo) && (!f.fonte || i.fonteTier === f.fonte),
  );
  const nota = (i: Item) => (i.seguranca.nota == null ? f.semNota : i.seguranca.nota >= f.notaMin);
  const r = resto.filter(nota);
  const ocultosZero = f.notaMin >= 1 ? resto.filter((i) => i.seguranca.nota === 0).length : 0;
  const ordem = ordemEfetiva(f);
  if (ordem === "nome") r.sort(porTitulo);
  else if (ordem === "nota") r.sort((a, b) => rankDesc(b) - rankDesc(a) || porTitulo(a, b));
  else if (ordem === "nota-asc") r.sort((a, b) => rankAsc(a) - rankAsc(b) || porTitulo(a, b));
  // "rel" keeps the search order; with no search it is the index order (by name).
  return { itens: r, ocultosZero };
}
