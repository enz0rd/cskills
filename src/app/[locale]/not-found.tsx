import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FocarAoAbrir } from "@/components/detalhe";
import { btnPrimario } from "@/components/lista";
import { wrap } from "@/components/site";
import { L } from "@/i18n/routing";

export default function NaoEncontrado() {
  const t = useTranslations("naoEncontrado");
  const locale = useLocale();
  return (
    <div className={wrap}>
      <section aria-labelledby="titulo-404" className="rounded-lg border border-dashed bg-card px-4 py-12 text-center">
        <FocarAoAbrir id="titulo-404" />
        <h1 id="titulo-404" tabIndex={-1} className="mb-2 text-2xl font-bold outline-none">
          {t("titulo")}
        </h1>
        <p className="mb-5 text-muted-foreground">{t("texto")}</p>
        <Link href={L(locale)} className={btnPrimario}>
          {t("botao")}
        </Link>
      </section>
    </div>
  );
}
