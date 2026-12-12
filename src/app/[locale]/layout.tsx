import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { SiteFooter, SiteHeader } from "@/components/site";
import { ehLocale, htmlLang, routing } from "@/i18n/routing";
import "../globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

// Both languages are prerendered (spec F8.1). Other values never reach here: the proxy
// redirects any path without /pt or /en.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    // Planned domain (spec D9), overridable per environment; makes hreflang and icons absolute.
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://cskills.enz0rd.com"),
    title: { default: "cskills", template: "%s · cskills" },
    description: t("descricao"),
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!ehLocale(locale)) notFound();
  return (
    <html lang={htmlLang(locale)} className={`${archivo.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <SiteHeader />
          {/* min-w-0: a flex child grows to its widest content otherwise (QA bug B2). */}
          <main id="conteudo" tabIndex={-1} className="relative isolate min-w-0 flex-1 pb-16 outline-none">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
