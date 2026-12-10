// Shared e2e helpers. Expected lists come from the app's own pure modules (filtros, busca),
// so the tests check the screen against the spec'd rules, not a copy of them.
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import type { CatalogIndex } from "../src/lib/catalog/load.ts";
import type { Item } from "../src/lib/catalog/normalize.ts";
import { filtrar, lerFiltro } from "../src/lib/ui/filtros.ts";
import { criarBusca } from "../src/lib/ui/busca.ts";
import { hrefItem } from "../src/lib/ui/plugin.ts";

export type { Item };

export async function indice(request: APIRequestContext): Promise<CatalogIndex> {
  const res = await request.get("/api/catalog");
  expect(res.status()).toBe(200);
  return res.json();
}

// What the list should show for a query string ("" = default view).
export function esperado(c: CatalogIndex, qs = "") {
  const f = lerFiltro(new URLSearchParams(qs));
  return filtrar(c.itens, f, f.q ? criarBusca(c.itens)(f.q) : null);
}

export const href = (i: Item, locale = "pt") => `/${locale}${hrefItem(i)}`;
export const cartoes = (page: Page) => page.locator("#lista > li");
export const titulos = (page: Page) => page.locator("#lista h2 a");
export const contagem = (page: Page) => page.getByRole("status").first();
export const busca = (page: Page, rotulo = "Buscar plugins e skills") => page.getByRole("searchbox", { name: rotulo });
export const fmt = (n: number, locale = "pt") => n.toLocaleString(locale === "pt" ? "pt-BR" : "en-US");
export const textoContagem = (n: number, locale = "pt") =>
  `${fmt(n, locale)} ${locale === "pt" ? (n === 1 ? "item" : "itens") : n === 1 ? "item" : "items"}`;

// Open the list and wait until the browser has the index (search works from then on).
export async function abrirLista(page: Page, url = "/pt") {
  const carregou = page.waitForResponse("**/api/catalog");
  await page.goto(url);
  await carregou;
}

export async function buscar(page: Page, termo: string) {
  await busca(page).fill(termo);
  await expect(page).toHaveURL(new RegExp(`[?&]q=${encodeURIComponent(termo).replace(/%20/g, "\\+")}`));
}

export const semRolagemHorizontal = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
