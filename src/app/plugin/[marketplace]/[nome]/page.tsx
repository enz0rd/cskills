import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { rotulo } from "@/lib/ui/categorias";
import { acharPlugin, formatarData } from "@/lib/ui/plugin";
import { Comando, FocarAoAbrir, Voltar } from "@/components/detalhe";
import { btnContorno, btnPrimario, Etiqueta } from "@/components/lista";
import { wrap } from "@/components/site";

type Props = PageProps<"/plugin/[marketplace]/[nome]">;

const decod = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// Every item is prerendered at build. The page itself still looks the item up in the
// current catalog, so an item removed from the source gives 404 after the next
// 6-hour refresh, and unknown names render on demand into notFound() (spec F6.4).
export async function generateStaticParams() {
  const { itens } = await getCatalog();
  const params = itens.flatMap((i) => (i.tipo === "plugin" && i.marketplace ? [{ marketplace: i.marketplace.nome, nome: i.nome }] : []));
  // Cache Components rejects an empty list (empty index, e.g. offline build from the seed):
  // a placeholder that renders notFound().
  return params.length ? params : [{ marketplace: "_", nome: "_" }];
}

async function item(params: Props["params"]) {
  const { marketplace, nome } = await params;
  const c = await getCatalog();
  const i = acharPlugin(c, decod(marketplace), decod(nome));
  if (!i) notFound();
  return { i, lidoEm: c.lidoEm };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { i } = await item(params);
  return { title: i.titulo, description: i.descricao };
}

const novaAba = (
  <>
    <span className="sr-only"> (abre em nova aba)</span>
    <span aria-hidden> ↗</span>
  </>
);

export default async function Plugin({ params }: Props) {
  const { i, lidoEm } = await item(params);
  const [addMarketplace, instalar] = i.instalar;

  return (
    <article className={wrap}>
      <FocarAoAbrir id="titulo-plugin" />
      <Voltar />
      <div className="grid gap-x-12 gap-y-2 min-[960px]:grid-cols-[1fr_20rem]">
        <div className="min-w-0">
          <header>
            <p className="mt-4 mb-1 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              <Etiqueta categoria={i.categoria} />
              <span>Marketplace {i.marketplace?.nome}</span>
            </p>
            <h1 id="titulo-plugin" tabIndex={-1} className="text-[clamp(28px,6vw,40px)] leading-tight font-bold wrap-anywhere outline-none">
              {i.titulo}
            </h1>
            {i.autor && <p className="mt-1.5 text-muted-foreground">por {i.autor}</p>}
          </header>
          {i.descricao && <p className="mt-5 max-w-[68ch] text-[17px]">{i.descricao}</p>}

          <section aria-labelledby="como-instalar" className="mt-8 rounded-lg border bg-card p-4 min-[480px]:p-5">
            <h2 id="como-instalar" className="mb-1 text-xl font-bold">
              Como instalar
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">Cole no Claude Code, na ordem. O site não executa nada.</p>
            <ol className="m-0 grid list-none gap-4 p-0 [counter-reset:passo]">
              <Comando rotulo="Adicione o marketplace (só na primeira vez)" comando={addMarketplace} />
              <Comando rotulo="Instale o plugin" comando={instalar} />
            </ol>
          </section>

          {i.skills.length > 0 && (
            <section aria-labelledby="skills" className="mt-8">
              <h2 id="skills" className="mb-3 text-xl font-bold">
                Skills neste plugin
              </h2>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {i.skills.map((s) => (
                  <li key={s} className="rounded-sm border bg-card px-2.5 py-2 font-mono text-[13px] leading-none wrap-anywhere">
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside aria-label="Origem e dados" className="min-w-0 min-[960px]:pt-14">
          <div className="mt-8 flex flex-wrap gap-3 min-[960px]:mt-0 min-[960px]:flex-col">
            {i.origem.url && (
              <a href={i.origem.url} target="_blank" rel="noopener noreferrer" className={btnPrimario}>
                Ver origem{novaAba}
              </a>
            )}
            {i.homepage && (
              <a href={i.homepage} target="_blank" rel="noopener noreferrer" className={btnContorno}>
                Site{novaAba}
              </a>
            )}
          </div>
          <dl className="mt-8 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 border-t pt-4 text-sm min-[960px]:mt-4 min-[960px]:rounded-lg min-[960px]:border min-[960px]:p-4">
            <dt className="text-muted-foreground">Autor</dt>
            <dd className="wrap-anywhere">{i.autor ?? "Não informado"}</dd>
            <dt className="text-muted-foreground">Categoria</dt>
            <dd>{rotulo(i.categoria)}</dd>
            <dt className="text-muted-foreground">Fonte</dt>
            <dd className="wrap-anywhere">{i.fonteTier === "oficial" ? "Catálogo oficial" : i.fonteTier === "curada" ? "Comunidade (curada)" : "Descoberta"}</dd>
            <dt className="text-muted-foreground">Repositório</dt>
            <dd className="wrap-anywhere">{i.repositorio}</dd>
            <dt className="text-muted-foreground">Lido em</dt>
            <dd>
              <time dateTime={lidoEm}>{formatarData(lidoEm)}</time>
            </dd>
          </dl>
        </aside>
      </div>
    </article>
  );
}

