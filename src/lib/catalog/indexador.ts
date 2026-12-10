// Pure helpers of the indexer (scripts/scan.ts), kept here so `npm test` covers them offline.
// Nothing here runs, installs or imports code from the repositories it reads (D10).
import { RUBRICA_VERSAO, type Arquivo, type Seguranca } from "../seguranca/rubrica.ts";
import { chave } from "../seguranca/aplicar.ts";
import { key, type CatalogIndex, type Source } from "./load.ts";
import { itemSkill, porTitulo, type Catalog, type FonteTier, type Item } from "./normalize.ts";

export const SHA = /^[0-9a-f]{40}$/;

// `git ls-remote <url> <ref>` output → commit sha. Annotated tags list the peeled commit as "^{}".
export function shaDoLsRemote(saida: string): string | null {
  const linhas = saida.trim().split("\n").map((l) => l.split("\t"));
  const sha = (linhas.find(([, ref]) => ref?.endsWith("^{}")) ?? linhas[0])?.[0]?.trim();
  return sha && SHA.test(sha) ? sha : null;
}

// Previous index.json → last good copy per source, so a source failing now keeps its items
// (marked "desatualizada" by loadIndex) instead of vanishing (spec §3, F6.3).
export function anteriores(prev: CatalogIndex | null, sources: Source[]): Map<string, Catalog> {
  const out = new Map<string, Catalog>();
  if (!prev) return out;
  for (const s of sources) {
    const f = prev.fontes.find((x) => x.repo === s.repo && x.tipo === s.tipo);
    if (!f?.lidoEm || f.estado === "erro") continue;
    const itens = prev.itens.filter((i) =>
      s.tipo === "marketplace" ? i.tipo === "plugin" && i.marketplace?.repo === s.repo : i.tipo === "skill" && !i.marketplace && i.repositorio === s.repo,
    );
    out.set(key(s), { marketplace: itens[0]?.marketplace ?? null, lidoEm: f.lidoEm, total: itens.length, descartados: f.descartados, itens });
  }
  return out;
}

// Results that depend on the network, not on the files: never reused, retried next run.
const TRANSITORIOS = new Set(["nao-avaliado-download", "nao-avaliado-tempo", "nao-avaliado-sem-analise"]);

// D12: the previous score is reused when the item, the commit and the rubric are the same.
export function reaproveitavel(prev: Map<string, Seguranca>, item: Pick<Item, "id" | "repositorio" | "marketplace">, sha: string): Seguranca | null {
  const s = prev.get(chave(item));
  if (!s || s.commit !== sha || s.rubricaVersao !== RUBRICA_VERSAO) return null;
  return s.motivos.some((m) => TRANSITORIOS.has(m.codigo)) ? null : s;
}

// Skills repository (spec D1, source 2): every folder with a SKILL.md, under src.path when set.
// Skills inside a plugin (a folder with .claude-plugin/plugin.json above them) stay with the plugin.
export function skillsDoRepo(arquivos: Arquivo[], src: Source, sha: string, lidoEm: string, fonteTier: FonteTier): Catalog {
  const base = (src.path ?? "").replace(/^\.?\/|\/$/g, "");
  const plugins = arquivos.flatMap((a) => (a.path.endsWith("/.claude-plugin/plugin.json") ? [a.path.slice(0, -"/.claude-plugin/plugin.json".length)] : []));
  const descartados: Catalog["descartados"] = [];
  const vistos = new Set<string>();
  const itens: Item[] = [];
  const dec = new TextDecoder();
  arquivos.forEach((a, indice) => {
    if (!/(^|\/)SKILL\.md$/.test(a.path)) return;
    const caminho = a.path.slice(0, -"/SKILL.md".length);
    if (!a.path.includes("/") || (base && !caminho.startsWith(`${base}/`) && caminho !== base)) return;
    if (plugins.some((p) => caminho.startsWith(`${p}/`))) return;
    const it = itemSkill({ repo: src.repo, sha, caminho, skillMd: dec.decode(a.data), fonteTier });
    if (typeof it === "string") return void descartados.push({ indice, motivo: it });
    if (vistos.has(it.id)) return void descartados.push({ indice, motivo: `nome repetido: ${it.nome}` });
    vistos.add(it.id);
    itens.push(it);
  });
  itens.sort(porTitulo);
  return { marketplace: null, lidoEm, total: itens.length, descartados, itens };
}

// Source 3 (spec §3, D13): GitHub code search for .claude-plugin/marketplace.json. Token only;
// without one this makes zero calls. SKILL.md discovery is not implemented yet.
export type Descoberta = { fontes: Source[]; chamadas: number; erro: string | null };

export async function descobrirMarketplaces(a: {
  token: string | null;
  fetchImpl: typeof fetch;
  conhecidos: Set<string>; // repos already in sources.json
  bloqueados: Set<string>; // blocklist.json
  agora: string;
  maxPaginas?: number; // search budget (10 per minute; spec: at most 100 per run)
  maxRepos?: number;
  esperar?: (ms: number) => Promise<void>;
}): Promise<Descoberta> {
  const out: Descoberta = { fontes: [], chamadas: 0, erro: null };
  if (!a.token) return out;
  const esperar = a.esperar ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const headers = { authorization: `Bearer ${a.token}`, accept: "application/vnd.github+json", "user-agent": "cskills-indexer" };
  const api = async (url: string) => {
    out.chamadas++;
    const r = await a.fetchImpl(url, { headers, signal: AbortSignal.timeout(30_000) });
    if (r.status === 403 || r.status === 429) throw new Error(`limite de taxa (HTTP ${r.status})`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as Record<string, unknown>;
  };
  const repos = new Set<string>();
  try {
    for (let p = 1; p <= (a.maxPaginas ?? 10); p++) {
      if (p > 1) await esperar(6_500); // stays under 10 code searches per minute
      const j = await api(`https://api.github.com/search/code?q=${encodeURIComponent("filename:marketplace.json path:.claude-plugin")}&per_page=100&page=${p}`);
      const itens = Array.isArray(j.items) ? (j.items as { path?: string; repository?: { full_name?: string } }[]) : [];
      for (const i of itens)
        if (i.path === ".claude-plugin/marketplace.json" && i.repository?.full_name) repos.add(i.repository.full_name);
      if (itens.length < 100) break;
    }
    for (const repo of [...repos].sort().slice(0, a.maxRepos ?? 500)) {
      if (a.conhecidos.has(repo) || a.bloqueados.has(repo.toLowerCase())) continue;
      const m = await api(`https://api.github.com/repos/${repo}`);
      const dias = (Date.parse(a.agora) - Date.parse(String(m.pushed_at))) / 86_400_000;
      // P-11: public, not archived, not a fork, ≥ 5 stars or a commit in the last 12 months.
      if (m.private || m.archived || m.fork) continue;
      if (Number(m.stargazers_count ?? 0) < 5 && !(dias <= 365)) continue;
      const ref = typeof m.default_branch === "string" ? m.default_branch : "HEAD";
      out.fontes.push({ tipo: "marketplace", repo, ref, path: ".claude-plugin/marketplace.json", fonteTier: "descoberta" });
    }
  } catch (e) {
    // 403/429 or network: stop discovering in this run, keep what was found (spec §6).
    out.erro = e instanceof Error ? e.message : String(e);
  }
  return out;
}

// A marketplace entry may point at a shared folder (often the repository root, `source: "./"`)
// and list its own components (`skills`, `commands`, `agents`). Then only those paths count,
// plus what the plugin loads from its root anyway (.claude-plugin/, hooks/, .mcp.json) and the
// README/LICENSE. Otherwise a plugin would inherit every signal of its sibling plugins.
export function arquivosDoPlugin(arquivos: Arquivo[], entrada: Record<string, unknown>): Arquivo[] {
  const lista = (v: unknown) => (typeof v === "string" ? [v] : Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  if (!["skills", "commands", "agents"].some((k) => lista(entrada[k]).length)) return arquivos;
  const caminhos = ["skills", "commands", "agents", "hooks", "mcpServers"]
    .flatMap((k) => lista(entrada[k]))
    .map((p) => p.replace(/^\.\//, "").replace(/\/$/, ""))
    .filter((p) => p && p !== "." && !p.split("/").includes(".."));
  const raiz = /^(\.claude-plugin\/|hooks\/|\.mcp\.json$|(README|LICEN[CS]E|COPYING)[^/]*$)/i;
  return arquivos.filter((a) => raiz.test(a.path) || caminhos.some((p) => a.path === p || a.path.startsWith(`${p}/`)));
}
