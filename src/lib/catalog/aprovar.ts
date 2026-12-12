// Approved issue → one change to categorias.json or sources.json (run by .github/workflows/aprovar.yml
// through scripts/aprovar.ts). The issue body is written by anyone: every field is validated here and
// only used as data, never as a command.
import type { Source } from "./load.ts";

export type Mudanca = { arquivo: string; conteudo: string; titulo: string };

// Issue forms render each field as "### <label>\n\n<value>"; an empty one as "_No response_".
export function campos(corpo: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const bloco of corpo.replace(/\r/g, "").split(/^### /m).slice(1)) {
    const [rotulo, ...resto] = bloco.split("\n");
    const v = resto.join("\n").trim();
    out[rotulo.trim()] = v === "_No response_" ? "" : v;
  }
  return out;
}

const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";

// Item ids: "<plugin>@<marketplace>" or "<skill>@<owner>/<repo>".
const ID = /^[\w.-]+@[\w.-]+(\/[\w.-]+)?$/;

export function aprovarCategoria(c: Record<string, string>, correcoes: Record<string, string>, validas: string[]): Mudanca | string {
  const id = c["Item"] ?? "";
  const categoria = /^[a-z-]+/.exec(c["Categoria"] ?? "")?.[0] ?? "";
  if (!ID.test(id)) return `id de item inválido: ${JSON.stringify(id.slice(0, 100))}`;
  if (!validas.includes(categoria)) return `categoria inválida: ${JSON.stringify(categoria)}`;
  const novo = Object.fromEntries(Object.entries({ ...correcoes, [id]: categoria }).sort(([a], [b]) => a.localeCompare(b)));
  return { arquivo: "src/lib/catalog/categorias.json", conteudo: json(novo), titulo: `categoria: ${id} → ${categoria}` };
}

export const REPO = /^[A-Za-z0-9-]+\/[\w.-]+$/;

// "https://github.com/dono/repo(.git)(/...)" or "dono/repo" → "dono/repo".
export function repoDe(v: string): string | null {
  const r = v.trim().replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "").split("/").slice(0, 2).join("/");
  return REPO.test(r) && !r.includes("..") ? r : null;
}

// What the GitHub API says about the repository (fetched by the script).
export type InfoRepo = { publico: boolean; ramo: string; arquivos: string[] } | null;

export function aprovarFonte(c: Record<string, string>, sources: Source[], blocklist: string[], info: InfoRepo): Mudanca | string {
  const repo = repoDe(c["Repositório"] ?? "");
  if (!repo) return "repositório inválido: use dono/repo ou https://github.com/dono/repo";
  if (blocklist.some((b) => b.toLowerCase() === repo.toLowerCase())) return `${repo} está na blocklist`;
  if (sources.some((s) => s.repo.toLowerCase() === repo.toLowerCase())) return `${repo} já é uma fonte`;
  if (!info) return `${repo} não existe ou não foi possível ler`;
  if (!info.publico) return `${repo} não é público`;
  const marketplace = (c["Tipo"] ?? "").startsWith("marketplace");
  const pasta = (c["Pasta das skills"] ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (pasta && (!/^[\w./-]+$/.test(pasta) || pasta.split("/").includes(".."))) return `pasta inválida: ${JSON.stringify(pasta)}`;
  const nova: Source = marketplace
    ? { tipo: "marketplace", repo, ref: info.ramo, path: ".claude-plugin/marketplace.json", obrigatoria: false }
    : { tipo: "skills-repo", repo, ref: info.ramo, ...(pasta ? { path: pasta } : {}), obrigatoria: false };
  const achou = marketplace
    ? info.arquivos.includes(".claude-plugin/marketplace.json")
    : info.arquivos.some((f) => f.endsWith("SKILL.md") && (!pasta || f.startsWith(`${pasta}/`)));
  if (!achou) return marketplace ? `${repo} não tem .claude-plugin/marketplace.json` : `${repo} não tem SKILL.md${pasta ? ` em ${pasta}/` : ""}`;
  return { arquivo: "src/lib/catalog/sources.json", conteudo: json([...sources, nova]), titulo: `nova fonte: ${repo}` };
}
