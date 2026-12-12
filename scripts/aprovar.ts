// Run by .github/workflows/aprovar.yml when an issue gets the "aprovado" label.
// Env: ISSUE_BODY, ISSUE_LABELS (comma list), GH_TOKEN (read-only use: repository lookup).
// Writes the changed JSON file and `titulo=` to $GITHUB_OUTPUT; on rejection writes the reason to
// motivo.txt (commented on the issue by the workflow) and exits 1.
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { aprovarCategoria, aprovarFonte, campos, repoDe, type InfoRepo } from "../src/lib/catalog/aprovar.ts";
import pt from "../src/i18n/pt.ts";

const ler = async (f: string) => JSON.parse(await readFile(f, "utf8"));
const etiquetas = (process.env.ISSUE_LABELS ?? "").split(",");
const c = campos(process.env.ISSUE_BODY ?? "");

async function info(repo: string): Promise<InfoRepo> {
  const h = { accept: "application/vnd.github+json", ...(process.env.GH_TOKEN ? { authorization: `Bearer ${process.env.GH_TOKEN}` } : {}) };
  const r = await fetch(`https://api.github.com/repos/${repo}`, { headers: h });
  if (!r.ok) return null;
  const m = (await r.json()) as { private: boolean; default_branch: string };
  const t = await fetch(`https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(m.default_branch)}?recursive=1`, { headers: h });
  const arvore = t.ok ? ((await t.json()) as { tree: { path: string }[] }).tree : [];
  return { publico: !m.private, ramo: m.default_branch, arquivos: arvore.map((x) => x.path) };
}

let r;
if (etiquetas.includes("categoria")) {
  const validas = Object.keys(pt.categorias).filter((k) => k !== "semCategoria");
  r = aprovarCategoria(c, await ler("src/lib/catalog/categorias.json"), validas);
} else if (etiquetas.includes("nova-fonte")) {
  const repo = repoDe(c["Repositório"] ?? "");
  r = aprovarFonte(c, await ler("src/lib/catalog/sources.json"), await ler("src/lib/catalog/blocklist.json"), repo ? await info(repo) : null);
} else {
  r = "a issue não tem a etiqueta categoria nem nova-fonte";
}

if (typeof r === "string") {
  await writeFile("motivo.txt", `Não apliquei esta sugestão: ${r}.\n`);
  console.error(r);
  process.exit(1);
}
await writeFile(r.arquivo, r.conteudo);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `titulo=${r.titulo.replace(/\n/g, " ")}\n`);
console.log(r.titulo);
