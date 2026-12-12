// Turns a raw marketplace.json entry or a SKILL.md folder into the one item shape the site uses.
// Pure: no network, no Next.js imports, so `node --test` can run it directly.
import { SEM_ANALISE, type Seguranca } from "../seguranca/rubrica.ts";

export type TipoItem = "plugin" | "skill";

// Spec §3 "fonte": oficial = anthropics/claude-plugins-official; curada = sources.json; descoberta = code search (token only).
export type FonteTier = "oficial" | "curada" | "descoberta";

export const REPO_OFICIAL = "anthropics/claude-plugins-official";

export type Item = {
  // Plugin: "<plugin>@<marketplace name>", the same pair `/plugin install` uses, so two sources
  // claiming one marketplace name collide on purpose (first source wins, see loadIndex).
  // Skill: "<skill>@<owner>/<repo>". Scores are keyed by chave() in aplicar.ts, which adds the source repo.
  id: string;
  tipo: TipoItem;
  nome: string; // plugin: name used to install; skill: its folder name (install target)
  titulo: string; // displayName / SKILL.md name when present, else nome
  descricao: string;
  autor: string | null;
  categoria: string | null; // null: the UI shows "Sem categoria"
  marketplace: { nome: string; repo: string } | null; // plugins only; null for skills
  origem: { tipo: string; url: string | null; sha: string | null }; // url: https only; sha: commit pinned by the source, if any
  homepage: string | null;
  skills: string[]; // plugins only
  instalar: string[]; // every command to paste, in order (plugin: marketplace add + install)
  comandoInstalacao: string; // the main command (plugin: `/plugin install`; skill: the git copy command)
  fonteTier: FonteTier;
  repositorio: string; // "owner/repo" holding the item's files (code repo; marketplace repo when the code is not on GitHub)
  caminho: string; // folder inside repositorio ("" = repository root)
  seguranca: Seguranca;
};

export type { Seguranca } from "../seguranca/rubrica.ts";

export type Catalog = {
  marketplace: { nome: string; repo: string } | null; // null for a skills repository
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

function resolveOrigem(source: unknown, repo: string): Omit<Item["origem"], "sha"> {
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

const GITHUB_URL = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/;

// Where a marketplace entry's files live on GitHub: repo, ref and folder. null when the
// source is not a GitHub repository (npm, command, archive...), so it cannot be analyzed.
export function alvoDoPlugin(source: unknown, mkRepo: string, mkRef: string): { repo: string; ref: string; raiz: string } | null {
  if (typeof source === "string") return { repo: mkRepo, ref: mkRef, raiz: source.replace(/^\.\/?/, "").replace(/\/$/, "") };
  if (!source || typeof source !== "object") return null;
  const s = source as Raw;
  const tipo = str(s.source);
  const repo = tipo === "github" ? str(s.repo) : GITHUB_URL.exec(str(s.url) ?? "")?.[1] ?? null;
  if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo) || !["url", "git-subdir", "github"].includes(tipo ?? "")) return null;
  const raiz = tipo === "git-subdir" ? (str(s.path) ?? "").replace(/^\.\/|\/$/g, "") : "";
  return { repo, ref: str(s.sha) ?? str(s.ref) ?? "HEAD", raiz };
}

export const fonteTierDe = (repo: string): FonteTier => (repo === REPO_OFICIAL ? "oficial" : "curada");

export function normalize(raw: unknown, repo: string, lidoEm: string, fonteTier: FonteTier = fonteTierDe(repo), ref = "main"): Catalog {
  const m = (raw ?? {}) as Raw;
  const marketplaceNome = str(m.name) ?? repo.split("/")[1];
  const marketplace = { nome: marketplaceNome, repo };
  const plugins = Array.isArray(m.plugins) ? m.plugins : [];
  const descartados: Catalog["descartados"] = [];
  const seen = new Set<string>();
  const itens: Item[] = [];

  plugins.forEach((p, indice) => {
    const motivo = invalid(p);
    if (motivo) return void descartados.push({ indice, motivo });
    const r = p as Raw;
    const nome = str(r.name)!;
    const id = `${nome}@${marketplaceNome}`;
    if (seen.has(id)) return void descartados.push({ indice, motivo: `nome repetido: ${nome}` });
    seen.add(id);
    const origem = resolveOrigem(r.source, repo);
    const homepage = https(r.homepage);
    const alvo = alvoDoPlugin(r.source, repo, ref);
    const instalar = [`/plugin marketplace add ${repo}`, `/plugin install ${nome}@${marketplaceNome}`];
    itens.push({
      id,
      tipo: "plugin",
      nome,
      titulo: str(r.displayName) ?? nome,
      descricao: str(r.description) ?? "",
      autor: str((r.author as Raw | undefined)?.name),
      categoria: str(r.category),
      marketplace,
      origem: {
        tipo: origem.tipo,
        url: origem.url ?? homepage,
        sha: typeof r.source === "object" ? str((r.source as Raw).sha) : null,
      },
      homepage,
      skills: Array.isArray(r.skills)
        ? r.skills.flatMap((s) => (str(s) ? [str(s)!.replace(/\/$/, "").split("/").pop()!] : []))
        : [],
      instalar,
      comandoInstalacao: instalar[1],
      fonteTier,
      repositorio: alvo?.repo ?? repo,
      caminho: alvo?.raiz ?? "",
      seguranca: SEM_ANALISE,
    });
  });

  itens.sort(porTitulo);
  return { marketplace, lidoEm, total: itens.length, descartados, itens };
}

// The skill folder name and path end up in a shell command the user pastes (P-10), so only
// plain names are accepted: letters, digits, dot, dash, underscore; no "..".
const SEGURO = /^(?!\.\.?$)[A-Za-z0-9._-]+$/;

// Spec P-10: fetch the repository at the analyzed commit and copy only the skill folder.
// caminho "" (SKILL.md at the repository root): the whole checkout, without its .git folder.
export function comandoSkill(repo: string, sha: string, caminho: string, nome: string): string {
  return [
    `d=$(mktemp -d)`,
    `git -C "$d" init -q`,
    `git -C "$d" fetch -q --depth 1 https://github.com/${repo}.git ${sha}`,
    `git -C "$d" checkout -q FETCH_HEAD`,
    ...(caminho ? [] : [`rm -rf "$d/.git"`]),
    `mkdir -p ~/.claude/skills`,
    `cp -R "$d${caminho ? `/${caminho}` : ""}" ~/.claude/skills/${nome}`,
    `rm -rf "$d"`,
  ].join(" && ");
}

// One skill from a SKILL.md folder (spec D1). Returns a reason string when it is rejected.
export function itemSkill(a: {
  repo: string;
  sha: string;
  caminho: string; // folder of the SKILL.md, relative to the repository root ("" = the root)
  skillMd: string;
  fonteTier: FonteTier;
}): Item | string {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(a.skillMd)?.[1];
  if (fm === undefined) return "SKILL.md sem cabeçalho";
  const campo = (k: string) => {
    const m = new RegExp(`^${k}:[ \\t]*(.*)((?:\\r?\\n(?:[ \\t].*|[ \\t]*))*)`, "m").exec(fm);
    let v = m?.[1]?.trim();
    // YAML block scalar (`description: >-` / `|`): the value is the indented lines below, joined.
    if (v && /^[>|][-+]?$/.test(v)) v = m![2].split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(" ");
    v = v?.replace(/^(["'])(.*)\1$/, "$2");
    return v ? v : null;
  };
  const titulo = campo("name");
  const descricao = campo("description");
  if (!titulo || !descricao) return "SKILL.md sem name ou description";
  // Root SKILL.md: the repository is the skill and its name is the repository's.
  const partes = a.caminho ? a.caminho.split("/") : [];
  const nome = partes.at(-1) ?? a.repo.split("/")[1] ?? "";
  if (!SEGURO.test(nome) || !partes.every((p) => SEGURO.test(p)) || !/^[0-9a-f]{40}$/.test(a.sha) || !/^[\w.-]+\/[\w.-]+$/.test(a.repo))
    return `caminho ou nome inseguro para o comando de instalação: ${a.caminho}`;
  const cmd = comandoSkill(a.repo, a.sha, a.caminho, nome);
  return {
    id: `${nome}@${a.repo}`,
    tipo: "skill",
    nome,
    titulo,
    descricao,
    autor: a.repo.split("/")[0],
    categoria: null,
    marketplace: null,
    origem: { tipo: "skill", url: `https://github.com/${a.repo}/tree/${a.sha}${a.caminho ? `/${a.caminho}` : ""}`, sha: a.sha },
    homepage: null,
    skills: [],
    instalar: [cmd],
    comandoInstalacao: cmd,
    fonteTier: a.fonteTier,
    repositorio: a.repo,
    caminho: a.caminho,
    seguranca: SEM_ANALISE,
  };
}
