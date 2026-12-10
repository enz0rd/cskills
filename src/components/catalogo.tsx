"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { CatalogIndex } from "@/lib/catalog";
import { criarBusca } from "@/lib/ui/busca";
import type { Categoria } from "@/lib/ui/categorias";
import { filtrado, filtrar, lerFiltro, ordemEfetiva, paraParametros, PADRAO, type Filtro } from "@/lib/ui/filtros";
import { ABERTO, carregarIndice, LISTA, trocarParametros } from "@/lib/ui/indice";
import { Aviso, btnContorno, btnPrimario, type Cartao, cartao, Contagem, Esqueletos, Filtros, Grade, LOTE } from "./lista";

// inicial/nInicial/ocultosInicial: the default view (no URL parameters), computed on the
// server with the same filtrar(), shown until the index arrives.
type Props = { inicial: Cartao[]; nInicial: number; ocultosInicial: number; total: number; categorias: Categoria[] };

export function Catalogo({ inicial, nInicial, ocultosInicial, total, categorias }: Props) {
  const t = useTranslations("lista");
  const sp = useSearchParams();
  const f = useMemo(() => lerFiltro(sp), [sp]);
  const comFiltro = filtrado(f) || f.ordem !== "";

  const [indice, setIndice] = useState<CatalogIndex | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [aberto, setAberto] = useState(false);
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
    const r = filtrar(indice.itens, f, f.q ? busca(f.q) : null);
    return { cartoes: r.itens.map(cartao), ocultosZero: r.ocultosZero };
  }, [indice, busca, f]);

  // Batch size resets when the search, a filter or the order changes.
  const chave = sp.toString();
  const [lote, setLote] = useState({ chave, n: LOTE });
  const n = lote.chave === chave ? lote.n : LOTE;

  // Animation key changes when filter/search params change, triggering re-animation
  const animationKey = sp.toString();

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
  const mudar = (parcial: Partial<Filtro>) => {
    // Picking the default order for the context stores nothing in the URL.
    if ("ordem" in parcial && parcial.ordem === ordemEfetiva({ q: f.q, ordem: "" })) parcial = { ...parcial, ordem: "" };
    trocarParametros(paraParametros(parcial));
  };
  const abrir = (href: string) => {
    sessionStorage.setItem(LISTA, window.location.pathname + window.location.search);
    sessionStorage.setItem(ABERTO, href);
  };
  const limpar = () => {
    if (f.q) {
      mudar({ q: "", ...(f.ordem === "rel" ? { ordem: "" as const } : {}) });
      (document.getElementById("busca") as HTMLInputElement | null)?.focus();
    } else mudar({ ...PADRAO, q: f.q, ordem: f.ordem });
  };

  let corpo: React.ReactNode;
  let mostrados: number | null = null;
  let ocultos = 0;
  let restantes = 0;
  if (resultado) {
    mostrados = resultado.cartoes.length;
    ocultos = resultado.ocultosZero;
    restantes = Math.max(0, mostrados - n);
    corpo = mostrados ? (
      <Grade cartoes={resultado.cartoes.slice(0, n)} onAbrir={abrir} animationKey={animationKey} />
    ) : (
      // B6: every match is a hidden score-0 item. Saying "nothing found" would be false.
      ocultos > 0 ? (
        <Aviso
          titulo={f.q ? t("vazioSoOcultosBusca", { q: f.q }) : t("vazioSoOcultosFiltro")}
          texto={t("vazioSoOcultosTexto", { n: ocultos })}
        >
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={btnPrimario} onClick={() => mudar({ notaMin: 0 })}>
              {t("mostrarOcultos", { n: ocultos })}
            </button>
            <button type="button" className={btnContorno} onClick={limpar}>
              {f.q ? t("limparBusca") : t("tirarFiltros")}
            </button>
          </div>
        </Aviso>
      ) : (
        <Aviso titulo={f.q ? t("vazioBusca", { q: f.q }) : t("vazioFiltro")} texto={t("vazioTexto")}>
          <button type="button" className={btnPrimario} onClick={limpar}>
            {f.q ? t("limparBusca") : t("tirarFiltros")}
          </button>
        </Aviso>
      )
    );
  } else if (erro) {
    corpo = (
      <Aviso titulo={t("erroTitulo")} texto={t("erroTexto")}>
        <button type="button" className={btnPrimario} onClick={() => (setErro(false), setTentativa((x) => x + 1))}>
          {t("tentar")}
        </button>
      </Aviso>
    );
  } else if (!comFiltro) {
    // Index still loading: the server's first batch is already the right answer.
    mostrados = nInicial;
    ocultos = ocultosInicial;
    restantes = n > LOTE ? 0 : nInicial - inicial.length;
    // B6: if the initial batch has only hidden score-0 items, show the proper empty state.
    if (inicial.length === 0 && ocultosInicial > 0) {
      corpo = (
        <Aviso
          titulo={t("vazioSoOcultosFiltro")}
          texto={t("vazioSoOcultosTexto", { n: ocultosInicial })}
        >
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={btnPrimario} onClick={() => mudar({ notaMin: 0 })}>
              {t("mostrarOcultos", { n: ocultosInicial })}
            </button>
            <button type="button" className={btnContorno} onClick={limpar}>
              {t("tirarFiltros")}
            </button>
          </div>
        </Aviso>
      );
    } else {
      corpo = (
        <>
          <Grade cartoes={inicial} onAbrir={abrir} />
          {n > LOTE && (
            <div className="mt-4">
              <Esqueletos />
            </div>
          )}
        </>
      );
    }
  } else corpo = <Esqueletos />;

  return (
    <>
      <Filtros
        categorias={categorias}
        total={total_}
        f={f}
        ordem={ordemEfetiva(f)}
        aberto={aberto}
        onAlternar={() => setAberto((a) => !a)}
        onMudar={mudar}
      />
      <div ref={lista}>
        {erro && !resultado ? null : <Contagem n={mostrados} ocultosZero={ocultos} onMostrar={() => mudar({ notaMin: 0 })} />}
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
              {t("mais", { n: restantes })}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
