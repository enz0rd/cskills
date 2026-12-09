import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog, type Fonte } from "@/lib/catalog";
import { FocarAoAbrir } from "@/components/detalhe";
import { wrap } from "@/components/site";
import { formatarData } from "@/lib/ui/plugin";

export const metadata: Metadata = { title: "Sobre" };

// Accepts the committed shape (desatualizada: boolean) and the newer one (estado).
type FonteLida = Fonte & { estado?: "ok" | "desatualizada" | "erro"; desatualizada?: boolean };
const estadoDe = (f: FonteLida) => f.estado ?? (f.desatualizada ? "desatualizada" : "ok");

export default async function Sobre() {
  const { fontes } = await getCatalog();
  return (
    <section aria-labelledby="titulo-sobre" className={wrap}>
      <div className="max-w-[68ch]">
        <FocarAoAbrir id="titulo-sobre" />
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-[15px] text-muted-foreground no-underline hover:text-foreground hover:underline">
          <span aria-hidden>←</span> Todos os plugins
        </Link>
        <h1 id="titulo-sobre" tabIndex={-1} className="mt-2 mb-3 text-[32px] font-bold outline-none">
          Sobre o cskills
        </h1>
        <p>Um jeito simples de achar plugins e skills para o Claude Code e copiar o comando certo de instalação.</p>
        <p className="mt-4 rounded-sm bg-muted px-3.5 py-3 text-sm">
          <strong>Site não oficial.</strong> Não tem vínculo com a Anthropic. Os dados vêm do catálogo público oficial de
          plugins do Claude Code e são relidos a cada 6 horas.
        </p>
        <h2 className="mt-8 text-xl font-bold">De onde vêm os dados</h2>
        <table className="mt-3 w-full border-collapse text-sm">
          <caption className="sr-only">Fontes de dados e estado de cada uma</caption>
          <thead>
            <tr className="text-left">
              {["Fonte", "Lida em", "Estado"].map((h) => (
                <th key={h} scope="col" className="border-b px-2 py-2.5 align-top">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(fontes as FonteLida[]).map((f) => {
              const estado = estadoDe(f);
              const data = f.lidoEm ? formatarData(f.lidoEm) : "Nunca";
              return (
                <tr key={`${f.repo}:${f.nome}`}>
                  <td className="border-b px-2 py-2.5 align-top wrap-anywhere">{f.repo}</td>
                  <td className="border-b px-2 py-2.5 align-top">{data}</td>
                  <td className="border-b px-2 py-2.5 align-top">
                    {estado === "ok" ? (
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-success-text before:size-2 before:rounded-full before:bg-current">
                        Atualizada
                      </span>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-warning before:size-2 before:rounded-full before:bg-current">
                          {estado === "erro" ? "Indisponível" : "Desatualizada"}
                        </span>
                        <br />
                        <span className="text-[13px] text-muted-foreground">
                          {estado === "erro"
                            ? "A leitura falhou e não há cópia anterior. Nova tentativa em até 6 horas."
                            : `A última leitura falhou. Mostrando os dados de ${data}. Nova tentativa em até 6 horas.`}
                        </span>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
