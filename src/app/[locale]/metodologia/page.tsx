import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import { FocarAoAbrir } from "@/components/detalhe";
import { SeloNota } from "@/components/nota";
import { wrap } from "@/components/site";
import { alternativas } from "@/lib/ui/alternativas";
import { textoMotivo } from "@/lib/ui/nota";
import { DOMINIOS_CONHECIDOS, PESOS, RUBRICA_VERSAO, SAUDE_MAX, SAUDE_SO_COM_TOKEN, type Codigo } from "@/lib/seguranca/rubrica";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metodologia");
  return { title: t("titulo"), alternates: alternativas("/metodologia") };
}

// F7.6: gates, signals, weights, rubric version and limits. Every list and weight comes from
// src/lib/seguranca/rubrica.ts (PESOS, checked against avaliar() by tabela.test.ts), so the
// page cannot drift from the code that scores.
const codigos = (tipo: string) => (Object.keys(PESOS) as Codigo[]).filter((c) => PESOS[c].tipo === tipo);

const h2 = "mt-10 mb-2 text-xl font-bold";
const lista = "mt-2 list-disc space-y-1.5 pl-5";

export default async function Metodologia() {
  const [{ comToken }, locale, t] = await Promise.all([getCatalog(), getLocale(), getTranslations("metodologia")]);
  const naoAvaliado = codigos("info").filter((c) => c.startsWith("nao-avaliado"));
  const info = codigos("info").filter((c) => !c.startsWith("nao-avaliado"));
  return (
    <section aria-labelledby="titulo-metodologia" className={wrap}>
      <div className="max-w-[72ch]">
        <FocarAoAbrir id="titulo-metodologia" />
        <h1 id="titulo-metodologia" tabIndex={-1} className="mt-2 mb-3 text-[32px] leading-tight font-bold outline-none">
          {t("titulo")}
        </h1>
        <p className="text-[17px]">{t("intro")}</p>
        <p className="mt-4 rounded-sm bg-muted px-3.5 py-3 text-sm">{t("estatica")}</p>
        <p className="mt-3 text-sm text-muted-foreground">{t("versao", { v: RUBRICA_VERSAO })}</p>

        <h2 className={h2}>{t("escala")}</h2>
        <ul className="mt-3 grid list-none gap-2.5 p-0">
          {([5, 4, 3, 2, 1, 0, null] as const).map((n) => (
            <li key={String(n)} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <SeloNota nota={n} className="min-w-[11.5rem]" />
              <EscalaTexto n={n} />
            </li>
          ))}
        </ul>

        <h2 className={h2}>{t("passo1")}</h2>
        <p>{t("passo1Texto")}</p>
        <ul className={lista}>
          {codigos("portao").map((c) => (
            <li key={c}>{textoMotivo(c, locale)}</li>
          ))}
        </ul>

        <h2 className={h2}>{t("passo2")}</h2>
        <p>{t("passo2Texto")}</p>
        <table className="mt-3 w-full border-collapse text-sm">
          <thead>
            <tr className="text-left">
              <th scope="col" className="border-b px-2 py-2">
                {t("colSinal")}
              </th>
              <th scope="col" className="w-28 border-b px-2 py-2 text-right">
                {t("colDesconto")}
              </th>
            </tr>
          </thead>
          <tbody>
            {codigos("desconto").map((c) => (
              <tr key={c}>
                <td className="border-b px-2 py-2">{textoMotivo(c, locale)}</td>
                <td className="border-b px-2 py-2 text-right font-semibold tabular-nums">−{-PESOS[c].pontos}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className={h2}>{t("passo3")}</h2>
        <p>{t("passo3Texto", { max: SAUDE_MAX })}</p>
        <ul className={lista}>
          {codigos("saude").map((c) => (
            <li key={c}>
              {textoMotivo(c, locale)} <span className="text-muted-foreground tabular-nums">(−{-PESOS[c].pontos})</span>
              {!comToken && SAUDE_SO_COM_TOKEN.includes(c) && <span className="text-muted-foreground"> · {textoMotivo("saude-nao-verificada", locale)}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-3 rounded-sm border border-dashed px-3.5 py-3 text-sm">{comToken ? t("comToken") : t("semToken")}</p>

        <h2 className={h2}>{t("conta")}</h2>
        <p>{t("contaTexto")}</p>

        <h2 className={h2}>{t("download")}</h2>
        <p>{t("downloadTexto")}</p>
        <p className="mt-2 rounded-sm bg-muted px-3.5 py-3 font-mono text-xs leading-relaxed wrap-anywhere">{[...DOMINIOS_CONHECIDOS].join(" · ")}</p>

        <h2 className={h2}>{t("ocultoTitulo")}</h2>
        <p>{t("ocultoTexto")}</p>

        <h2 className={h2}>{t("naoAvaliado")}</h2>
        <ul className={lista}>
          {naoAvaliado.map((c) => (
            <li key={c}>{textoMotivo(c, locale)}</li>
          ))}
        </ul>

        <h2 className={h2}>{t("info")}</h2>
        <ul className={lista}>
          {info.map((c) => (
            <li key={c}>{textoMotivo(c, locale)}</li>
          ))}
        </ul>

        <h2 className={h2}>{t("limites")}</h2>
        <ul className={lista}>
          {(t.raw("limitesLista") as string[]).map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

async function EscalaTexto({ n }: { n: 0 | 1 | 2 | 3 | 4 | 5 | null }) {
  const t = await getTranslations("nota");
  return <span className="text-[15px]">{t(`longo${n == null ? "Nulo" : n}`)}</span>;
}
