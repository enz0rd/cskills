import Link from "next/link";
import { FocarAoAbrir } from "@/components/detalhe";
import { btnPrimario } from "@/components/lista";
import { wrap } from "@/components/site";

export default function NaoEncontrado() {
  return (
    <div className={wrap}>
      <section aria-labelledby="titulo-404" className="rounded-lg border border-dashed bg-card px-4 py-12 text-center">
        <FocarAoAbrir id="titulo-404" />
        <h1 id="titulo-404" tabIndex={-1} className="mb-2 text-2xl font-bold outline-none">
          Plugin não encontrado
        </h1>
        <p className="mb-5 text-muted-foreground">Talvez tenha sido removido da fonte ou o endereço esteja errado.</p>
        <Link href="/" className={btnPrimario}>
          Ver todos os plugins
        </Link>
      </section>
    </div>
  );
}
