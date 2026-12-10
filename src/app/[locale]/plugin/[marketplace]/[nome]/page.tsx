import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { alternativas } from "@/lib/ui/alternativas";
import { acharPlugin, hrefPlugin } from "@/lib/ui/plugin";
import { DetalheItem } from "@/components/item";

type Props = PageProps<"/[locale]/plugin/[marketplace]/[nome]">;

const decod = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// Every plugin is prerendered at build, in both languages. The page still looks the item up
// in the current catalog, so an item removed from the source gives 404 after the next 6-hour
// refresh, and unknown names render on demand into notFound() (spec F6.4).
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
  return { i, c };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { i } = await item(params);
  return { title: i.titulo, description: i.descricao, alternates: alternativas(hrefPlugin(i)) };
}

export default async function Plugin({ params }: Props) {
  const { i, c } = await item(params);
  return <DetalheItem i={i} lidoEm={c.lidoEm} comToken={c.comToken} />;
}
