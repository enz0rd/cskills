import type { CatalogIndex } from "../catalog/load.ts";
import type { Item } from "../catalog/normalize.ts";

// Detail lookup against the current catalog (spec F6.4): a removed item gives null → 404.
// Plugin URL: /plugin/<marketplace name>/<name> (F4.1), the pair `/plugin install` uses.
export const acharPlugin = (c: Pick<CatalogIndex, "itens">, marketplace: string, nome: string): Item | null =>
  c.itens.find((i) => i.tipo === "plugin" && i.marketplace?.nome === marketplace && i.nome === nome) ?? null;

// Skill URL: /skill/<owner>/<repo>/<name> (F4.1).
export const acharSkill = (c: Pick<CatalogIndex, "itens">, repositorio: string, nome: string): Item | null =>
  c.itens.find((i) => i.tipo === "skill" && i.repositorio === repositorio && i.nome === nome) ?? null;

export const hrefPlugin = (i: Pick<Item, "nome" | "marketplace">) =>
  `/plugin/${encodeURIComponent(i.marketplace?.nome ?? "")}/${encodeURIComponent(i.nome)}`;

export const hrefSkill = (i: Pick<Item, "nome" | "repositorio">) =>
  `/skill/${i.repositorio.split("/").map(encodeURIComponent).join("/")}/${encodeURIComponent(i.nome)}`;

// One formatter for every date on the site, fixed time zone so server and browser agree.
const fmtPt = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
const fmtEn = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
export const formatarData = (iso: string, locale: "pt" | "en" = "pt") =>
  locale === "pt" ? `${fmtPt.format(new Date(iso))} (horário de Brasília)` : `${fmtEn.format(new Date(iso))} (Brasília time)`;

