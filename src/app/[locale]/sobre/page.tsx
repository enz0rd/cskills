import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getCatalog, type Fonte } from "@/lib/catalog";
import { REPO_OFICIAL } from "@/lib/catalog/normalize";
import { FocarAoAbrir } from "@/components/detalhe";
import { wrap } from "@/components/site";
import { L } from "@/i18n/routing";
import { alternativas } from "@/lib/ui/alternativas";
import { formatarData } from "@/lib/ui/plugin";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sobre");
  return { title: t("titulo"), alternates: alternativas("/sobre") };
}

const celula = "border-b px-2 py-2.5 align-top";
const ponto = "inline-flex items-center gap-1.5 text-[13px] font-semibold before:size-2 before:rounded-full before:bg-current";

export default async function Sobre() {
  const [{ fontes, comToken }, locale, t] = await Promise.all([getCatalog(), getLocale(), getTranslations("sobre")]);
  return (
    <section aria-labelledby="titulo-sobre" className={wrap}>
      <div className="max-w-[72ch]">
        <FocarAoAbrir id="titulo-sobre" />
        <h1 id="titulo-sobre" tabIndex={-1} className="mt-2 mb-3 text-[32px] font-bold outline-none">
          {t("titulo")}
        </h1>
        <p>{t("texto")}</p>
        <p className="mt-4 rounded-sm bg-muted px-3.5 py-3 text-sm">
          <strong>{t("naoOficial")}</strong> {t("nota")}
        </p>
        <h2 className="mt-8 text-xl font-bold">{t("fontes")}</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{t("legenda")}</caption>
            <thead>
              <tr className="text-left">
                {[t("colFonte"), t("colTipo"), t("colLida"), t("colEstado")].map((h) => (
                  <th key={h} scope="col" className={celula}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(fontes as Fonte[]).map((f) => {
                const data = f.lidoEm ? formatarData(f.lidoEm, locale) : t("nunca");
                return (
                  <tr key={`${f.repo}:${f.nome}`}>
                    <td className={`${celula} wrap-anywhere`}>{f.repo}</td>
                    <td className={celula}>{f.repo === REPO_OFICIAL ? t("tipoOficial") : t("tipoComunidade")}</td>
                    <td className={celula}>{data}</td>
                    <td className={celula}>
                      {f.estado === "ok" ? (
                        <span className={`${ponto} text-success-text`}>{t("ok")}</span>
                      ) : (
                        <>
                          <span className={`${ponto} text-warning`}>{f.estado === "erro" ? t("indisponivel") : t("desatualizada")}</span>
                          <br />
                          <span className="text-[13px] text-muted-foreground">
                            {f.estado === "erro" ? t("textoIndisponivel") : t("textoDesatualizada", { data })}
                          </span>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!comToken && (
                <tr>
                  <td className={celula}>{t("descoberta")}</td>
                  <td className={celula}>{t("tipoComunidade")}</td>
                  <td className={celula}>—</td>
                  <td className={celula}>
                    <span className={`${ponto} text-muted-foreground`}>{t("desligada")}</span>
                    <br />
                    <span className="text-[13px] text-muted-foreground">{t("textoDesligada")}</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-6">
          <Link href={L(locale, "/metodologia")} className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-2 hover:underline">
            {t("linkMetodologia")}
            <span aria-hidden>&nbsp;→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}
