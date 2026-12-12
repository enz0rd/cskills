"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Simbolo } from "./marca";
import { useLocale, useTranslations } from "next-intl";
import { trocarParametros } from "@/lib/ui/indice";
import { cn } from "@/lib/utils";

type Campo = React.ComponentProps<"input"> & { grande?: boolean };

export function CampoBusca({ grande = false, className, ...props }: Campo) {
  const t = useTranslations("busca");
  return (
    <div role="search" className={cn("relative min-w-0", className)}>
      <label htmlFor="busca" className="sr-only">
        {t("rotulo")}
      </label>
      <Simbolo
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
          grande ? "left-4 size-6" : "left-3 size-5",
        )}
      />
      <input
        id="busca"
        type="search"
        placeholder={grande ? t("placeholderGrande") : t("rotulo")}
        autoComplete="off"
        spellCheck={false}
        aria-keyshortcuts="/"
        aria-controls="lista"
        className={cn(
          "peer w-full border border-input bg-card text-foreground placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus:border-ring focus:ring-4 focus:ring-ring/20 focus:outline-none",
          grande ? "min-h-14 rounded-lg pr-14 pl-13 text-lg shadow-card" : "min-h-11 rounded-md pr-11 pl-10 text-base",
        )}
        {...props}
      />
      <kbd
        aria-hidden
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-sm border bg-muted px-[7px] py-1 font-mono text-xs leading-none text-muted-foreground pointer-coarse:hidden peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden"
      >
        /
      </kbd>
    </div>
  );
}

// Typing updates ?q= after 60 ms (design: SearchBox). On the list (/pt, /en) it only
// rewrites the URL; elsewhere it goes back to the list with the term.
export function Busca({ grande = false, className }: { grande?: boolean; className?: string }) {
  const sp = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const lista = `/${useLocale()}`;
  const doUrl = pathname === lista ? (sp.get("q") ?? "") : "";
  const [valor, setValor] = useState(doUrl);
  const ref = useRef<HTMLInputElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  // URL changed from outside (Limpar busca, back/forward): follow it.
  const [ultimo, setUltimo] = useState(doUrl);
  if (doUrl !== ultimo) {
    setUltimo(doUrl);
    if (doUrl !== valor.trim()) setValor(doUrl);
  }

  const gravar = (v: string) => {
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      const q = v.trim();
      // Relevance only exists with a search: clearing the term drops it.
      const rel = !q && new URLSearchParams(window.location.search).get("ordem") === "rel";
      if (window.location.pathname === lista) trocarParametros({ q, ...(rel ? { ordem: "" } : {}) });
      else if (q) router.push(`${lista}?q=${encodeURIComponent(q)}`);
    }, 60);
  };

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName) || alvo.isContentEditable) return;
      e.preventDefault();
      ref.current?.focus();
    };
    document.addEventListener("keydown", atalho);
    return () => document.removeEventListener("keydown", atalho);
  }, []);

  return (
    <CampoBusca
      grande={grande}
      className={className}
      ref={ref}
      value={valor}
      onChange={(e) => {
        setValor(e.target.value);
        gravar(e.target.value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && valor) {
          e.preventDefault();
          setValor("");
          gravar("");
        }
      }}
    />
  );
}

// Header search on every page but the list, where the big search in the hero takes its place
// (one #busca on the page, one "/" shortcut).
export function BuscaCabecalho() {
  const locale = useLocale();
  if (usePathname() === `/${locale}`) return null;
  return (
    <Suspense fallback={<CampoBusca className="w-full max-w-[420px]" />}>
      <Busca className="w-full max-w-[420px]" />
    </Suspense>
  );
}
