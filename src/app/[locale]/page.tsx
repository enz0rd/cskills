import { Suspense } from "react";
import { getLocale } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import { categorias } from "@/lib/ui/categorias";
import { filtrar, ordemEfetiva, PADRAO } from "@/lib/ui/filtros";
import { Catalogo } from "@/components/catalogo";
import {
  Cabecalho,
  cartao,
  Contagem,
  Filtros,
  Grade,
  LOTE,
} from "@/components/lista";
import { wrap } from "@/components/site";
import { alternativas } from "@/lib/ui/alternativas";
import { Busca, CampoBusca } from "@/components/busca";
import DotGrid from "@/components/DotGrid";

export const generateMetadata = () => ({ alternates: alternativas("/") });

// Static: the first batch of the default view (score ≥ 1, best first, spec F1.2/F3.2) and the
// category counts (of that same default view, so a chip and the result count agree; critique F10) are in the HTML (fast first paint). The browser then loads /api/lista to
// search, filter and show more (spec D4), with the same filtrar().
export default async function Home() {
  const [c, locale] = await Promise.all([getCatalog(), getLocale()]);
  const padrao = filtrar(c.itens, PADRAO);
  const inicial = padrao.itens.slice(0, LOTE).map(cartao);
  const cats = categorias(padrao.itens, locale);
  return (
    <>
      {/* Dot grid behind the hero that reacts to the pointer; idle (no frames) when still. Dark theme only. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[44rem] [mask-image:linear-gradient(to_bottom,black_55%,transparent)] dark:block"
      >
        <DotGrid
            dotSize={3}
            gap={22}
            baseColor="#232838"
            activeColor="#8b74ff"
            proximity={120}
            glow={0.4}
            clickShock={false}
          />
      </div>
      <section aria-labelledby="titulo-lista" className={wrap}>
        <Cabecalho
          total={c.total}
          busca={
            <Suspense fallback={<CampoBusca grande />}>
              <Busca grande />
            </Suspense>
          }
        />
        <Suspense
          fallback={
            <>
              <Filtros
                categorias={cats}
                total={padrao.itens.length}
                f={PADRAO}
                ordem={ordemEfetiva(PADRAO)}
              />
              <Contagem
                n={padrao.itens.length}
                ocultosZero={padrao.ocultosZero}
              />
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
    </>
  );
}
