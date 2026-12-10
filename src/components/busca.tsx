"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { trocarParametros } from "@/lib/ui/indice";

export function CampoBusca(props: React.ComponentProps<"input">) {
  const t = useTranslations("busca");
  return (
    <div role="search" className="relative min-w-0 flex-1 basis-full max-[539px]:order-3 min-[540px]:basis-0 md:ml-auto md:max-w-[560px]">
      <label htmlFor="busca" className="sr-only">
        {t("rotulo")}
      </label>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted-foreground" />
      <input
        id="busca"
        type="search"
        placeholder={t("rotulo")}
        autoComplete="off"
        spellCheck={false}
        aria-keyshortcuts="/"
        aria-controls="lista"
        className="peer min-h-11 w-full rounded-sm border border-input bg-card py-2.5 pr-11 pl-10 text-base text-foreground placeholder:text-muted-foreground"
        {...props}
      />
      <kbd
        aria-hidden
        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded border bg-muted px-[7px] py-1 font-mono text-xs leading-none text-muted-foreground peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden"
      >
        /
      </kbd>
    </div>
  );
}

// Typing updates ?q= after 60 ms (design: SearchBox). On the list (/pt, /en) it only
// rewrites the URL; elsewhere it goes back to the list with the term.
export function Busca() {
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
