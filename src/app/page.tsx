import { getCatalog } from "@/lib/catalog";

// Minimal list only; the real screens come from UI/UX and Frontend.
export default async function Home() {
  const { itens, total, lidoEm } = await getCatalog();
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">cskills</h1>
      <p className="text-sm text-muted-foreground">
        {total} plugins · dados de {new Date(lidoEm).toLocaleString("pt-BR", { timeZone: "UTC" })} UTC
      </p>
      <ul className="mt-6 space-y-4">
        {itens.map((i) => (
          <li key={i.id}>
            <a href={i.origem.url ?? undefined} target="_blank" rel="noopener noreferrer" className="font-medium underline">
              {i.titulo}
            </a>{" "}
            <span className="text-xs text-muted-foreground">{i.categoria ?? "Sem categoria"}</span>
            <p className="text-sm">{i.descricao}</p>
            <code className="text-xs">{i.instalar[1]}</code>
          </li>
        ))}
      </ul>
    </main>
  );
}
