// Turns a raw marketplace.json into the one item shape the site uses.
// Pure: no network, no Next.js imports, so `node --test` can run it directly.

export type Item = {
  id: string; // "<plugin>@<marketplace>", unique
  nome: string; // the plugin name used in the install command
  titulo: string; // displayName when the source has one, else nome
  descricao: string;
  autor: string | null;
  categoria: string | null; // null: the UI shows "Sem categoria"
  marketplace: { nome: string; repo: string };
  origem: { tipo: string; url: string | null }; // https only
  homepage: string | null;
  skills: string[];
  instalar: string[]; // commands to paste into Claude Code, in order
  seguranca: Seguranca;
};

// Security score, filled by the build-time checker (not written yet): until then nota is null.
export type Seguranca = {
  nota: 0 | 1 | 2 | 3 | 4 | 5 | null;
  motivos: string[];
  analisadoEm: string | null;
};

export type Catalog = {
  marketplace: { nome: string; repo: string };
  lidoEm: string; // ISO time of the read
  total: number;
  descartados: { indice: number; motivo: string }[];
  itens: Item[];
};

type Raw = Record<string, unknown>;

// List order (bug B1): by the name shown (titulo = displayName or nome), ignoring
// case and accents; id breaks ties so the order is stable.
const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });
export const porTitulo = (a: Item, b: Item) =>
  collator.compare(a.titulo, b.titulo) || a.id.localeCompare(b.id);

const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

const https = (v: unknown): string | null => {
  const s = str(v);
  return s && s.startsWith("https://") ? s : null;
};

const stripGit = (url: string) => url.replace(/\.git$/, "").replace(/\/$/, "");

function resolveOrigem(source: unknown, repo: string): Item["origem"] {
  if (typeof source === "string") {
    const path = source.replace(/^\.\//, "");
    return { tipo: "relativo", url: `https://github.com/${repo}/tree/main/${path}` };
  }
  const s = source as Raw;
  const tipo = str(s.source) ?? "desconhecido";
  const url = https(s.url);
  switch (tipo) {
    case "url":
      return { tipo, url: url && stripGit(url) };
    case "git-subdir": {
      if (!url) return { tipo, url: null };
      const base = stripGit(url);
      const path = str(s.path);
      const ref = str(s.ref) ?? str(s.sha) ?? "HEAD";
      return {
        tipo,
        url: base.startsWith("https://github.com/") && path ? `${base}/tree/${ref}/${path}` : base,
      };
    }
    case "github":
      return { tipo, url: str(s.repo) ? `https://github.com/${str(s.repo)}` : null };
    case "npm":
      return { tipo, url: str(s.package) ? `https://www.npmjs.com/package/${str(s.package)}` : null };
    default: // "command", "archive", future kinds: no stable link
      return { tipo, url };
  }
}

function invalid(p: unknown): string | null {
  if (!p || typeof p !== "object") return "não é um objeto";
  const r = p as Raw;
  if (!str(r.name)) return "sem name";
  const s = r.source;
  if (typeof s === "string" ? !s.trim() : !s || typeof s !== "object" || !str((s as Raw).source))
    return "sem source";
  return null;
}

export function normalize(raw: unknown, repo: string, lidoEm: string): Catalog {
  const m = (raw ?? {}) as Raw;
  const marketplace = { nome: str(m.name) ?? repo.split("/")[1], repo };
  const plugins = Array.isArray(m.plugins) ? m.plugins : [];
  const descartados: Catalog["descartados"] = [];
  const seen = new Set<string>();
  const itens: Item[] = [];

  plugins.forEach((p, indice) => {
    const motivo = invalid(p);
    if (motivo) return void descartados.push({ indice, motivo });
    const r = p as Raw;
    const nome = str(r.name)!;
    const id = `${nome}@${marketplace.nome}`;
    if (seen.has(id)) return void descartados.push({ indice, motivo: `nome repetido: ${nome}` });
    seen.add(id);
    const origem = resolveOrigem(r.source, repo);
    const homepage = https(r.homepage);
    itens.push({
      id,
      nome,
      titulo: str(r.displayName) ?? nome,
      descricao: str(r.description) ?? "",
      autor: str((r.author as Raw | undefined)?.name),
      categoria: str(r.category),
      marketplace,
      origem: { tipo: origem.tipo, url: origem.url ?? homepage },
      homepage,
      skills: Array.isArray(r.skills)
        ? r.skills.flatMap((s) => (str(s) ? [str(s)!.replace(/\/$/, "").split("/").pop()!] : []))
        : [],
      instalar: [`/plugin marketplace add ${repo}`, `/plugin install ${nome}@${marketplace.nome}`],
      seguranca: { nota: null, motivos: [], analisadoEm: null },
    });
  });

  itens.sort(porTitulo);
  return { marketplace, lidoEm, total: itens.length, descartados, itens };
}
