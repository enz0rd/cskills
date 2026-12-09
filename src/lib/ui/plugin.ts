import type { CatalogIndex } from "../catalog/load.ts";
import type { Item } from "../catalog/normalize.ts";

export const hrefPlugin = (i: Pick<Item, "nome" | "marketplace">) =>
  `/plugin/${encodeURIComponent(i.marketplace.nome)}/${encodeURIComponent(i.nome)}`;

// Detail lookup against the current catalog (spec F6.4): a removed item gives null → 404.
export const acharPlugin = (c: Pick<CatalogIndex, "itens">, marketplace: string, nome: string): Item | null =>
  c.itens.find((i) => i.marketplace.nome === marketplace && i.nome === nome) ?? null;

// One formatter for every date on the site, fixed time zone so server and browser agree.
const fmt = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
export const formatarData = (iso: string) => `${fmt.format(new Date(iso))} (horário de Brasília)`;
