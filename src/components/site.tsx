import Link from "next/link";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { useLocale, useTranslations } from "next-intl";
import { getResumo } from "@/lib/catalog";
import { L } from "@/i18n/routing";
import { formatarData } from "@/lib/ui/plugin";
import { Busca, CampoBusca } from "./busca";
import { LogoHorizontal } from "./marca";
import { Idioma, IdiomaComBusca } from "./idioma";

const wrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-6";
export { wrap };

// New sources go through review: the "nova-fonte" issue form, approved by label (workflow aprovar.yml),
// becomes an entry in src/lib/catalog/sources.json that the indexer scans like any other source.
const SUGERIR_SKILL = "https://github.com/enz0rd/cskills/issues/new?template=nova-fonte.yml";

export function SiteHeader() {
  const t = useTranslations("site");
  const locale = useLocale();
  return (
    <>
      <a
        href="#conteudo"
        className="absolute -top-16 left-2 z-50 rounded-sm bg-primary px-3.5 py-2.5 font-semibold text-primary-foreground no-underline focus:top-2"
      >
        {t("pular")}
      </a>
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className={`${wrap} flex min-h-[68px] flex-wrap items-center gap-x-4 gap-y-3 py-3`}>
          <Link href={L(locale)} aria-label={t("inicio")} className="inline-flex min-h-11 items-center gap-2 no-underline transition-transform duration-200 hover:scale-[1.02]">
            <LogoHorizontal className="h-6 w-auto transition-transform duration-300 hover:-rotate-1" />
            <span className="rounded-full bg-muted px-2 py-[3px] text-[11px] font-semibold tracking-normal text-muted-foreground">
              {t("naoOficial")}
            </span>
          </Link>
          <Suspense fallback={<CampoBusca />}>
            <Busca />
          </Suspense>
          <Suspense fallback={<Idioma />}>
            <IdiomaComBusca />
          </Suspense>
        </div>
      </header>
    </>
  );
}

const linkRodape = "inline-flex min-h-11 min-w-11 items-center justify-center px-1";

export async function SiteFooter() {
  const [{ geradoEm, lidoEm }, locale, t] = await Promise.all([getResumo(), getLocale(), getTranslations("site")]);
  const data = geradoEm ?? lidoEm; // F6.2: when the indexer ran
  return (
    <footer className="border-t py-5 text-[13px] text-muted-foreground">
      <div className={`${wrap} flex flex-wrap items-center gap-x-5 gap-y-2`}>
        <span>{t.rich("atualizados", { data: formatarData(data, locale), t: (c) => <time dateTime={data}>{c}</time> })}</span>
        <Link href={L(locale, "/sobre")} className={linkRodape}>
          {t("sobre")}
        </Link>
        <Link href={L(locale, "/metodologia")} className={linkRodape}>
          {t("metodologia")}
        </Link>
        <a href={SUGERIR_SKILL} target="_blank" rel="noopener noreferrer" className={linkRodape}>
          {t("sugerirSkill")}
        </a>
        <span>{t("rodape")}</span>
        <span>{t("marca")}</span>
      </div>
    </footer>
  );
}
