// Presentational pieces of the list, with no hooks: the server fallback (first paint,
// before JS) and the interactive client list both render them.
import Link from "next/link";
import type { Item } from "@/lib/catalog";
import { rotulo, type Categoria } from "@/lib/ui/categorias";
import { hrefPlugin } from "@/lib/ui/plugin";
import { cn } from "@/lib/utils";

export type Cartao = {
  id: string;
  href: string;
  titulo: string;
  descricao: string;
  categoria: string | null;
  marketplace: string;
  skills: number;
};

export const LOTE = 60; // F1.4

export const cartao = (i: Item): Cartao => ({
  id: i.id,
  href: hrefPlugin(i),
  titulo: i.titulo,
  descricao: i.descricao,
  categoria: i.categoria,
  marketplace: i.marketplace?.nome ?? i.repositorio,
  skills: i.skills.length,
});

export const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border px-[18px] py-2.5 text-[15px] font-semibold no-underline transition-colors";
export const btnPrimario = cn(btn, "border-primary bg-primary text-primary-foreground hover:brightness-110");
export const btnContorno = cn(btn, "border-border bg-card text-foreground hover:bg-muted");

export function Etiqueta({ categoria }: { categoria: string | null }) {
  return (
    <span className="inline-block rounded-full bg-tag px-2 py-0.5 text-xs font-semibold text-tag-foreground">
      {rotulo(categoria)}
    </span>
  );
}

export function Cabecalho() {
  return (
    <div className="pt-4 pb-2">
      <h1 id="titulo-lista" className="text-[26px] leading-tight font-bold tracking-tight sm:text-4xl">Ache um plugin para o Claude Code</h1>
      <p className="mt-2 mb-5 max-w-[60ch] text-muted-foreground">
        Busque por tarefa ou nome, filtre por categoria e copie o comando de instalação.
      </p>
    </div>
  );
}

type FiltrosProps = {
  categorias: Categoria[];
  total: number;
  ativa: string; // "" = Todas
  onEscolher?: (valor: string) => void;
};

export function Filtros({ categorias, total, ativa, onEscolher }: FiltrosProps) {
  const opcoes = [{ valor: "", rotulo: "Todas", total }, ...categorias];
  return (
    <div>
      <div role="group" aria-label="Filtrar por categoria" className="hidden flex-wrap gap-2 sm:flex">
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            aria-pressed={o.valor === ativa}
            onClick={onEscolher && (() => onEscolher(o.valor))}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm",
              o.valor === ativa ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
            )}
          >
            {o.rotulo}
            <span className={cn("tabular-nums", o.valor === ativa ? "opacity-85" : "text-muted-foreground")}>{o.total}</span>
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-sm text-muted-foreground sm:hidden">
        <span>Categoria</span>
        <select
          {...(onEscolher ? { value: ativa, onChange: (e) => onEscolher(e.target.value) } : { defaultValue: ativa })}
          className="min-h-11 rounded-sm border border-input bg-card px-3 py-2 text-base text-foreground"
        >
          {opcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo} ({o.total})
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function Contagem({ mostrados, total, filtrado, carregando }: { mostrados: number; total: number; filtrado: boolean; carregando?: boolean }) {
  return (
    <p role="status" aria-live="polite" className="mt-4 mb-3 text-sm text-muted-foreground tabular-nums">
      {carregando ? (
        "Carregando plugins…"
      ) : filtrado ? (
        <>
          <strong className="text-foreground">{mostrados}</strong> de {total} plugins
        </>
      ) : (
        <>
          <strong className="text-foreground">{total}</strong> plugins
        </>
      )}
    </p>
  );
}

const grade = "grid list-none gap-4 p-0 grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))]";

export function Grade({ cartoes, onAbrir }: { cartoes: Cartao[]; onAbrir?: (href: string) => void }) {
  return (
    <ul id="lista" className={grade}>
      {cartoes.map((c) => (
        <li key={c.id}>
          <article className="relative flex h-full flex-col rounded-lg border bg-card p-[18px] transition-[border-color,box-shadow] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:border-ring hover:shadow-[0_4px_16px_-8px_rgb(67_56_202/0.35)]">
            <h2 className="text-[17px] leading-snug font-bold wrap-anywhere">
              <Link
                href={c.href}
                prefetch={false}
                onClick={onAbrir && (() => onAbrir(c.href))}
                className="no-underline outline-none after:absolute after:inset-0 after:rounded-lg"
              >
                {c.titulo}
              </Link>
            </h2>
            <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-muted-foreground">{c.descricao}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted-foreground">
              <Etiqueta categoria={c.categoria} />
              <span>{c.marketplace}</span>
              {c.skills > 0 && <span className="ml-auto">{c.skills === 1 ? "1 skill" : `${c.skills} skills`}</span>}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}

export function Esqueletos() {
  return (
    <ul className={grade} aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} aria-hidden="true" className="rounded-lg border p-[18px]">
          <div className="h-[18px] w-[55%] animate-pulse rounded-md bg-muted" />
          <div className="mt-3 h-3 animate-pulse rounded-md bg-muted" />
          <div className="mt-2 h-3 w-4/5 animate-pulse rounded-md bg-muted" />
          <div className="mt-4 h-5 w-[35%] animate-pulse rounded-md bg-muted" />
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
