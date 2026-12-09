import Link from "next/link";
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog";
import { formatarData } from "@/lib/ui/plugin";
import { Busca, CampoBusca } from "./busca";

const wrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-6";
export { wrap };

export function SiteHeader() {
  return (
    <>
      <a
        href="#conteudo"
        className="absolute -top-16 left-2 z-50 rounded-sm bg-primary px-3.5 py-2.5 font-semibold text-primary-foreground no-underline focus:top-2"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className={`${wrap} flex min-h-[68px] flex-wrap items-center gap-4 py-3`}>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight no-underline">
            cskills
            <span className="rounded-full bg-muted px-2 py-[3px] text-[11px] font-semibold tracking-normal text-muted-foreground">
              não oficial
            </span>
          </Link>
          <Suspense fallback={<CampoBusca />}>
            <Busca />
          </Suspense>
        </div>
      </header>
    </>
  );
}

export async function SiteFooter() {
  const { lidoEm } = await getCatalog();
  return (
    <footer className="border-t py-5 text-[13px] text-muted-foreground">
      <div className={`${wrap} flex flex-wrap items-center gap-x-5 gap-y-2`}>
        <span>
          Dados atualizados em <time dateTime={lidoEm}>{formatarData(lidoEm)}</time>
        </span>
        <Link href="/sobre" className="inline-flex min-h-11 min-w-11 items-center justify-center px-1">
          Sobre
        </Link>
        <span>Site não oficial, sem vínculo com a Anthropic.</span>
      </div>
    </footer>
  );
}
