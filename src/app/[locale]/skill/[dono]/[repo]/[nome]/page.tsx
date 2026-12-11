import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { paraPrerender } from "@/lib/catalog/prerender";
import { alternativas } from "@/lib/ui/alternativas";
import { acharSkill, hrefSkill } from "@/lib/ui/plugin";
import { DetalheItem } from "@/components/item";

type Props = PageProps<"/[locale]/skill/[dono]/[repo]/[nome]">;

const decod = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// Spec F4.1: a loose skill (no marketplace) lives at /skill/<dono>/<repo>/<nome>.
// Same rules as the plugin page: prerendered, looked up in the current catalog, 404 if gone.
export async function generateStaticParams() {
  const { itens } = await getCatalog();
  const params = paraPrerender(itens, "skill").map((i) => {
    const [dono, repo] = i.repositorio.split("/");
    return { dono, repo, nome: i.nome };
  });
  // The current index may have no skills: a placeholder that renders notFound().
  return params.length ? params : [{ dono: "_", repo: "_", nome: "_" }];
}

async function item(params: Props["params"]) {
  const { dono, repo, nome } = await params;
  const c = await getCatalog();
  const i = acharSkill(c, `${decod(dono)}/${decod(repo)}`, decod(nome));
  if (!i) notFound();
  return { i, c };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { i } = await item(params);
  return { title: i.titulo, description: i.descricao, alternates: alternativas(hrefSkill(i)) };
}

export default async function Skill({ params }: Props) {
  const { i, c } = await item(params);
  return <DetalheItem i={i} lidoEm={c.lidoEm} comToken={c.comToken} />;
}
