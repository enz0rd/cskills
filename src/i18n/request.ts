import { getRequestConfig } from "next-intl/server";
import { locale as raiz } from "next/root-params";
import { ehLocale, routing } from "./routing.ts";
import { mensagens } from "./mensagens.ts";

// The locale comes from the [locale] root segment (next/root-params), not from a request
// header, so pages stay static under Cache Components.
export default getRequestConfig(async () => {
  const l = await raiz();
  const locale = ehLocale(l) ? l : routing.defaultLocale;
  return { locale, messages: mensagens[locale], timeZone: "America/Sao_Paulo" };
});
