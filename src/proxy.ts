import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing.ts";

export default createMiddleware(routing);

// Not /api, not Next internals, not files (favicon.ico, images).
export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
