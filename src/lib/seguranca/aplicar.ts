// Attaches the scores computed by the indexer (scripts/scan.ts) to the items read from the
// sources. Pure, so it is tested offline.
import type { Leitura } from "../catalog/load.ts";
import type { Item } from "../catalog/normalize.ts";
import { RUBRICA_VERSAO, type Codigo, type Seguranca } from "./rubrica.ts";

export type Resultado = {
  rubricaVersao: number;
  itens: Record<string, Seguranca>; // key: chave(item)
};

export const VAZIO: Resultado = { rubricaVersao: RUBRICA_VERSAO, itens: {} };

// Scores are per source repository (the marketplace repo for plugins, the skills repo for
// skills): an impostor source reusing a marketplace name never borrows another's score.
export const chave = (i: Pick<Item, "id" | "repositorio" | "marketplace">) =>
  `${i.marketplace?.repo ?? i.repositorio}#${i.id}`;

export const naoAvaliado = (codigo: Codigo, base: Partial<Seguranca> = {}): Seguranca => ({
  nota: null,
  motivos: [{ codigo, tipo: "info", pontos: 0 }],
  analisadoEm: base.analisadoEm ?? null,
  commit: base.commit ?? null,
  rubricaVersao: RUBRICA_VERSAO,
});

export function aplicar<T extends Leitura>(idx: T, r: Resultado): T {
  const atual = r.rubricaVersao === RUBRICA_VERSAO;
  const itens = idx.itens.map((item) => {
    const s = atual ? r.itens[chave(item)] : undefined;
    let seguranca: Seguranca;
    if (!s || s.rubricaVersao !== RUBRICA_VERSAO) seguranca = naoAvaliado("nao-avaliado-sem-analise");
    // The score is valid for one commit; the source now pins another one.
    else if (item.origem.sha && s.commit && item.origem.sha !== s.commit) seguranca = naoAvaliado("nao-avaliado-commit-mudou", s);
    else seguranca = s;
    return { ...item, seguranca };
  });
  return { ...idx, itens };
}
