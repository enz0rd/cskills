// Which detail pages are prerendered at build (generateStaticParams). With thousands of items,
// prerendering every page in both languages makes the build too slow, so only the first
// MAX_PRERENDER items of each kind are built ahead: official source first, then curated, then
// discovered; within that, higher score first. Every other page renders on its first visit and
// is cached (the routes look items up in the current catalog, so nothing else changes).
import type { FonteTier, Item } from "./normalize.ts";

export const MAX_PRERENDER = 400;

const ORDEM: Record<FonteTier, number> = { oficial: 0, curada: 1, descoberta: 2 };

export function paraPrerender<T extends Pick<Item, "id" | "tipo" | "fonteTier" | "seguranca">>(itens: T[], tipo: Item["tipo"], max = MAX_PRERENDER): T[] {
  return itens
    .filter((i) => i.tipo === tipo)
    .sort((a, b) => ORDEM[a.fonteTier] - ORDEM[b.fonteTier] || (b.seguranca.nota ?? -1) - (a.seguranca.nota ?? -1) || a.id.localeCompare(b.id))
    .slice(0, max);
}
