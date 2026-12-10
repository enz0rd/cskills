"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const NOME: Record<Locale, string> = { pt: "Português", en: "English" };

// F8.3 / design LanguageSwitch: two links to the same page in each language, keeping the
// search, filters and order. Plain links: the proxy stores the choice in NEXT_LOCALE.
export function Idioma({ qs = "" }: { qs?: string }) {
  const locale = useLocale();
  const t = useTranslations("site");
  const pathname = usePathname();
  const resto = pathname.replace(/^\/(pt|en)(?=\/|$)/, "");
  return (
    <nav aria-label={t("idioma")} className="flex flex-none overflow-hidden rounded-sm border max-[539px]:order-2 max-[539px]:ml-auto">
      {routing.locales.map((l) => (
        <a
          key={l}
          href={`/${l}${resto}${qs ? `?${qs}` : ""}`}
          hrefLang={l === "pt" ? "pt-BR" : "en"}
          lang={l === "pt" ? "pt-BR" : "en"}
          aria-label={NOME[l]}
          aria-current={l === locale ? "page" : undefined}
          className={cn(
            "inline-grid min-h-11 min-w-11 place-items-center text-[13px] font-bold no-underline focus-visible:-outline-offset-4",
            l === locale ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {l.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}

// With the query string; the Suspense fallback (static HTML) is <Idioma /> without it.
export function IdiomaComBusca() {
  return <Idioma qs={useSearchParams().toString()} />;
}
