// Category labels (design handoff §5). The source sends English values; the UI shows
// Portuguese. Unknown values show as they come, capitalised. null = "Sem categoria".
import type { Item } from "../catalog/normalize.ts";

const ROTULOS: Record<string, string> = {
  automation: "Automação",
  database: "Banco de dados",
  deployment: "Publicação",
  design: "Design",
  development: "Desenvolvimento",
  learning: "Aprendizado",
  location: "Localização",
  math: "Matemática",
  migration: "Migração",
  monitoring: "Monitoramento",
  productivity: "Produtividade",
  security: "Segurança",
  testing: "Testes",
};

// URL value for items with no category (?categoria=sem-categoria).
export const SEM_CATEGORIA = "sem-categoria";

export function rotulo(categoria: string | null): string {
  if (!categoria) return "Sem categoria";
  return ROTULOS[categoria] ?? categoria.charAt(0).toUpperCase() + categoria.slice(1);
}

export type Categoria = { valor: string; rotulo: string; total: number };

// Chip order: by Portuguese label, "Sem categoria" last. "Todas" is added by the UI.
export function categorias(itens: Pick<Item, "categoria">[]): Categoria[] {
  const n = new Map<string, number>();
  for (const i of itens) {
    const k = i.categoria ?? SEM_CATEGORIA;
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  const col = new Intl.Collator("pt-BR", { sensitivity: "base" });
  return [...n]
    .map(([valor, total]) => ({ valor, total, rotulo: valor === SEM_CATEGORIA ? "Sem categoria" : rotulo(valor) }))
    .sort((a, b) =>
      a.valor === SEM_CATEGORIA ? 1 : b.valor === SEM_CATEGORIA ? -1 : col.compare(a.rotulo, b.rotulo),
    );
}

export const naCategoria = (i: Pick<Item, "categoria">, valor: string) =>
  valor === SEM_CATEGORIA ? !i.categoria : i.categoria === valor;
