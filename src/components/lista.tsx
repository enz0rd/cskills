// Presentational pieces of the list, with no state: the server fallback (first paint,
// before JS) and the interactive client list both render them.
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, Compass, SlidersHorizontal, X } from "lucide-react";
import type { FonteTier, Item, TipoItem } from "@/lib/catalog";
import { L } from "@/i18n/routing";
import { rotulo, SEM_CATEGORIA, type Categoria } from "@/lib/ui/categorias";
import { PADRAO, type Filtro, type Ordem } from "@/lib/ui/filtros";
import { faixa, portaoDe, textoMotivo } from "@/lib/ui/nota";
import { hrefItem } from "@/lib/ui/plugin";
import { cn } from "@/lib/utils";
import { Escudo, SeloNota } from "./nota";

export type Cartao = {
  id: string;
  href: string; // without the language prefix
  tipo: TipoItem;
  titulo: string;
  descricao: string;
  categoria: string | null;
  fonteTier: FonteTier;
  repositorio: string;
  skills: number;
  nota: Item["seguranca"]["nota"];
  desatualizado: boolean; // F6.5: last read failed, data is from an earlier analysis
  portao: string | null; // gate code when a gate set the score to 0 (F4.5a)
};

export const LOTE = 60; // F1.4
const CHIPS = 5; // categories shown as chips; the rest sit in "Mais categorias"

export const cartao = (i: Item): Cartao => ({
  id: i.id,
  href: hrefItem(i),
  tipo: i.tipo,
  titulo: i.titulo,
  descricao: i.descricao,
  categoria: i.categoria,
  fonteTier: i.fonteTier,
  repositorio: i.repositorio,
  skills: i.skills.length,
  nota: i.seguranca.nota,
  desatualizado: !!i.seguranca.desatualizadoDesde,
  portao: portaoDe(i.seguranca)?.codigo ?? null,
});

export const btn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-[15px] font-semibold no-underline transition-[background-color,border-color,filter] duration-150";
export const btnPrimario = cn(btn, "border-primary bg-primary text-primary-foreground hover:brightness-110");
export const btnContorno = cn(btn, "border-border bg-card text-foreground hover:border-input hover:bg-muted");

export function Etiqueta({ categoria }: { categoria: string | null }) {
  const locale = useLocale();
  return <span className="inline-block rounded-full bg-tag px-2 py-0.5 text-xs font-medium text-tag-foreground">{rotulo(categoria, locale)}</span>;
}

// Source tier (+ repository when asked). Official carries a check; code-search finds a compass,
// and every tier says what it means on hover/focus (critique F12).
export function Fonte({ tier, repositorio }: { tier: FonteTier; repositorio?: string }) {
  const t = useTranslations("fonte");
  const Icone = tier === "oficial" ? BadgeCheck : tier === "descoberta" ? Compass : null;
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span
        title={t(`explica.${tier}`)}
        className={cn("inline-flex items-center gap-1 text-[13px]", tier === "oficial" ? "font-semibold text-foreground" : "text-muted-foreground")}
      >
        {Icone && <Icone aria-hidden className="size-3.5" strokeWidth={2.25} />}
        {t(tier)}
        <span className="sr-only">: {t(`explica.${tier}`)}</span>
      </span>
      {repositorio && <span className="wrap-anywhere text-muted-foreground">{repositorio}</span>}
    </span>
  );
}

// Example tasks under the search: label in the page language, query in the items' language
// (descriptions come from the sources, mostly in English).
const TAREFAS = [
  ["revisarPr", "code review"],
  ["pdf", "pdf"],
  ["navegador", "playwright"],
  ["vercel", "vercel"],
  ["auditoria", "security audit"],
] as const;

export function Cabecalho({ total, busca }: { total: number; busca: React.ReactNode }) {
  const t = useTranslations("lista");
  const locale = useLocale();
  return (
    <div className="mx-auto max-w-[720px] pt-14 pb-8 text-center sm:pt-20">
      <h1 id="titulo-lista" className="text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-balance sm:text-5xl">
        {t("titulo")}
      </h1>
      <p className="mx-auto mt-4 max-w-[56ch] text-[17px] text-pretty text-muted-foreground">{t("lede", { n: total })}</p>
      <div className="mt-8 text-left">{busca}</div>
      <p className="mt-4 flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-sm text-muted-foreground">
        <span className="mr-1">{t("experimente")}</span>
        {TAREFAS.map(([k, q], n) => (
          <Link
            key={k}
            href={`${L(locale)}?q=${encodeURIComponent(q)}`}
            scroll={false}
            className={cn("inline-flex min-h-9 items-center rounded-full px-2.5 text-foreground no-underline transition-colors duration-150 hover:bg-muted", n > 2 && "max-sm:hidden")}
          >
            {t(`tarefas.${k}`)}
          </Link>
        ))}
      </p>
    </div>
  );
}

const campo = "flex min-w-0 flex-col gap-1 text-[13px] text-muted-foreground max-sm:basis-[calc(50%-6px)] max-sm:grow";
const select =
  "min-h-10 w-full cursor-pointer rounded-md border border-input bg-card px-3 py-1.5 text-sm text-foreground transition-colors duration-150 hover:border-foreground/40";

type FiltrosProps = {
  categorias: Categoria[];
  total: number;
  f: Filtro;
  ordem: Ordem; // effective order shown in the selector
  aberto?: boolean; // small screens: filter panel open
  onAlternar?: () => void;
  onMudar?: (parcial: Partial<Filtro>) => void;
};

// The biggest categories as chips, the rest in one select (critique F2); score, type, source and
// order always visible from 640 px (F1), folded behind "Filtros" below that.
export function Filtros({ categorias, total, f, ordem, aberto = false, onAlternar, onMudar }: FiltrosProps) {
  const t = useTranslations("lista");
  const tt = useTranslations();
  // Without handlers (server fallback) the fields are uncontrolled.
  const sel = (valor: string, muda: (x: string) => void) =>
    onMudar ? { value: valor, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => muda(e.target.value) } : { defaultValue: valor };
  const porTotal = [...categorias].sort((a, b) => b.total - a.total);
  const chips = porTotal.slice(0, CHIPS);
  const resto = porTotal.slice(CHIPS).sort((a, b) => a.rotulo.localeCompare(b.rotulo));
  const noResto = resto.some((c) => c.valor === f.categoria);
  const ativos = [f.categoria, f.tipo, f.fonte, f.notaMin !== 1, !f.semNota].filter(Boolean).length;
  const ordens: Ordem[] = f.q ? ["rel", "nota", "nota-asc", "nome"] : ["nota", "nota-asc", "nome"];
  const chaveOrdem = { rel: "rel", nota: "nota", "nota-asc": "notaAsc", nome: "nome" } as const;
  const chip = (valor: string, texto: string, n: number) => {
    const on = valor === f.categoria;
    return (
      <button
        key={valor || "todas"}
        type="button"
        aria-pressed={on}
        onClick={onMudar && (() => onMudar({ categoria: valor }))}
        className={cn(
          "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors duration-150",
          on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-input",
        )}
      >
        {texto}
        <span className={cn("text-xs tabular-nums", on ? "opacity-80" : "text-muted-foreground")}>{n}</span>
      </button>
    );
  };
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={t("filtrarCategoria")} className="flex flex-wrap items-center gap-2 max-sm:hidden">
        {chip("", t("todas"), total)}
        {chips.map((c) => chip(c.valor, c.rotulo, c.total))}
        {resto.length > 0 && (
          <label className="relative">
            <span className="sr-only">{t("maisCategorias")}</span>
            <select
              {...sel(noResto ? f.categoria : "", (x) => onMudar?.({ categoria: x }))}
              className={cn(
                "min-h-10 cursor-pointer appearance-none rounded-full border py-0 pr-8 pl-3.5 text-sm transition-colors duration-150",
                noResto ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-input",
              )}
            >
              <option value="">{t("maisCategorias")}</option>
              {resto.map((c) => (
                <option key={c.valor} value={c.valor}>
                  {c.rotulo} ({c.total})
                </option>
              ))}
            </select>
            <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs">
              ▾
            </span>
          </label>
        )}
      </div>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls="painel-filtros"
        onClick={onAlternar}
        className={cn(btnContorno, "w-full justify-between sm:hidden")}
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal aria-hidden className="size-4" />
          {t("filtros")}
          {ativos > 0 && <span className="text-muted-foreground tabular-nums">({ativos})</span>}
        </span>
        <span aria-hidden className={cn("transition-transform duration-150", aberto && "rotate-180")}>
          ▾
        </span>
      </button>
      <div id="painel-filtros" className={cn("flex-wrap items-end gap-3 sm:flex", aberto ? "flex" : "max-sm:hidden")}>
        <label className={cn(campo, "basis-full sm:hidden")}>
          <span>{t("categoria")}</span>
          <select {...sel(f.categoria, (x) => onMudar?.({ categoria: x }))} className={select}>
            <option value="">
              {t("todas")} ({total})
            </option>
            {categorias.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.rotulo} ({o.total})
              </option>
            ))}
          </select>
        </label>
        <label className={campo}>
          <span>{t("notaMin")}</span>
          <select {...sel(String(f.notaMin), (x) => onMudar?.({ notaMin: Number(x) }))} className={select}>
            {([0, 1, 2, 3, 4, 5] as const).map((n) => (
              <option key={n} value={n}>
                {t(`opcoesNota.n${n}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={campo}>
          <span>{t("tipo")}</span>
          <select {...sel(f.tipo, (x) => onMudar?.({ tipo: x as Filtro["tipo"] }))} className={select}>
            <option value="">{t("todos")}</option>
            <option value="plugin">{tt("tipo.plugin")}</option>
            <option value="skill">{tt("tipo.skill")}</option>
          </select>
        </label>
        <label className={campo}>
          <span>{t("fonte")}</span>
          <select {...sel(f.fonte, (x) => onMudar?.({ fonte: x as Filtro["fonte"] }))} className={select}>
            <option value="">{t("todas")}</option>
            <option value="oficial">{tt("fonte.oficial")}</option>
            <option value="curada">{tt("fonte.curada")}</option>
            <option value="descoberta">{tt("fonte.descoberta")}</option>
          </select>
        </label>
        <label className={cn(campo, "sm:ml-auto")}>
          <span>{t("ordem")}</span>
          <select {...sel(ordem, (x) => onMudar?.({ ordem: x as Ordem }))} className={select}>
            {ordens.map((o) => (
              <option key={o} value={o}>
                {t(`opcoesOrdem.${chaveOrdem[o]}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-10 basis-full cursor-pointer items-center gap-2 text-sm text-foreground sm:order-first sm:basis-auto sm:self-end">
          <input
            type="checkbox"
            {...(onMudar ? { checked: f.semNota, onChange: (e) => onMudar({ semNota: e.target.checked }) } : { defaultChecked: f.semNota })}
            className="size-4"
          />
          {t("semNota")}
        </label>
      </div>
    </div>
  );
}

type ContagemProps = { n: number | null; ocultosZero?: number; onMostrar?: () => void; f?: Filtro; onMudar?: (parcial: Partial<Filtro>) => void };

// F1.3 count (live region), the active filters with a one-click remove (critique F6), and the
// score-0 items the default filter hides (F3.5, P-15).
export function Contagem({ n, ocultosZero = 0, onMostrar, f, onMudar }: ContagemProps) {
  const t = useTranslations("lista");
  const tt = useTranslations();
  const locale = useLocale();
  type Ativo = { k: string; texto: string; tira: Partial<Filtro> };
  const ativos: Ativo[] = [];
  if (f?.categoria) ativos.push({ k: "categoria", texto: rotulo(f.categoria === SEM_CATEGORIA ? null : f.categoria, locale), tira: { categoria: "" } });
  if (f && f.notaMin !== 1) ativos.push({ k: "nota", texto: t(`opcoesNota.n${f.notaMin}` as "opcoesNota.n0"), tira: { notaMin: 1 } });
  if (f?.tipo) ativos.push({ k: "tipo", texto: tt(`tipo.${f.tipo}`), tira: { tipo: "" } });
  if (f?.fonte) ativos.push({ k: "fonte", texto: tt(`fonte.${f.fonte}`), tira: { fonte: "" } });
  if (f && !f.semNota) ativos.push({ k: "semNota", texto: t("semNaoAvaliados"), tira: { semNota: true } });
  return (
    <div className="mt-6 mb-4 flex min-h-10 flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
      <p role="status" aria-live="polite" className="tabular-nums">
        {n == null ? t("carregando") : t.rich("contagem", { n, b: (c) => <strong className="font-semibold text-foreground">{c}</strong> })}
      </p>
      {onMudar && ativos.length > 0 && (
        <ul aria-label={t("filtrosAtivos")} className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
          {ativos.map((a) => (
            <li key={a.k}>
              <button
                type="button"
                onClick={() => onMudar(a.tira)}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border bg-card py-0.5 pr-2 pl-3 text-[13px] text-foreground transition-colors duration-150 hover:border-input"
              >
                {a.texto}
                <X aria-hidden className="size-3.5 text-muted-foreground" />
                <span className="sr-only">{t("tirarFiltro")}</span>
              </button>
            </li>
          ))}
          {ativos.length > 1 && (
            <li>
              <button
                type="button"
                onClick={() => onMudar({ ...PADRAO, q: f?.q ?? "", ordem: f?.ordem ?? "" })}
                className="inline-flex min-h-8 cursor-pointer items-center px-1.5 text-[13px] font-medium text-primary hover:underline"
              >
                {t("tirarFiltros")}
              </button>
            </li>
          )}
        </ul>
      )}
      {n != null && ocultosZero > 0 && (
        <p className="flex items-center gap-1.5 sm:ml-auto">
          <span>{t("ocultos", { n: ocultosZero })}</span>
          <span aria-hidden>·</span>
          <button type="button" onClick={onMostrar} className="inline-flex min-h-10 cursor-pointer items-center font-medium text-primary hover:underline">
            {t("mostrar")}
          </button>
        </p>
      )}
    </div>
  );
}

const grade = "grid list-none gap-3 p-0 sm:gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))]";

export function Grade({ cartoes, onAbrir }: { cartoes: Cartao[]; onAbrir?: (href: string) => void }) {
  const locale = useLocale();
  const t = useTranslations();
  const tn = useTranslations("nota");
  return (
    <ul id="lista" className={grade}>
      {cartoes.map((c) => {
        const href = L(locale, c.href);
        return (
          <li key={c.id}>
            <article className="group relative flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow,transform] duration-200 ease-out focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:-translate-y-px hover:border-input/70 hover:shadow-card motion-reduce:hover:translate-y-0">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 text-[17px] leading-snug font-semibold tracking-[-0.01em] wrap-anywhere">
                  <Link
                    href={href}
                    prefetch={false}
                    onClick={onAbrir && (() => onAbrir(href))}
                    className="no-underline outline-none after:absolute after:inset-0 after:rounded-xl"
                  >
                    {c.titulo}
                  </Link>
                </h2>
                <span className="mt-1 flex-none text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{t(`tipo.${c.tipo}`)}</span>
              </div>
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{c.repositorio}</p>
              <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.descricao}</p>
              {c.nota === 0 && (
                <p className="mt-3 flex items-start gap-2 rounded-md border border-bad-border bg-bad px-2.5 py-2 text-[13px] font-semibold text-bad-foreground">
                  <Escudo f={faixa(0)} className="mt-px size-4" />
                  <span>{c.portao ? t("nota.grave", { motivo: textoMotivo(c.portao, locale) }) : tn("semPortao")}</span>
                </p>
              )}
              <div className="flex-1" />
              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t pt-3.5 text-[13px]">
                <SeloNota nota={c.nota} />
                {c.desatualizado && (
                  <span className="rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground">{t("nota.desatualizadoCurto")}</span>
                )}
                <Etiqueta categoria={c.categoria} />
                <span className="ml-auto">
                  <Fonte tier={c.fonteTier} />
                </span>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

export function Esqueletos() {
  return (
    <ul className={grade} aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} aria-hidden="true" className="rounded-xl border bg-card p-5">
          <div className="skeleton-shimmer h-5 w-[55%] rounded-md" />
          <div className="skeleton-shimmer mt-2 h-3 w-[35%] rounded-md" />
          <div className="skeleton-shimmer mt-4 h-3 rounded-md" />
          <div className="skeleton-shimmer mt-2 h-3 w-4/5 rounded-md" />
          <div className="skeleton-shimmer mt-6 h-6 w-[45%] rounded-full" />
        </li>
      ))}
    </ul>
  );
}

export function Aviso({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-4 py-14 text-center">
      <h2 className="mb-2 text-xl font-semibold wrap-anywhere">{titulo}</h2>
      <p className="mx-auto mb-6 max-w-[52ch] text-muted-foreground">{texto}</p>
      {children}
    </div>
  );
}
