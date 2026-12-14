// Which detail pages are prerendered at build (generateStaticParams). Set to 0: every detail page
// renders on its first visit and is cached (revalidate 6h), so a deploy stores no copy of the
// catalog's pages. Before, each page showed the index's read time ("Lido em"), which changes on
// every indexer run, so the 400 per language were rewritten and stored again on every deploy
// (~300 MB each). shortcut: first visit to a page renders it (slower once), upgrade by raising
// this number if cold renders become a problem.
import type { FonteTier, Item } from "./normalize.ts";

export const MAX_PRERENDER = 0;

const ORDEM: Record<FonteTier, number> = { oficial: 0, curada: 1, descoberta: 2 };

export function paraPrerender<T extends Pick<Item, "id" | "tipo" | "fonteTier" | "seguranca">>(itens: T[], tipo: Item["tipo"], max = MAX_PRERENDER): T[] {
  return itens
    .filter((i) => i.tipo === tipo)
    .sort((a, b) => ORDEM[a.fonteTier] - ORDEM[b.fonteTier] || (b.seguranca.nota ?? -1) - (a.seguranca.nota ?? -1) || a.id.localeCompare(b.id))
    .slice(0, max);
}
