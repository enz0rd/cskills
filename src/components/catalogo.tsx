"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { CatalogIndex } from "@/lib/catalog";
import { criarBusca } from "@/lib/ui/busca";
import { naCategoria, type Categoria } from "@/lib/ui/categorias";
import { ABERTO, carregarIndice, LISTA, trocarParametros } from "@/lib/ui/indice";
import { Aviso, btnContorno, btnPrimario, type Cartao, cartao, Contagem, Esqueletos, Filtros, Grade, LOTE } from "./lista";


type Props = { inicial: Cartao[]; total: number; categorias: Categoria[] };

export function Catalogo({ inicial, total, categorias }: Props) {
  const sp = useSearchParams();
  const q = (sp.get("q") ?? "").trim();
  const cat = sp.get("categoria") ?? "";
  const filtrado = Boolean(q || cat);

  const [indice, setIndice] = useState<CatalogIndex | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;
    carregarIndice().then(
      (c) => vivo && (setIndice(c), setErro(false)),
      () => vivo && setErro(true),
    );
    return () => void (vivo = false);
  }, [tentativa]);

  const busca = useMemo(() => indice && criarBusca(indice.itens), [indice]);
  const resultado = useMemo(() => {
    if (!indice || !busca) return null;
    const porId = new Map(indice.itens.map((i) => [i.id, i]));
    const base = q ? busca(q).map((id) => porId.get(id)!) : indice.itens;
    return (cat ? base.filter((i) => naCategoria(i, cat)) : base).map(cartao);
  }, [indice, busca, q, cat]);

  // Batch size resets when the query or the category changes.
  const chave = `${q}\n${cat}`;
  const [lote, setLote] = useState({ chave, n: LOTE });
  const n = lote.chave === chave ? lote.n : LOTE;

  const lista = useRef<HTMLDivElement>(null);
  const focarEm = useRef<number | null>(null);
  useEffect(() => {
    const links = lista.current?.querySelectorAll<HTMLAnchorElement>("#lista h2 a");
    if (!links?.length) return;
    if (focarEm.current != null) {
      links[focarEm.current]?.focus();
      focarEm.current = null;
      return;
    }
    // Back from a detail page: focus the card that was opened.
    const aberto = sessionStorage.getItem(ABERTO);
    const link = aberto && [...links].find((a) => a.getAttribute("href") === aberto);
    if (link) link.focus();
    if (link || resultado) sessionStorage.removeItem(ABERTO);
  });

  const total_ = indice?.total ?? total;
  const escolher = (v: string) => trocarParametros({ categoria: v });
  const abrir = (href: string) => {
    sessionStorage.setItem(LISTA, window.location.pathname + window.location.search);
    sessionStorage.setItem(ABERTO, href);
  };
  const limpar = () => {
    if (q) {
      trocarParametros({ q: "" });
      const campo = document.getElementById("busca") as HTMLInputElement | null;
      campo?.focus();
    } else trocarParametros({ categoria: "" });
  };

  let corpo: React.ReactNode;
  let mostrados = 0;
  let restantes = 0;
  if (resultado) {
    mostrados = resultado.length;
    restantes = Math.max(0, resultado.length - n);
    corpo = resultado.length ? (
      <Grade cartoes={resultado.slice(0, n)} onAbrir={abrir} />
    ) : (
      <Aviso
        titulo={q ? `Nenhum plugin encontrado para “${q}”` : "Nenhum plugin nesta categoria"}
        texto="Tente outro termo, confira a grafia ou veja todas as categorias."
      >
        <button type="button" className={btnPrimario} onClick={limpar}>
          {q ? "Limpar busca" : "Ver todas as categorias"}
        </button>
      </Aviso>
    );
  } else if (erro) {
    corpo = (
      <Aviso titulo="Não foi possível carregar os plugins" texto="Confira a sua conexão e tente de novo.">
        <button type="button" className={btnPrimario} onClick={() => (setErro(false), setTentativa((t) => t + 1))}>
          Tentar de novo
        </button>
      </Aviso>
    );
  } else if (!filtrado) {
    // Index still loading: the server's first batch is already the right answer.
    mostrados = total;
    restantes = n > LOTE ? 0 : total - inicial.length;
    corpo = (
      <>
        <Grade cartoes={inicial} onAbrir={abrir} />
        {n > LOTE && <div className="mt-4"><Esqueletos /></div>}
      </>
    );
  } else corpo = <Esqueletos />;

  return (
    <>
      <Filtros categorias={categorias} total={total_} ativa={cat} onEscolher={escolher} />
      <div ref={lista}>
        {erro && !resultado ? null : (
          <Contagem mostrados={mostrados} total={total_} filtrado={filtrado} carregando={!resultado && filtrado && !erro} />
        )}
        {corpo}
        {restantes > 0 && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              className={btnContorno}
              onClick={() => {
                focarEm.current = n;
                setLote({ chave, n: n + LOTE });
              }}
            >
              Mostrar mais ({restantes} restantes)
            </button>
          </div>
        )}
      </div>
    </>
  );
}
