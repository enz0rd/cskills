// Security score helpers for the UI (spec F7, D11). Pure, so `node --test` runs it.
import { ROTULOS, type Codigo, type Motivo, type Seguranca } from "../seguranca/rubrica.ts";
import type { Locale } from "../../i18n/routing.ts";

// Color band. "none" (not rated) is neutral grey, neither good nor bad (D11).
export type Faixa = "good" | "warn" | "high" | "bad" | "none";
export const faixa = (n: Seguranca["nota"]): Faixa =>
  n == null ? "none" : n >= 4 ? "good" : n === 3 ? "warn" : n === 2 ? "high" : "bad";

// Message key of the short label: nota.n5 … nota.n0, nota.nulo.
export const chaveNivel = (n: Seguranca["nota"]) => (n == null ? "nulo" : (`n${n}` as const));

// Reason text in the page language, straight from the rubric (one source of truth).
export const textoMotivo = (codigo: Codigo | string, locale: Locale): string => {
  const r = (ROTULOS as Record<string, readonly [string, string]>)[codigo];
  return r ? r[locale === "pt" ? 0 : 1] : codigo;
};

// The gate that set the score to 0 (F4.5a), if any.
export const portaoDe = (s: Pick<Seguranca, "motivos">): Motivo | undefined => s.motivos.find((m) => m.tipo === "portao");

export const commitCurto = (sha: string | null) => (sha ? sha.slice(0, 7) : null);
