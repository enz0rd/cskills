import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "cskills", template: "%s · cskills" },
  description: "Catálogo não oficial de plugins para Claude Code",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        {/* min-w-0: a flex child grows to its widest content otherwise (QA bug B2). */}
        <main id="conteudo" tabIndex={-1} className="min-w-0 flex-1 pt-6 pb-12 outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
