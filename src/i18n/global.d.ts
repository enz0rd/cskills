// Typed next-intl: t("chave") with a key that does not exist fails `tsc`.
import type { Mensagens } from "./pt.ts";
import type { routing } from "./routing.ts";

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: Mensagens;
  }
}
