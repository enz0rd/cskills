import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog";
import { categorias } from "@/lib/ui/categorias";
import { Catalogo } from "@/components/catalogo";
import { Cabecalho, cartao, Contagem, Filtros, Grade, LOTE } from "@/components/lista";
import { wrap } from "@/components/site";

// Static: the first batch and the category counts are in the HTML (fast first paint).
// The browser then loads /api/catalog to search, filter and show more (spec D4).
export default async function Home() {
  const c = await getCatalog();
  const inicial = c.itens.slice(0, LOTE).map(cartao);
  const cats = categorias(c.itens);
  return (
    <section aria-labelledby="titulo-lista" className={wrap}>
      <Cabecalho />
      <Suspense
        fallback={
          <>
            <Filtros categorias={cats} total={c.total} ativa="" />
            <Contagem mostrados={c.total} total={c.total} filtrado={false} />
            <Grade cartoes={inicial} />
          </>
        }
      >
        <Catalogo inicial={inicial} total={c.total} categorias={cats} />
      </Suspense>
    </section>
  );
}
