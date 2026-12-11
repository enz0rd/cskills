// What the browser downloads to search and filter the list (GET /api/lista, spec D4, F2.1).
// Same shape as index.json so the list code is unchanged, without what only the detail page
// shows: install commands, origin, homepage, and the score reasons other than the gate
// (portaoDe). The description is cut to DESCRICAO_LISTA characters: the card shows two lines
// (line-clamp-2), and the full text was half of the download (spec NF-02: ≤ 300 KB gzip).
// GET /api/catalog keeps the whole index.
import type { CatalogIndex } from "./load.ts";
import type { Item } from "./normalize.ts";

export const DESCRICAO_LISTA = 120;

// Cut at the last space before the limit, with an ellipsis.
export function curta(s: string, max = DESCRICAO_LISTA): string {
  if (s.length <= max) return s;
  const corte = s.slice(0, max);
  const espaco = corte.lastIndexOf(" ");
  return `${(espaco > max * 0.6 ? corte.slice(0, espaco) : corte).replace(/[\s.,;:–—-]+$/, "")}…`;
}

export function enxugar(c: CatalogIndex): CatalogIndex {
  return {
    ...c,
    falhasDesde: undefined,
    fontes: c.fontes.map((f) => ({ ...f, descartados: [] })),
    itens: c.itens.map(
      (i): Item => ({
        ...i,
        id: "", // rebuilt by restaurar(): plugin "<nome>@<marketplace>", skill "<nome>@<repo>"
        titulo: i.titulo === i.nome ? "" : i.titulo,
        descricao: curta(i.descricao),
        origem: { tipo: "", url: null, sha: null },
        homepage: null,
        instalar: [],
        comandoInstalacao: "",
        caminho: "",
        seguranca: {
          nota: i.seguranca.nota,
          motivos: i.seguranca.motivos.filter((m) => m.tipo === "portao").map(({ codigo, tipo, pontos }) => ({ codigo, tipo, pontos })),
          analisadoEm: null,
          commit: null,
          rubricaVersao: i.seguranca.rubricaVersao,
          ...(i.seguranca.desatualizadoDesde ? { desatualizadoDesde: i.seguranca.desatualizadoDesde } : {}),
        },
      }),
    ),
  };
}

// Browser side of enxugar(): fills back the fields left empty to save bytes.
export function restaurar(c: CatalogIndex): CatalogIndex {
  for (const i of c.itens) {
    if (!i.id) i.id = `${i.nome}@${i.tipo === "plugin" ? i.marketplace?.nome : i.repositorio}`;
    if (!i.titulo) i.titulo = i.nome;
  }
  return c;
}
