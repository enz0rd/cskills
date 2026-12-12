"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { LISTA } from "@/lib/ui/indice";

// Opening a detail page puts focus on its title (design §4).
export function FocarAoAbrir({ id }: { id: string }) {
  useEffect(() => {
    document.getElementById(id)?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [id]);
  return null;
}

const nada = () => () => {};

// "← Todos os itens" returns to the list with the same search, filters and order, in the
// language of the current page (the list may have been opened in the other one).
export function Voltar() {
  const locale = useLocale();
  const t = useTranslations("detalhe");
  const salvo = useSyncExternalStore(
    nada,
    () => sessionStorage.getItem(LISTA),
    () => null,
  );
  const href = salvo ? salvo.replace(/^\/(pt|en)(?=[/?]|$)/, `/${locale}`) : `/${locale}`;
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] text-muted-foreground no-underline transition-colors duration-150 hover:text-foreground">
      <span aria-hidden>←</span> {t("voltar")}
    </Link>
  );
}

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = texto;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

// F4.4: exact text to the clipboard, "Copiado ✓" for 2 s, announced by a live region.
export function Comando({ rotulo, comando }: { rotulo: string; comando: string }) {
  const t = useTranslations("detalhe");
  const [feito, setFeito] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <li className="[counter-increment:passo]">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold before:inline-grid before:size-[22px] before:flex-none before:place-items-center before:rounded-full before:bg-muted before:text-xs before:tabular-nums before:content-[counter(passo)]">
        {rotulo}
      </p>
      <div className="flex flex-col overflow-hidden rounded-md border border-code-border bg-code text-code-foreground min-[480px]:flex-row">
        {/* Long commands wrap inside the block, never past the screen (QA bug B2). */}
        <pre className="m-0 min-w-0 flex-1 px-3.5 py-3 font-mono text-sm leading-normal whitespace-pre-wrap wrap-anywhere">
          <code>{comando}</code>
        </pre>
        <button
          type="button"
          aria-label={t("copiarAria", { comando })}
          onClick={async () => {
            await copiar(comando);
            setFeito(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setFeito(false), 2000);
          }}
          className={`m-1.5 inline-flex min-h-11 min-w-24 flex-none cursor-pointer items-center justify-center rounded-sm px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-offset-2 ${feito ? "bg-success/15 text-success" : "bg-primary text-primary-foreground hover:brightness-110"}`}
        >
          {feito ? t("copiado") : t("copiar")}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {feito ? t("copiadoVivo") : ""}
      </p>
    </li>
  );
}
