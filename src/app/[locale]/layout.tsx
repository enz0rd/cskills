import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { SiteFooter, SiteHeader } from "@/components/site";
import { Background } from "@/components/Background";
import { ehLocale, htmlLang, routing } from "@/i18n/routing";
import "../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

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
    <html lang={htmlLang(locale)} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col relative">
        {/* React Bits AeroShards animated background (CSS glows without WebGPU) */}
        <Background />
        <NextIntlClientProvider>
          <SiteHeader />
          {/* min-w-0: a flex child grows to its widest content otherwise (QA bug B2). */}
          <main id="conteudo" tabIndex={-1} className="min-w-0 flex-1 pt-6 pb-12 outline-none relative z-10 page-enter">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
