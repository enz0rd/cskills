import Link from "next/link";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { useLocale, useTranslations } from "next-intl";
import { getResumo } from "@/lib/catalog";
import { L } from "@/i18n/routing";
import { formatarData } from "@/lib/ui/plugin";
import { BuscaCabecalho } from "./busca";
import { LogoHorizontal } from "./marca";
import { Idioma, IdiomaComBusca } from "./idioma";

const wrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-6";
export { wrap };

// New sources go through review: the "nova-fonte" issue form, approved by label (workflow aprovar.yml),
// becomes an entry in src/lib/catalog/sources.json that the indexer scans like any other source.
export const SUGERIR_SKILL = "https://github.com/enz0rd/cskills/issues/new?template=nova-fonte.yml";

const linkNav = "inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground no-underline transition-colors duration-150 hover:text-foreground";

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
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
        <div className={`${wrap} flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 py-2`}>
          <Link href={L(locale)} aria-label={t("inicio")} className="inline-flex min-h-11 flex-none items-center gap-2.5 no-underline">
            <LogoHorizontal className="h-6 w-auto" />
            <span className="rounded-full border px-2 py-[2px] text-[11px] font-semibold text-muted-foreground">{t("naoOficial")}</span>
          </Link>
          <div className="order-last flex min-w-0 basis-full justify-center empty:hidden min-[720px]:order-none min-[720px]:flex-1 min-[720px]:basis-0">
            <BuscaCabecalho />
          </div>
          <nav aria-label={t("navegacao")} className="ml-auto flex items-center max-[899px]:hidden">
            <Link href={L(locale, "/metodologia")} className={linkNav}>
              {t("metodologia")}
            </Link>
            <Link href={L(locale, "/sobre")} className={linkNav}>
              {t("sobre")}
            </Link>
            <a href={SUGERIR_SKILL} target="_blank" rel="noopener noreferrer" className={linkNav}>
              {t("sugerirSkill")}
              <span className="sr-only">{t("novaAba")}</span>
            </a>
          </nav>
          <div className="ml-auto min-[900px]:ml-0">
            <Suspense fallback={<Idioma />}>
              <IdiomaComBusca />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}

const linkRodape = "inline-flex min-h-11 min-w-11 items-center px-1 no-underline transition-colors duration-150 hover:text-foreground";

export async function SiteFooter() {
  const [{ geradoEm, lidoEm }, locale, t] = await Promise.all([getResumo(), getLocale(), getTranslations("site")]);
  const data = geradoEm ?? lidoEm; // F6.2: when the indexer ran
  return (
    <footer className="border-t py-6 text-[13px] text-muted-foreground">
      <div className={`${wrap} flex flex-wrap items-center gap-x-5 gap-y-1`}>
        <span>{t.rich("atualizados", { data: formatarData(data, locale), t: (c) => <time dateTime={data}>{c}</time> })}</span>
        <Link href={L(locale, "/sobre")} className={linkRodape}>
          {t("sobre")}
        </Link>
        <Link href={L(locale, "/metodologia")} className={linkRodape}>
          {t("metodologia")}
        </Link>
        <a href={SUGERIR_SKILL} target="_blank" rel="noopener noreferrer" className={linkRodape}>
          {t("sugerirSkill")}
          <span className="sr-only">{t("novaAba")}</span>
        </a>
        <span className="sm:ml-auto">{t("rodape")}</span>
        <span>{t("marca")}</span>
      </div>
    </footer>
  );
}
