// Client-side search (spec D4, F2). Pure, so `node --test` runs it.
import MiniSearch from "minisearch";
import type { Item } from "../catalog/normalize.ts";
import { rotulo } from "./categorias.ts";

// Typo tolerance by term length (god's decision for F2.3): 5+ letters → 2 edits
// (Levenshtein counts the swap in "figam" → "figma" as 2), 3–4 → 1, shorter → 0.
export const fuzzy = (termo: string) => (termo.length >= 5 ? 2 : termo.length >= 3 ? 1 : 0);

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

type Doc = { id: string; titulo: string; nome: string; descricao: string; autor: string; categoria: string; skills: string; repositorio: string };

export function criarBusca(itens: Item[]) {
  const ms = new MiniSearch<Doc>({
    fields: ["titulo", "nome", "skills", "categoria", "autor", "repositorio", "descricao"],
    processTerm: (t) => semAcento(t) || null,
    searchOptions: {
      boost: { titulo: 3, nome: 3, skills: 1.5, categoria: 1.5 }, // F2.2: name weighs most
      prefix: true, // F2.4
      fuzzy,
      combineWith: "AND",
      // Exact beats prefix beats typo: "test" lists playwright before "best" practices.
      weights: { prefix: 0.5, fuzzy: 0.1 },
    },
  });
  ms.addAll(
    itens.map((i) => ({
      id: i.id,
      titulo: i.titulo,
      nome: i.nome,
      descricao: i.descricao,
      autor: i.autor ?? "",
      // Both languages, so "segurança" and "security" find the same items on either page.
      categoria: i.categoria ? `${i.categoria} ${rotulo(i.categoria, "pt")} ${rotulo(i.categoria, "en")}` : `${rotulo(null, "pt")} ${rotulo(null, "en")}`,
      repositorio: i.repositorio.replace("/", " "),
      skills: i.skills.join(" "),
    })),
  );
  // Ids, best match first.
  return (q: string): string[] => ms.search(q.trim()).map((r) => r.id as string);
}
