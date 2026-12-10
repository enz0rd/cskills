// Category labels (design handoff §5, §7.5). The source sends English values; the UI shows
// them in the page language. Unknown values show as they come, capitalised.
// null = "Sem categoria" / "Uncategorized".
import type { Item } from "../catalog/normalize.ts";
import pt from "../../i18n/pt.ts";
import en from "../../i18n/en.ts";
import type { Locale } from "../../i18n/routing.ts";

const ROTULOS = { pt: pt.categorias, en: en.categorias } as Record<Locale, Record<string, string>>;

// URL value for items with no category (?categoria=sem-categoria).
export const SEM_CATEGORIA = "sem-categoria";

export function rotulo(categoria: string | null, locale: Locale = "pt"): string {
  if (!categoria) return ROTULOS[locale].semCategoria;
  const r = categoria !== "semCategoria" && Object.hasOwn(ROTULOS[locale], categoria) ? ROTULOS[locale][categoria] : null;
  return r ?? categoria.charAt(0).toUpperCase() + categoria.slice(1);
}

export type Categoria = { valor: string; rotulo: string; total: number };

// Chip order: by label in the page language, "Sem categoria" last. "Todas" is added by the UI.
export function categorias(itens: Pick<Item, "categoria">[], locale: Locale = "pt"): Categoria[] {
  const n = new Map<string, number>();
  for (const i of itens) {
    const k = i.categoria ?? SEM_CATEGORIA;
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  const col = new Intl.Collator(locale === "pt" ? "pt-BR" : "en", { sensitivity: "base" });
  return [...n]
    .map(([valor, total]) => ({ valor, total, rotulo: valor === SEM_CATEGORIA ? rotulo(null, locale) : rotulo(valor, locale) }))
    .sort((a, b) =>
      a.valor === SEM_CATEGORIA ? 1 : b.valor === SEM_CATEGORIA ? -1 : col.compare(a.rotulo, b.rotulo),
    );
}

export const naCategoria = (i: Pick<Item, "categoria">, valor: string) =>
  valor === SEM_CATEGORIA ? !i.categoria : i.categoria === valor;
