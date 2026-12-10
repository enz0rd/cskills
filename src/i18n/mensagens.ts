import pt from "./pt.ts";
import en from "./en.ts";
import type { Locale } from "./routing.ts";

export const mensagens = { pt, en } satisfies Record<Locale, typeof pt>;
