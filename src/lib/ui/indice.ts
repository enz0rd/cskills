"use client";
// The browser loads the list once (GET /api/lista: the index without detail-only fields,
// prerendered) to search and filter without the server (spec D4, F2.1). One request per page load.
import type { CatalogIndex } from "@/lib/catalog";
import { restaurar } from "@/lib/catalog/lista";

let pedido: Promise<CatalogIndex> | null = null;

export function carregarIndice(): Promise<CatalogIndex> {
  pedido ??= fetch("/api/lista").then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json().then(restaurar);
  });
  pedido.catch(() => (pedido = null)); // "Tentar de novo" fetches again
  return pedido;
}

// Keys in sessionStorage so "← Todos os itens" returns to the same list and card.
export const LISTA = "cskills:lista";
export const ABERTO = "cskills:aberto";

// Search box ↔ list: the URL (?q=, ?categoria=, ?notaMin=, …) is the shared state.
// The path (/pt or /en) is kept.
export function trocarParametros(muda: Record<string, string>) {
  const p = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(muda)) {
    if (v) p.set(k, v);
    else p.delete(k);
  }
  const qs = p.toString();
  // replaceState: no history entry per keystroke, and no request to the server (F2.1).
  window.history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
}
