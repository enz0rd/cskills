import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog, getPlugin } from "@/lib/catalog";
import { paraPrerender } from "@/lib/catalog/prerender";
import { alternativas } from "@/lib/ui/alternativas";
import { hrefPlugin } from "@/lib/ui/plugin";
import { DetalheItem } from "@/components/item";

type Props = PageProps<"/[locale]/plugin/[marketplace]/[nome]">;

const decod = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// The most relevant plugins are prerendered at build, in both languages (prerender.ts); the
// rest render on their first visit. The page still looks the item up
// in the current catalog, so an item removed from the source gives 404 after the next 6-hour
// refresh, and unknown names render on demand into notFound() (spec F6.4).
export async function generateStaticParams() {
  const { itens } = await getCatalog();
  const params = paraPrerender(itens, "plugin").flatMap((i) => (i.marketplace ? [{ marketplace: i.marketplace.nome, nome: i.nome }] : []));
  // Cache Components rejects an empty list (empty index, e.g. offline build from the seed):
  // a placeholder that renders notFound().
  return params.length ? params : [{ marketplace: "_", nome: "_" }];
}

async function item(params: Props["params"]) {
  const { marketplace, nome } = await params;
  const d = await getPlugin(decod(marketplace), decod(nome));
  if (!d) notFound();
  return d;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { i } = await item(params);
  return { title: i.titulo, description: i.descricao, alternates: alternativas(hrefPlugin(i)) };
}

export default async function Plugin({ params }: Props) {
  const { i, lidoEm, comToken } = await item(params);
  return <DetalheItem i={i} lidoEm={lidoEm} comToken={comToken} />;
}
