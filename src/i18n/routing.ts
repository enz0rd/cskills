import { defineRouting } from "next-intl/routing";

// Spec D5/F8: every page lives under /pt or /en. A path without a prefix redirects to the
// saved language (NEXT_LOCALE cookie), else to the browser's (Accept-Language: any pt → /pt,
// anything else → /en). The cookie is functional only (P-12) and lasts a year.
export const routing = defineRouting({
  locales: ["pt", "en"],
  defaultLocale: "en",
  localePrefix: "always",
  // B7: the HTML <link rel="alternate"> (lib/ui/alternativas.ts) is the only hreflang signal;
  // the middleware's Link header used other codes, another x-default and the request host.
  alternateLinks: false,
  localeCookie: { name: "NEXT_LOCALE", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" },
});

export type Locale = (typeof routing.locales)[number];

export const ehLocale = (v: unknown): v is Locale => routing.locales.includes(v as Locale);

// "/pt" + "/sobre" → "/pt/sobre"; "/" → "/pt".
export const L = (locale: Locale, caminho = "/") => (caminho === "/" ? `/${locale}` : `/${locale}${caminho}`);

export const htmlLang = (locale: Locale) => (locale === "pt" ? "pt-BR" : "en");
