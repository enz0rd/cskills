// Presentational pieces of the list, with no state: the server fallback (first paint,
// before JS) and the interactive client list both render them.
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";
import type { FonteTier, Item, TipoItem } from "@/lib/catalog";
import { L } from "@/i18n/routing";
import { rotulo, type Categoria } from "@/lib/ui/categorias";
import type { Filtro, Ordem } from "@/lib/ui/filtros";
import { faixa, portaoDe, textoMotivo } from "@/lib/ui/nota";
import { hrefItem } from "@/lib/ui/plugin";
import { cn } from "@/lib/utils";
import { Escudo, SeloNota } from "./nota";
import SplitText from "./SplitText";
import GlareHover from "./GlareHover";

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
  "btn-ripple inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border px-[18px] py-2.5 text-[15px] font-semibold no-underline transition-colors";
export const btnPrimario = cn(btn, "border-primary bg-primary text-primary-foreground hover:brightness-110");
export const btnContorno = cn(btn, "border-border bg-card text-foreground hover:bg-muted");

export function Etiqueta({ categoria }: { categoria: string | null }) {
  const locale = useLocale();
  return (
    <span className="inline-block rounded-full bg-tag px-2 py-0.5 text-xs font-semibold text-tag-foreground">
      {rotulo(categoria, locale)}
    </span>
  );
}

// Source tier + repository (design SourceLabel). Official carries a check mark.
export function Fonte({ tier, repositorio }: { tier: FonteTier; repositorio: string }) {
  const t = useTranslations("fonte");
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span className={cn("inline-flex items-center gap-1 text-[13px]", tier === "oficial" ? "font-semibold text-foreground" : "text-muted-foreground")}>
        {tier === "oficial" && <Check aria-hidden className="size-3.5" strokeWidth={2.5} />}
        {t(tier)}
      </span>
      <span className="wrap-anywhere text-muted-foreground">{repositorio}</span>
    </span>
  );
}

export function Cabecalho() {
  const t = useTranslations("lista");
  return (
    <div className="pt-4 pb-2">
      <SplitText
        id="titulo-lista"
        text={t("titulo")}
        tag="h1"
        splitType="chars"
        effect="rise"
        className="mb-2 text-[26px] leading-tight font-bold tracking-tight sm:text-4xl"
        delay={30}
        duration={1}
      />
      <p className="mt-2 mb-5 max-w-[60ch] text-muted-foreground">{t("lede")}</p>
    </div>
  );
}

const campo = "flex min-w-0 flex-1 basis-[140px] flex-col gap-1 text-sm text-muted-foreground sm:max-w-[220px]";
const select = "min-h-11 w-full rounded-sm border border-input bg-card px-3 py-2 text-base text-foreground";

type FiltrosProps = {
  categorias: Categoria[];
  total: number;
  f: Filtro;
  ordem: Ordem; // effective order shown in the selector
  aberto?: boolean; // small screens: filter panel open
  onAlternar?: () => void;
  onMudar?: (parcial: Partial<Filtro>) => void;
};

// Category chips (≥ 640 px) + one row of native selects. Below 640 px the category is a
// select too and the whole panel folds behind a "Filtros" button (spec §6, small screens).
export function Filtros({ categorias, total, f, ordem, aberto = false, onAlternar, onMudar }: FiltrosProps) {
  const t = useTranslations("lista");
  const tt = useTranslations();
  const opcoes = [{ valor: "", rotulo: t("todas"), total }, ...categorias];
  // Without handlers (server fallback) the fields are uncontrolled.
  const sel = (valor: string, muda: (x: string) => void) =>
    onMudar ? { value: valor, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => muda(e.target.value) } : { defaultValue: valor };
  const ativos = [f.categoria, f.tipo, f.fonte, f.notaMin !== 1, !f.semNota].filter(Boolean).length;
  const ordens: Ordem[] = f.q ? ["rel", "nota", "nota-asc", "nome"] : ["nota", "nota-asc", "nome"];
  const chaveOrdem = { rel: "rel", nota: "nota", "nota-asc": "notaAsc", nome: "nome" } as const;
  return (
    <div>
      <div role="group" aria-label={t("filtrarCategoria")} className="hidden flex-wrap gap-2 sm:flex">
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            aria-pressed={o.valor === f.categoria}
            onClick={onMudar && (() => onMudar({ categoria: o.valor }))}
            className={cn(
              "filter-chip inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm",
              o.valor === f.categoria ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
            )}
          >
            {o.rotulo}
            <span className={cn("tabular-nums", o.valor === f.categoria ? "opacity-85" : "text-muted-foreground")}>{o.total}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls="painel-filtros"
        onClick={onAlternar}
        className={cn(btnContorno, "w-full justify-between sm:hidden")}
      >
        <span>
          {t("filtros")}
          {ativos > 0 && <span className="ml-1.5 text-muted-foreground tabular-nums">({ativos})</span>}
        </span>
        <span aria-hidden className={cn("transition-transform", aberto && "rotate-180")}>
          ▾
        </span>
      </button>
      <div id="painel-filtros" className={cn("mt-3 flex-wrap items-end gap-3 sm:mt-4 sm:flex overflow-hidden transition-all duration-300 ease-out", aberto ? "flex max-h-96 opacity-100 animate-panel-slide" : "hidden max-h-0 opacity-0")}>
        <label className={cn(campo, "basis-full sm:hidden")}>
          <span>{t("categoria")}</span>
          <select {...sel(f.categoria, (x) => onMudar?.({ categoria: x }))} className={select}>
            {opcoes.map((o) => (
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
        <label className={campo}>
          <span>{t("ordem")}</span>
          <select {...sel(ordem, (x) => onMudar?.({ ordem: x as Ordem }))} className={select}>
            {ordens.map((o) => (
              <option key={o} value={o}>
                {t(`opcoesOrdem.${chaveOrdem[o]}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 basis-full cursor-pointer items-center gap-2.5 text-sm text-foreground sm:basis-auto">
          <input
            type="checkbox"
            {...(onMudar ? { checked: f.semNota, onChange: (e) => onMudar({ semNota: e.target.checked }) } : { defaultChecked: f.semNota })}
            className="size-5 accent-primary"
          />
          {t("semNota")}
        </label>
      </div>
    </div>
  );
}

type ContagemProps = { n: number | null; ocultosZero?: number; onMostrar?: () => void };

// F1.3 count (live region) and the score-0 items the default filter hides (F3.5, P-15).
export function Contagem({ n, ocultosZero = 0, onMostrar }: ContagemProps) {
  const t = useTranslations("lista");
  return (
    <div className="mt-4 mb-3 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <p role="status" aria-live="polite" className="tabular-nums">
        {n == null ? t("carregando") : t.rich("contagem", { n, b: (c) => <strong className="text-foreground">{c}</strong> })}
      </p>
      {n != null && ocultosZero > 0 && (
        <p className="flex items-center gap-2">
          <span aria-hidden>·</span>
          <span>{t("ocultos", { n: ocultosZero })}</span>
          <span aria-hidden>·</span>
          <button
            type="button"
            onClick={onMostrar}
            className="inline-flex min-h-11 cursor-pointer items-center px-1 font-semibold text-primary underline-offset-2 hover:underline"
          >
            {t("mostrar")}
          </button>
        </p>
      )}
    </div>
  );
}

const grade = "grid list-none gap-4 p-0 grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))]";

export function Grade({ cartoes, onAbrir, animationKey }: { cartoes: Cartao[]; onAbrir?: (href: string) => void; animationKey?: string }) {
  const locale = useLocale();
  const t = useTranslations();
  const tn = useTranslations("nota");
  return (
    <ul id="lista" className={grade}>
      {cartoes.map((c, index) => {
        const href = L(locale, c.href);
        // animationKey forces re-animation when filter/search changes
        return (
          <li key={`${c.id}-${animationKey ?? ""}`} style={{ animationDelay: `${Math.min(index * 50, 300)}ms` }} className="list-item-enter">
            <GlareHover className="block" variant="streak" glareOpacity={0.35} glareAngle={-45} glareSize={40} softness={0.7} mode="hover">
              <article className="card-interactive relative flex h-full flex-col rounded-lg border bg-card p-[18px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <SeloNota nota={c.nota} className="score-badge-enter" />
                  {c.desatualizado && (
                    <span title={t("nota.desatualizadoCurto")} className="inline-flex size-5 items-center justify-center rounded-full border border-dashed text-[11px] font-bold text-muted-foreground">
                      <span aria-hidden>!</span>
                      <span className="sr-only">{t("nota.desatualizadoCurto")}</span>
                    </span>
                  )}
                </span>
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t(`tipo.${c.tipo}`)}</span>
              </div>
              <h2 className="text-[17px] leading-snug font-bold wrap-anywhere">
                <Link
                  href={href}
                  prefetch={false}
                  onClick={onAbrir && (() => onAbrir(href))}
                  className="no-underline outline-none after:absolute after:inset-0 after:rounded-lg"
                >
                  {c.titulo}
                </Link>
              </h2>
              <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{c.descricao}</p>
              {c.nota === 0 && (
                <p className="mt-3 flex items-start gap-2 rounded-sm border border-bad-border bg-bad px-2.5 py-2 text-[13px] font-semibold text-bad-foreground">
                  <Escudo f={faixa(0)} className="mt-px size-4" />
                  <span>
                    {c.portao
                      ? t("nota.grave", { motivo: textoMotivo(c.portao, locale) })
                      : tn("semPortao")}
                  </span>
                </p>
              )}
              {/* Spacer: the meta row sits at the bottom; the clamped description never stretches. */}
              <div className="flex-1" />
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted-foreground">
                <Etiqueta categoria={c.categoria} />
                <Fonte tier={c.fonteTier} repositorio={c.repositorio} />
                {c.skills > 0 && <span className="ml-auto">{t("lista.skills", { n: c.skills })}</span>}
              </p>
            </article>
          </GlareHover>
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
        <li key={i} aria-hidden="true" className="rounded-lg border p-[18px] skeleton-shimmer" style={{ animationDelay: `${i * 100}ms` }}>
          <div className="h-[22px] w-[45%] rounded-full" />
          <div className="mt-3.5 h-[18px] w-[60%] rounded-md" />
          <div className="mt-3 h-3 rounded-md" />
          <div className="mt-2 h-3 w-4/5 rounded-md" />
          <div className="mt-4 h-5 w-[60%] rounded-md" />
        </li>
      ))}
    </ul>
  );
}

export function Aviso({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-card px-4 py-12 text-center">
      <h2 className="mb-2 text-xl font-bold wrap-anywhere">{titulo}</h2>
      <p className="mb-5 text-muted-foreground">{texto}</p>
      {children}
    </div>
  );
}
