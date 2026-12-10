// Detail page body, shared by /plugin/<marketplace>/<nome> and /skill/<dono>/<repo>/<nome>
// (spec F4, F5, F7; design §7.3 SecurityPanel, DangerCallout, InstallSteps).
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { Item, Motivo } from "@/lib/catalog";
import { L } from "@/i18n/routing";
import { rotulo } from "@/lib/ui/categorias";
import { chaveNivel, commitCurto, faixa, portaoDe, textoMotivo } from "@/lib/ui/nota";
import { formatarData, formatarDia } from "@/lib/ui/plugin";
import { SAUDE_SO_COM_TOKEN } from "@/lib/seguranca/rubrica";
import { cn } from "@/lib/utils";
import { Comando, FocarAoAbrir, Voltar } from "./detalhe";
import { btnContorno, btnPrimario, Etiqueta, Fonte } from "./lista";
import { CORES, coresNota, Escudo } from "./nota";

type Props = { i: Item; lidoEm: string; comToken: boolean };

const gh = (repo: string, tipo: "tree" | "blob", ref: string, caminho: string) =>
  `https://github.com/${repo}/${tipo}/${ref}${caminho ? `/${caminho}` : ""}`;

// F5.1: "Ver origem" at the analyzed commit; "Ver no ramo principal" for the current version.
export function linksDeOrigem(i: Item) {
  const sha = i.seguranca.commit;
  if (!sha) return { origem: i.origem.url, ramo: null };
  return { origem: gh(i.repositorio, "tree", sha, i.caminho), ramo: gh(i.repositorio, "tree", "HEAD", i.caminho) };
}

export async function DetalheItem({ i, lidoEm, comToken }: Props) {
  const [t, tt, locale] = await Promise.all([getTranslations("detalhe"), getTranslations(), getLocale()]);
  const s = i.seguranca;
  const { origem, ramo } = linksDeOrigem(i);
  const sha = commitCurto(s.commit);
  const novaAba = (
    <>
      <span className="sr-only">{tt("site.novaAba")}</span>
      <span aria-hidden> ↗</span>
    </>
  );
  const externo = { target: "_blank", rel: "noopener noreferrer" } as const;
  const passos =
    i.tipo === "skill"
      ? [t("passoSkill", { sha: sha ?? "—" })]
      : i.instalar.length === 2
        ? [t("passoMarketplace"), t("passoPlugin")]
        : i.instalar.map(() => t("passoPlugin"));

  return (
    <article className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
      <FocarAoAbrir id="titulo-item" />
      <Voltar />
      <div className="grid gap-x-12 gap-y-2 min-[960px]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <header>
            <p className="mt-4 mb-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted-foreground">
              <span className="text-xs font-semibold tracking-wider uppercase">{tt(`tipo.${i.tipo}`)}</span>
              <Etiqueta categoria={i.categoria} />
              <Fonte tier={i.fonteTier} repositorio={i.repositorio} />
            </p>
            <h1 id="titulo-item" tabIndex={-1} className="text-[clamp(28px,6vw,40px)] leading-tight font-bold wrap-anywhere outline-none">
              {i.titulo}
            </h1>
            {i.autor && <p className="mt-1.5 text-muted-foreground">{t("por", { autor: i.autor })}</p>}
          </header>
          {i.descricao && <p className="mt-5 max-w-[68ch] text-[17px]">{i.descricao}</p>}

          <PainelSeguranca i={i} comToken={comToken} />
          <Alerta i={i} />

          <section aria-labelledby="como-instalar" className="mt-8 rounded-lg border bg-card p-4 min-[480px]:p-5">
            <h2 id="como-instalar" className="mb-1 text-xl font-bold">
              {t("instalar")}
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">{t("instalarDica")}</p>
            <ol className="m-0 grid list-none gap-4 p-0 [counter-reset:passo]">
              {i.instalar.map((cmd, k) => (
                <Comando key={cmd} rotulo={passos[k]} comando={cmd} />
              ))}
            </ol>
            {i.tipo === "skill" && origem && (
              <p className="mt-3 text-sm">
                <a href={origem} {...externo} className="inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline">
                  {t("pastaSkill")}
                  {novaAba}
                </a>
              </p>
            )}
          </section>

          {i.skills.length > 0 && (
            <section aria-labelledby="skills" className="mt-8">
              <h2 id="skills" className="mb-3 text-xl font-bold">
                {t("skillsNoPlugin")}
              </h2>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {i.skills.map((x) => (
                  <li key={x} className="rounded-sm border bg-card px-2.5 py-2 font-mono text-[13px] leading-none wrap-anywhere">
                    {x}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside aria-label={t("ficha")} className="min-w-0 min-[960px]:pt-14">
          <div className="mt-8 flex flex-wrap gap-3 min-[960px]:mt-0 min-[960px]:flex-col">
            {origem && (
              <a href={origem} {...externo} className={btnPrimario}>
                {t("verOrigem")}
                {novaAba}
              </a>
            )}
            {ramo && (
              <a href={ramo} {...externo} className={btnContorno}>
                {t("verRamo")}
                {novaAba}
              </a>
            )}
            {i.homepage && (
              <a href={i.homepage} {...externo} className={btnContorno}>
                {t("site")}
                {novaAba}
              </a>
            )}
          </div>
          <dl className="mt-8 grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t pt-4 text-sm min-[960px]:mt-4 min-[960px]:rounded-lg min-[960px]:border min-[960px]:p-4">
            <dt className="text-muted-foreground">{t("autor")}</dt>
            <dd className="wrap-anywhere">{i.autor ?? t("naoInformado")}</dd>
            <dt className="text-muted-foreground">{t("tipo")}</dt>
            <dd>{tt(`tipo.${i.tipo}`)}</dd>
            <dt className="text-muted-foreground">{t("categoria")}</dt>
            <dd>{rotulo(i.categoria, locale)}</dd>
            <dt className="text-muted-foreground">{t("fonte")}</dt>
            <dd>{tt(`fonte.${i.fonteTier}`)}</dd>
            {i.marketplace && (
              <>
                <dt className="text-muted-foreground">{t("marketplace")}</dt>
                <dd className="wrap-anywhere">{i.marketplace.nome}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{t("repositorio")}</dt>
            <dd className="wrap-anywhere">
              <a href={`https://github.com/${i.repositorio}`} {...externo} className="inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline">
                {i.repositorio}
                {novaAba}
              </a>
            </dd>
            <dt className="text-muted-foreground">{t("caminho")}</dt>
            <dd className="font-mono text-[13px] wrap-anywhere">{i.caminho || t("raiz")}</dd>
            {s.commit && (
              <>
                <dt className="text-muted-foreground">{t("commit")}</dt>
                <dd className="font-mono text-[13px]" title={s.commit}>
                  {sha}
                </dd>
              </>
            )}
            {s.analisadoEm && (
              <>
                <dt className="text-muted-foreground">{t("analisadoEm")}</dt>
                <dd>
                  <time dateTime={s.analisadoEm}>{formatarData(s.analisadoEm, locale)}</time>
                </dd>
              </>
            )}
            <dt className="text-muted-foreground">{t("rubrica")}</dt>
            <dd>v{s.rubricaVersao}</dd>
            <dt className="text-muted-foreground">{t("lidoEm")}</dt>
            <dd>
              <time dateTime={lidoEm}>{formatarData(lidoEm, locale)}</time>
            </dd>
          </dl>
        </aside>
      </div>
    </article>
  );
}

const SIMBOLO: Record<Motivo["tipo"], { s: string; cor: string }> = {
  portao: { s: "✕", cor: CORES.bad },
  desconto: { s: "!", cor: CORES.warn },
  saude: { s: "~", cor: CORES.high },
  info: { s: "i", cor: CORES.none },
};

// F7.1, F7.3, F7.5, F7.7a: score, label, reasons with file:line and weight, static-analysis caveat.
async function PainelSeguranca({ i, comToken }: { i: Item; comToken: boolean }) {
  const [t, tn, locale] = await Promise.all([getTranslations("detalhe"), getTranslations("nota"), getLocale()]);
  const s = i.seguranca;
  const f = faixa(s.nota);
  const naoVerificada = !comToken && s.motivos.some((m) => m.codigo === "saude-nao-verificada");
  const motivos = s.motivos.filter((m) => m.codigo !== "saude-nao-verificada" && !m.codigo.startsWith("nao-avaliado"));
  const porQue = s.motivos.find((m) => m.codigo.startsWith("nao-avaliado"));
  const peso = (m: Motivo) => {
    if (m.tipo === "portao") return { v: t("pontosNota0"), sr: "" };
    if (m.pontos === 0) return { v: "0", sr: t("semPontos") };
    return { v: `−${-m.pontos}`, sr: t("pontos", { n: -m.pontos }) };
  };
  const arquivo = (m: Motivo) => {
    if (!m.arquivo) return null;
    const rotuloArq = m.linha ? `${m.arquivo}:${m.linha}` : m.arquivo;
    if (!s.commit) return <code className="font-mono text-[12px] wrap-anywhere">{rotuloArq}</code>;
    const url = `${gh(i.repositorio, "blob", s.commit, i.caminho ? `${i.caminho}/${m.arquivo}` : m.arquivo)}${m.linha ? `#L${m.linha}` : ""}`;
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title={t("abrirArquivo", { arquivo: rotuloArq })}
        className="inline-flex min-h-11 items-center font-mono text-[12px] text-primary underline-offset-2 wrap-anywhere hover:underline"
      >
        {rotuloArq}
      </a>
    );
  };
  const desde = s.desatualizadoDesde ? formatarDia(s.desatualizadoDesde, locale) : null;
  const dataAnalise = s.analisadoEm ? formatarDia(s.analisadoEm, locale) : null;
  const sha = commitCurto(s.commit);

  return (
    <section
      aria-labelledby="seguranca"
      data-faixa={f}
      className={cn("mt-8 rounded-lg border bg-card p-4 min-[480px]:p-5", coresNota(s.nota).split(" ").find((c) => c.startsWith("border-")), f === "none" && "border-dashed")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="seguranca" className="text-xl font-bold">
          {t("seguranca")}
        </h2>
        <Link href={L(locale, "/metodologia")} className="inline-flex min-h-11 items-center text-sm text-primary underline-offset-2 hover:underline">
          {t("comoCalculamos")}
        </Link>
      </div>
      {desde && (
        <p
          title={t("desatualizadoTitulo")}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-dashed border-warn-border bg-warn px-2.5 py-0.5 text-[13px] font-semibold text-warn-foreground"
        >
          <span aria-hidden>!</span>
          {t("desatualizadoDesde", { data: desde })}
        </p>
      )}
      <div className={cn("mt-1 flex items-center gap-4 rounded-sm border p-4", coresNota(s.nota))}>
        <Escudo f={f} className="size-10 max-[479px]:hidden" />
        <p className="m-0 flex-none text-[40px] leading-none font-extrabold tabular-nums">
          {s.nota == null ? "—" : s.nota}
          {s.nota != null && <span className="text-xl font-semibold">/5</span>}
          <span className="sr-only"> {tn("rotulo")}</span>
        </p>
        <div className="min-w-0">
          <p className="text-[17px] font-bold">{tn(chaveNivel(s.nota))}</p>
          {s.nota != null && (
            <div aria-hidden className="my-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((k) => (
                <i key={k} className={cn("h-1.5 w-[22px] rounded-full bg-current", k <= (s.nota ?? 0) ? "opacity-100" : "opacity-25")} />
              ))}
            </div>
          )}
          <p className="text-[13px]">{tn(`longo${s.nota == null ? "Nulo" : s.nota === 0 && !portaoDe(s) ? 1 : s.nota}`)}</p>
        </div>
      </div>

      {s.nota == null ? (
        <div className="mt-4 text-[15px]">
          <p>{t("naoAvaliado")}</p>
          {porQue && <p className="mt-2 text-sm text-muted-foreground">{t("motivoNaoAvaliado", { motivo: textoMotivo(porQue.codigo, locale).replace(/^(Não avaliado|Not rated):\s*/, "") })}</p>}
        </div>
      ) : (
        <>
          <h3 className="mt-5 mb-2 text-[15px] font-bold">{t("sinais")}</h3>
          {motivos.length ? (
            <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0">
              {motivos.map((m, k) => {
                const p = peso(m);
                return (
                  <li key={`${m.codigo}-${k}`} className="flex min-w-0 items-start gap-2.5 text-[15px]">
                    <span aria-hidden className={cn("mt-px grid size-[22px] flex-none place-items-center rounded-full border text-[13px] font-extrabold", SIMBOLO[m.tipo].cor)}>
                      {SIMBOLO[m.tipo].s}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span>{textoMotivo(m.codigo, locale)}</span>
                      <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted-foreground">
                        <span>{t(`passo.${m.tipo}`)}</span>
                        {m.arquivo && <span aria-hidden>·</span>}
                        {arquivo(m)}
                      </span>
                      {m.trecho && (
                        <code title={t("trechoDaLinha")} className="mt-1 block max-w-full overflow-x-auto rounded-sm bg-muted px-2 py-1 font-mono text-xs whitespace-pre text-foreground">
                          {m.trecho}
                        </code>
                      )}
                    </span>
                    <span className="flex-none text-sm font-semibold tabular-nums">
                      <span aria-hidden={p.sr ? true : undefined}>{p.v}</span>
                      {p.sr && <span className="sr-only">{p.sr}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[15px]">{t("semSinais")}</p>
          )}
          {naoVerificada && (
            <div className="mt-4 rounded-sm border border-dashed p-3 text-sm">
              <p className="font-semibold">{t("saudeNV")}</p>
              <p className="mt-1 text-muted-foreground">{t("saudeNVTexto")}</p>
              <ul className="mt-1.5 list-disc pl-5 text-muted-foreground">
                {SAUDE_SO_COM_TOKEN.map((c) => (
                  <li key={c}>{textoMotivo(c, locale)}</li>
                ))}
              </ul>
            </div>
          )}
          {dataAnalise && (
            <p className="mt-4 border-t pt-3 text-[13px] text-muted-foreground">
              {sha
                ? t.rich("aviso", { sha, data: dataAnalise, c: (x) => <code className="font-mono">{x}</code> })
                : t("avisoSemCommit", { data: dataAnalise })}
            </p>
          )}
        </>
      )}
    </section>
  );
}

// F4.5a / F4.5: strong warning at 0, softer at 1–2, above "Como instalar". Icon + text.
async function Alerta({ i }: { i: Item }) {
  const [t, tn, locale] = await Promise.all([getTranslations("detalhe"), getTranslations("nota"), getLocale()]);
  const n = i.seguranca.nota;
  if (n == null || n > 2) return null;
  const portao = portaoDe(i.seguranca);
  if (n === 0 && portao)
    return (
      <div role="note" className={cn("mt-4 flex items-start gap-3 rounded-sm border p-4 font-semibold", CORES.bad)}>
        <Escudo f="bad" className="mt-0.5 size-[22px]" />
        <div>
          <p>{t("aviso0", { motivo: tn("grave", { motivo: textoMotivo(portao.codigo, locale) }) })}</p>
          <p className="mt-1 font-normal">{t("aviso0b")}</p>
        </div>
      </div>
    );
  return (
    <div role="note" className={cn("mt-4 flex items-start gap-3 rounded-sm border p-4 font-semibold", CORES.high)}>
      <Escudo f="high" className="mt-0.5 size-[22px]" />
      <p>{t("aviso12")}</p>
    </div>
  );
}
