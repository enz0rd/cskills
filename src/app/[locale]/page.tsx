import { Suspense } from "react";
import { getLocale } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import { categorias } from "@/lib/ui/categorias";
import { filtrar, ordemEfetiva, PADRAO } from "@/lib/ui/filtros";
import { Catalogo } from "@/components/catalogo";
import { Cabecalho, cartao, Contagem, Filtros, Grade, LOTE } from "@/components/lista";
import { wrap } from "@/components/site";
import { alternativas } from "@/lib/ui/alternativas";

export const generateMetadata = () => ({ alternates: alternativas("/") });

// Static: the first batch of the default view (score ≥ 1, best first, spec F1.2/F3.2) and the
// category counts are in the HTML (fast first paint). The browser then loads /api/catalog to
// search, filter and show more (spec D4), with the same filtrar().
export default async function Home() {
  const [c, locale] = await Promise.all([getCatalog(), getLocale()]);
  const padrao = filtrar(c.itens, PADRAO);
  const inicial = padrao.itens.slice(0, LOTE).map(cartao);
  const cats = categorias(c.itens, locale);
  return (
    <section aria-labelledby="titulo-lista" className={wrap}>
      <Cabecalho />
      <Suspense
        fallback={
          <>
            <Filtros categorias={cats} total={c.total} f={PADRAO} ordem={ordemEfetiva(PADRAO)} />
            <Contagem n={padrao.itens.length} ocultosZero={padrao.ocultosZero} />
            <Grade cartoes={inicial} />
          </>
        }
      >
        <Catalogo
          inicial={inicial}
          nInicial={padrao.itens.length}
          ocultosInicial={padrao.ocultosZero}
          total={c.total}
          categorias={cats}
        />
      </Suspense>
    </section>
  );
}
