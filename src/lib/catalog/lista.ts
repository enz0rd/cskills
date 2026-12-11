// What the browser downloads to search and filter the list (GET /api/lista, spec D4, F2.1).
// Same shape as index.json so the list code is unchanged, without what only the detail page
// shows: install commands, origin, homepage, and the score reasons other than the gate
// (portaoDe). GET /api/catalog keeps the whole index.
import type { CatalogIndex } from "./load.ts";
import type { Item } from "./normalize.ts";

export function enxugar(c: CatalogIndex): CatalogIndex {
  return {
    ...c,
    falhasDesde: undefined,
    fontes: c.fontes.map((f) => ({ ...f, descartados: [] })),
    itens: c.itens.map(
      (i): Item => ({
        ...i,
        origem: { tipo: i.origem.tipo, url: null, sha: null },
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
