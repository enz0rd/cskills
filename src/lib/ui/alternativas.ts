// F8.6: each page links to its version in the other language (<link rel="alternate" hreflang>).
// `caminho` is the path without the language prefix ("/", "/sobre", "/plugin/…").
export function alternativas(caminho: string) {
  const c = caminho === "/" ? "" : caminho;
  return { languages: { "pt-BR": `/pt${c}`, en: `/en${c}`, "x-default": `/en${c}` } };
}
