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
import { Etiqueta, Fonte } from "./lista";
import { CORES, coresNota, Escudo } from "./nota";

type Props = { i: Item; lidoEm: string; comToken: boolean };

const gh = (repo: string, tipo: "tree" | "blob", ref: string, caminho: string) =>
  `https://github.com/${repo}/${tipo}/${ref}${caminho ? `/${caminho}` : ""}`;

// Opens the "categoria" issue form with the item filled in; approved ones go into src/lib/catalog/categorias.json.
const sugerirCategoria = (i: Item) =>
  `https://github.com/enz0rd/cskills/issues/new?${new URLSearchParams({ template: "categoria.yml", title: `Categoria: ${i.id}`, item: i.id })}`;

// F5.1: "Ver origem" at the analyzed commit; "Ver no ramo principal" for the current version.
export function linksDeOrigem(i: Item) {
  const sha = i.seguranca.commit;
  if (!sha) return { origem: i.origem.url, ramo: null };
  return { origem: gh(i.repositorio, "tree", sha, i.caminho), ramo: gh(i.repositorio, "tree", "HEAD", i.caminho) };
}

export async function DetalheItem({ i, lidoEm, comToken }: Props) {
  const [t, tt, tn, locale] = await Promise.all([getTranslations("detalhe"), getTranslations(), getTranslations("nota"), getLocale()]);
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

  const naoVerificada = !comToken && s.motivos.some((m) => m.codigo === "saude-nao-verificada");
  const linkLateral = "inline-flex min-h-11 items-center justify-between gap-2 rounded-md border bg-card px-3.5 text-sm font-medium no-underline transition-colors duration-150 hover:border-input";

  return (
    <article className="mx-auto w-full max-w-[1200px] px-4 pt-6 sm:px-6">
      <FocarAoAbrir id="titulo-item" />
      <Voltar />
      <div className="mt-4 grid gap-x-12 gap-y-8 min-[960px]:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          <header>
            <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted-foreground">
              <span className="text-[11px] font-semibold tracking-wider uppercase">{tt(`tipo.${i.tipo}`)}</span>
              <Etiqueta categoria={i.categoria} />
              <Fonte tier={i.fonteTier} repositorio={i.repositorio} />
            </p>
            <h1 id="titulo-item" tabIndex={-1} className="text-[32px] leading-tight font-bold tracking-[-0.02em] wrap-anywhere outline-none sm:text-[40px]">
              {i.titulo}
            </h1>
            {i.autor && <p className="mt-1 text-muted-foreground">{t("por", { autor: i.autor })}</p>}
          </header>

          {/* Risk before install: the score in one line, its reasons further down (critique F4, F9). */}
          <a
            href="#seguranca"
            className={cn("mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-4 py-3 no-underline transition-[filter] duration-150 hover:brightness-110", coresNota(s.nota))}
          >
            <Escudo f={faixa(s.nota)} className="size-6" />
            <span className="text-2xl leading-none font-bold tabular-nums">
              {s.nota == null ? "—" : s.nota}
              {s.nota != null && <span className="text-base font-semibold">/5</span>}
            </span>
            <span className="font-semibold">{tn(chaveNivel(s.nota))}</span>
            {naoVerificada && s.nota != null && <span className="text-sm opacity-85">· {t("saudeNVCurto")}</span>}
            <span className="ml-auto text-sm font-medium underline underline-offset-2">{t("verAnalise")}</span>
          </a>
          <Alerta i={i} />

          <section aria-labelledby="como-instalar" className="mt-6 rounded-xl border bg-card p-4 shadow-card min-[480px]:p-5">
            <h2 id="como-instalar" className="mb-1 text-xl font-semibold">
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
                <a href={origem} {...externo} className="inline-flex min-h-11 items-center text-primary hover:underline">
                  {t("pastaSkill")}
                  {novaAba}
                </a>
              </p>
            )}
          </section>

          {i.descricao && (
            <section aria-labelledby="descricao" className="mt-8">
              <h2 id="descricao" className="mb-2 text-xl font-semibold">
                {t("descricao")}
              </h2>
              {/* Sources write lists as "- item" lines; keep their line breaks (critique F17). */}
              <p className="max-w-[68ch] text-[16px] leading-relaxed whitespace-pre-line wrap-anywhere">{i.descricao}</p>
            </section>
          )}

          <PainelSeguranca i={i} comToken={comToken} />

          {i.skills.length > 0 && (
            <section aria-labelledby="skills" className="mt-8">
              <h2 id="skills" className="mb-3 text-xl font-semibold">
                {t("skillsNoPlugin")}
              </h2>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {i.skills.map((x) => (
                  <li key={x} className="rounded-md border bg-card px-2.5 py-2 font-mono text-[13px] leading-none wrap-anywhere">
                    {x}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside aria-label={t("ficha")} className="min-w-0">
          <div className="grid gap-2">
            {origem && (
              <a href={origem} {...externo} className={linkLateral}>
                {t("verOrigem")}
                {novaAba}
              </a>
            )}
            {ramo && (
              <a href={ramo} {...externo} className={linkLateral}>
                {t("verRamo")}
                {novaAba}
              </a>
            )}
            {i.homepage && (
              <a href={i.homepage} {...externo} className={linkLateral}>
                {t("site")}
                {novaAba}
              </a>
            )}
          </div>
          <dl className="mt-4 grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 rounded-xl border bg-card p-4 text-sm">
            <dt className="text-muted-foreground">{t("autor")}</dt>
            <dd className="wrap-anywhere">{i.autor ?? t("naoInformado")}</dd>
            <dt className="text-muted-foreground">{t("tipo")}</dt>
            <dd>{tt(`tipo.${i.tipo}`)}</dd>
            <dt className="text-muted-foreground">{t("categoria")}</dt>
            <dd className="flex flex-wrap items-center gap-x-2">
              {rotulo(i.categoria, locale)}
              <a href={sugerirCategoria(i)} {...externo} className="inline-flex min-h-11 items-center text-[13px] text-primary hover:underline">
                {t("sugerirCategoria")}
                <span className="sr-only">{tt("site.novaAba")}</span>
              </a>
            </dd>
            <dt className="text-muted-foreground">{t("fonte")}</dt>
            <dd>
              <Fonte tier={i.fonteTier} />
            </dd>
            {i.marketplace && (
              <>
                <dt className="text-muted-foreground">{t("marketplace")}</dt>
                <dd className="wrap-anywhere">{i.marketplace.nome}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{t("repositorio")}</dt>
            <dd className="wrap-anywhere">
              <a href={`https://github.com/${i.repositorio}`} {...externo} className="inline-flex min-h-11 items-center text-primary hover:underline">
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
      className={cn("mt-8 scroll-mt-24 rounded-xl border bg-card p-4 min-[480px]:p-5", coresNota(s.nota).split(" ").find((c) => c.startsWith("border-")), f === "none" && "border-dashed")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="seguranca" className="text-xl font-semibold">
          {t("seguranca")}
        </h2>
        <Link href={L(locale, "/metodologia")} className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">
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
      <div className={cn("mt-1 flex items-center gap-4 rounded-lg border p-4", coresNota(s.nota))}>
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
          <p className="text-[13px]">{tn(s.nota == null ? "longoNulo" : s.nota === 0 && !portaoDe(s) ? "longo0SemPortao" : `longo${s.nota}`)}</p>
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
      <div role="note" className={cn("mt-4 flex items-start gap-3 rounded-lg border p-4 font-semibold", CORES.bad)}>
        <Escudo f="bad" className="mt-0.5 size-[22px]" />
        <div>
          <p>{t("aviso0", { motivo: tn("grave", { motivo: textoMotivo(portao.codigo, locale) }) })}</p>
          <p className="mt-1 font-normal">{t("aviso0b")}</p>
        </div>
      </div>
    );
  if (n === 0 && !portao)
    return (
      <div role="note" className={cn("mt-4 flex items-start gap-3 rounded-lg border p-4 font-semibold", CORES.bad)}>
        <Escudo f="bad" className="mt-0.5 size-[22px]" />
        <div>
          <p>{t("aviso0SemPortao")}</p>
          <p className="mt-1 font-normal">{t("aviso0bSemPortao")}</p>
        </div>
      </div>
    );
  return (
    <div role="note" className={cn("mt-4 flex items-start gap-3 rounded-lg border p-4 font-semibold", CORES.high)}>
      <Escudo f="high" className="mt-0.5 size-[22px]" />
      <p>{t("aviso12")}</p>
    </div>
  );
}
