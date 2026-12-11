// Indexer (spec D3, D13). Runs as `prebuild` and `npm run scan`; later on a schedule in CI.
// Reads every source of sources.json (plus, with GITHUB_TOKEN, marketplaces found by code
// search), builds the items, scores each one with src/lib/seguranca/rubrica.ts and writes
// src/lib/catalog/generated/index.json, which getCatalog() serves.
//
// D10: static analysis only. Commits are resolved with `git ls-remote`; files come from the
// repository tarball at that commit, read in memory. Nothing downloaded is written to disk,
// run, installed or imported.
// D12: a score is reused when item + commit + rubric version are unchanged (from the previous index.json).
// Never fails the build: on any error the previous index.json (or the committed seed) stays.
//
// Env: CSKILLS_SCAN=0 skips the network (keeps the last index, or copies the seed);
// GITHUB_TOKEN (optional) turns on source 3 and full repository health;
// CSKILLS_SCAN_DEADLINE_MS caps the analysis (default 15 min).
// F6.5: a repository failing keeps its items' last result marked `desatualizadoDesde`; after
// 7 days of failure the item leaves the index (state in index.json `falhasDesde`).
import { execFile } from "node:child_process";
import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { aplicar, chave, naoAvaliado } from "../src/lib/seguranca/aplicar.ts";
import { anteriores, arquivosDoPlugin, desatualizar, descobrirMarketplaces, reaproveitavel, SHA, shaDoLsRemote, skillsDoRepo } from "../src/lib/catalog/indexador.ts";
import { loadIndex, type CatalogIndex, type Leitura, type Source } from "../src/lib/catalog/load.ts";
import { alvoDoPlugin, fonteTierDe, type Item } from "../src/lib/catalog/normalize.ts";
import { avaliar, MAX_TEXTO, RUBRICA_VERSAO, type Codigo, type Saude, type Seguranca } from "../src/lib/seguranca/rubrica.ts";
import { lerTarball, type Tarball } from "../src/lib/seguranca/tar.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const SAIDA = path.join(ROOT, "src/lib/catalog/generated/index.json");
const SEED = path.join(ROOT, "src/lib/catalog/index.seed.json");
const MAX_GZ = 20_000_000; // spec §6: up to 20 MB (decimal) per repository, compressed tarball
const MAX_TAR = 200 * 1024 * 1024; // gzip bomb guard
const MAX_ARQUIVOS = 2_000; // spec §6: up to 2,000 files per repository
const PARALELO = 6;
const PRAZO = Number(process.env.CSKILLS_SCAN_DEADLINE_MS ?? 15 * 60_000);
const TOKEN = process.env.GITHUB_TOKEN || null;
const LICENCA = /^(LICEN[CS]E|COPYING)(\.\w+)?$/i;

type Raw = Record<string, unknown>;
type Alvo = { item: Item; repo: string; ref: string; raiz: string; entrada: Raw };
class Grande extends Error {}

const inicio = Date.now();
const agora = new Date().toISOString();
const sh = promisify(execFile);
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function lerIndice(arq: string): Promise<CatalogIndex | null> {
  try {
    return JSON.parse(await readFile(arq, "utf8")) as CatalogIndex;
  } catch {
    return null;
  }
}

async function usarSemente() {
  await mkdir(path.dirname(SAIDA), { recursive: true });
  await copyFile(SEED, SAIDA);
}

async function gravar(idx: CatalogIndex) {
  await mkdir(path.dirname(SAIDA), { recursive: true });
  await writeFile(`${SAIDA}.tmp`, JSON.stringify(idx));
  await rename(`${SAIDA}.tmp`, SAIDA);
}

// No API: plain git over https (works without a token, D13). ls-remote runs no repository code.
async function resolverSha(repo: string, ref: string): Promise<string | null> {
  if (SHA.test(ref)) return ref;
  const { stdout } = await sh("git", ["ls-remote", "--", `https://github.com/${repo}.git`, ref], {
    timeout: 30_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  return shaDoLsRemote(stdout);
}

// Repository tarball at one commit, read in memory (codeload.github.com, not the API).
const tarballs = new Map<string, Promise<Tarball>>();
function baixar(repo: string, sha: string): Promise<Tarball> {
  const k = `${repo}@${sha}`;
  if (!tarballs.has(k)) {
    const p = (async () => {
      const res = await fetch(`https://codeload.github.com/${repo}/tar.gz/${sha}`, { signal: AbortSignal.timeout(90_000) });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      if (Number(res.headers.get("content-length") ?? 0) > MAX_GZ) throw new Grande();
      const partes: Uint8Array[] = [];
      let total = 0;
      const leitor = res.body.getReader();
      for (let r = await leitor.read(); !r.done; r = await leitor.read()) {
        total += r.value.length;
        if (total > MAX_GZ) {
          await leitor.cancel().catch(() => {});
          throw new Grande();
        }
        partes.push(r.value);
      }
      try {
        return lerTarball(Buffer.concat(partes), MAX_TAR, MAX_TEXTO);
      } catch (e) {
        throw /maxOutputLength|buffer/i.test(msg(e)) ? new Grande() : e;
      }
    })();
    p.catch(() => {});
    tarballs.set(k, p);
  }
  return tarballs.get(k)!;
}

// Repository health from the API: token only (D13).
const saudes = new Map<string, Promise<Saude>>();
function saudeDe(repo: string): Promise<Saude> {
  if (!TOKEN) return Promise.resolve(null);
  if (!saudes.has(repo))
    saudes.set(
      repo,
      fetch(`https://api.github.com/repos/${repo}`, {
        headers: { authorization: `Bearer ${TOKEN}`, "user-agent": "cskills-indexer", accept: "application/vnd.github+json" },
        signal: AbortSignal.timeout(20_000),
      })
        .then(async (r) => {
          if (!r.ok) return null;
          const j = (await r.json()) as Raw & { owner?: Raw };
          return {
            criadoEm: String(j.created_at),
            ultimoPush: String(j.pushed_at),
            donoTipo: j.owner?.type === "Organization" ? "Organization" : "User",
            estrelas: Number(j.stargazers_count ?? 0),
            forks: Number(j.forks_count ?? 0),
          } satisfies NonNullable<Saude>;
        })
        .catch(() => null),
    );
  return saudes.get(repo)!;
}

const doRaiz = (tb: Tarball, raiz: string) =>
  tb.arquivos.flatMap((a) => (!raiz ? [a] : a.path.startsWith(`${raiz}/`) ? [{ ...a, path: a.path.slice(raiz.length + 1) }] : []));

async function main() {
  const prev = await lerIndice(SAIDA);
  if (process.env.CSKILLS_SCAN === "0") {
    if (!prev) await usarSemente();
    return console.log(`[scan] pulado (CSKILLS_SCAN=0); usando ${prev ? `o índice de ${prev.geradoEm}` : "a semente vazia"}`);
  }

  const curadas = JSON.parse(await readFile(path.join(ROOT, "src/lib/catalog/sources.json"), "utf8")) as Source[];
  const bloqueados = new Set(
    (JSON.parse(await readFile(path.join(ROOT, "src/lib/catalog/blocklist.json"), "utf8")) as string[]).map((r) => r.toLowerCase()),
  );
  const desc = await descobrirMarketplaces({ token: TOKEN, fetchImpl: fetch, conhecidos: new Set(curadas.map((s) => s.repo)), bloqueados, agora });
  if (desc.erro) console.warn(`[scan] descoberta parou: ${desc.erro}`);
  const sources = [...curadas.filter((s) => !bloqueados.has(s.repo.toLowerCase())), ...desc.fontes];

  // Keep each marketplace.json as read, to give the rubric the raw entry (hooks, mcpServers).
  const raws = new Map<string, Raw>();
  const capturar: typeof fetch = async (url, init) => {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
    const m = /^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\//.exec(String(url));
    if (!res.ok || !m) return res;
    const texto = await res.text();
    try {
      raws.set(m[1], JSON.parse(texto));
    } catch {}
    return new Response(texto, { status: res.status, headers: res.headers });
  };
  const lerSkills = async (src: Source, lidoEm: string) => {
    const sha = await resolverSha(src.repo, src.ref);
    if (!sha) throw new Error(`ref ${src.ref} não encontrado`);
    // Skills in plugin folders are left to the marketplace source when the repository is also one.
    const tambemMarketplace = sources.some((s) => s.tipo === "marketplace" && s.repo === src.repo);
    const c = skillsDoRepo((await baixar(src.repo, sha)).arquivos, src, sha, lidoEm, src.fonteTier ?? fonteTierDe(src.repo), tambemMarketplace);
    for (const d of c.descartados) console.warn(`[scan] ${src.repo} skill descartada: ${d.motivo}`);
    return c;
  };

  let base: Leitura;
  try {
    base = await loadIndex(sources, anteriores(prev, sources), capturar, agora, lerSkills);
  } catch (e) {
    // A required source failed with no previous copy: keep what is there (F6.3).
    console.warn(`[scan] fontes falharam (${msg(e)}); mantendo o índice anterior`);
    if (!prev) await usarSemente();
    return;
  }

  // What to analyze for each item: repository, ref and folder.
  const prevSeg = new Map((prev?.itens ?? []).map((i) => [chave(i), i.seguranca] as const));
  // Last good result to keep when a repository fails: only one scored by this rubric (an older
  // one would show as "Não avaliado ainda" anyway; "download falhou" says more).
  const ultimo = (k: string) => {
    const s = prevSeg.get(k);
    return s?.rubricaVersao === RUBRICA_VERSAO ? s : undefined;
  };
  const resultados: Record<string, Seguranca> = {};
  // F6.5: whose repository or source failed now (falhou), or was not checked (adiado).
  const falhou = new Set<string>();
  const adiado = new Set<string>();
  const protegidos = new Set<string>();
  const grupos = new Map<string, Alvo[]>();
  for (const item of base.itens) {
    let alvo: Alvo;
    if (item.tipo === "skill") alvo = { item, repo: item.repositorio, ref: item.origem.sha ?? "HEAD", raiz: item.caminho, entrada: {} };
    else {
      const mk = item.marketplace!.repo;
      const raw = raws.get(mk);
      const entrada = ((Array.isArray(raw?.plugins) ? raw.plugins : []) as Raw[]).find((p) => p?.name === item.nome);
      if (!entrada) {
        // Source served from its last good copy: keep its last scores, marked out of date.
        resultados[chave(item)] = ultimo(chave(item)) ?? naoAvaliado("nao-avaliado-download");
        falhou.add(chave(item));
        if (sources.find((s) => s.repo === mk && s.tipo === "marketplace")?.obrigatoria) protegidos.add(chave(item));
        continue;
      }
      const a = alvoDoPlugin(entrada.source, mk, sources.find((s) => s.repo === mk)?.ref ?? "HEAD");
      if (!a) {
        resultados[chave(item)] = naoAvaliado("nao-avaliado-fonte");
        continue;
      }
      alvo = { item, ...a, entrada };
    }
    const k = `${alvo.repo}@${alvo.ref}`;
    grupos.set(k, [...(grupos.get(k) ?? []), alvo]);
  }

  let reusados = 0;
  const falhar = (alvos: Alvo[], codigo: Codigo) =>
    alvos.forEach(({ item }) => {
      resultados[chave(item)] = ultimo(chave(item)) ?? naoAvaliado(codigo);
      // Our own deadline is not a repository failure: it neither starts nor resets the 7 days.
      (codigo === "nao-avaliado-tempo" ? adiado : falhou).add(chave(item));
    });

  async function processar(alvos: Alvo[]) {
    const { repo, ref } = alvos[0];
    if (Date.now() - inicio > PRAZO) return falhar(alvos, "nao-avaliado-tempo");
    const sha = await resolverSha(repo, ref);
    if (!sha) throw new Error(`ref ${ref} não encontrado`);
    const novos = alvos.filter(({ item }) => {
      const s = reaproveitavel(prevSeg, item, sha);
      if (!s) return true;
      resultados[chave(item)] = s;
      reusados++;
      return false;
    });
    if (!novos.length) return;
    let tb: Tarball;
    try {
      tb = await baixar(repo, sha);
    } catch (e) {
      if (!(e instanceof Grande)) throw e;
      return novos.forEach(({ item }) => (resultados[chave(item)] = naoAvaliado("nao-avaliado-grande", { commit: sha, analisadoEm: agora })));
    } finally {
      tarballs.delete(`${repo}@${sha}`);
    }
    // Spec §6: the limit is per repository, on the files in the tarball.
    if (tb.arquivos.length > MAX_ARQUIVOS)
      return novos.forEach(({ item }) => (resultados[chave(item)] = naoAvaliado("nao-avaliado-grande", { commit: sha, analisadoEm: agora })));
    const saude = await saudeDe(repo);
    const licencaNoRepo = tb.arquivos.some((a) => LICENCA.test(a.path));
    for (const { item, raiz, entrada } of novos) {
      const arquivos = arquivosDoPlugin(doRaiz(tb, raiz), entrada);
      const ctx = { dono: repo.split("/")[0], nome: item.nome, homepage: item.homepage, entrada, licencaNoRepo, ultimoCommit: tb.commitEm };
      resultados[chave(item)] = avaliar(arquivos, ctx, saude, agora, sha);
    }
  }

  const fila = [...grupos.values()];
  console.log(`[scan] ${base.itens.length} itens em ${fila.length} repositórios; token: ${TOKEN ? "sim" : "não"}`);
  await Promise.all(
    Array.from({ length: PARALELO }, async () => {
      for (let alvos = fila.shift(); alvos; alvos = fila.shift()) {
        const g = alvos;
        await processar(g).catch((e) => {
          console.warn(`[scan] ${g[0].repo}@${g[0].ref}: ${msg(e)}`);
          falhar(g, "nao-avaliado-download");
        });
      }
    }),
  );
  tarballs.clear();

  // F6.5: mark items whose repository failed; drop them after 7 days of failure.
  const d = desatualizar({ itens: base.itens, resultados, falhou, adiado, protegidos, anteriores: prev?.falhasDesde ?? {}, agora });
  for (const item of d.removidos) {
    console.warn(`[scan] ${item.id} saiu do índice: falha desde ${d.falhasDesde[chave(item)]}`);
    const f = base.fontes.find((x) => (item.marketplace ? x.tipo === "marketplace" && x.repo === item.marketplace.repo : x.tipo === "skills-repo" && x.repo === item.repositorio));
    if (f) f.total--;
  }
  const idx: CatalogIndex = {
    ...aplicar({ ...base, itens: d.itens, total: d.itens.length }, { rubricaVersao: RUBRICA_VERSAO, itens: d.resultados }),
    geradoEm: agora,
    rubricaVersao: RUBRICA_VERSAO,
    comToken: !!TOKEN,
    falhasDesde: d.falhasDesde,
  };
  await gravar(idx);

  const dist: Record<string, number> = {};
  for (const i of idx.itens) dist[i.seguranca.nota ?? "não avaliado"] = (dist[i.seguranca.nota ?? "não avaliado"] ?? 0) + 1;
  console.log(`[scan] ${idx.total} itens (${reusados} reaproveitados); fontes: ${idx.fontes.map((f) => `${f.repo}[${f.tipo}]=${f.estado}:${f.total}${f.erro ? ` (${f.erro})` : ""}`).join(", ")}; ${(Buffer.byteLength(JSON.stringify(idx)) / 1e6).toFixed(2)} MB; ${((Date.now() - inicio) / 1000).toFixed(0)} s`);
  console.log(`[scan] notas: ${JSON.stringify(dist)}`);
}

main().catch(async (e) => {
  console.warn(`[scan] falhou, build segue com o índice anterior: ${msg(e)}`);
  if (!(await lerIndice(SAIDA))) await usarSemente().catch(() => {});
});
