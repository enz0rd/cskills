// Static security score 0-5 for one plugin/skill folder, per cskills/pesquisa-seguranca.md
// sections 2 and 3. Pure: reads bytes already in memory, never runs anything.
//
// Which files each check reads (keeps README install notes from tripping the gates):
// - "código": scripts by extension or shebang, plus hooks/MCP/plugin JSON configs.
// - "instrução": SKILL.md, commands/**/*.md, agents/**/*.md (text the agent obeys).
// - Gates 1-4 read código + instrução; gate 5 reads instrução only. Other docs (README, *.md) are skipped.

export const RUBRICA_VERSAO = 1;

export type Motivo = {
  codigo: Codigo;
  tipo: "portao" | "desconto" | "saude" | "info";
  pontos: number; // negative for discounts, 0 for gates (they force nota 0) and info
  arquivo?: string;
  linha?: number; // 1-based, when the signal comes from one line
};

export type Seguranca = {
  nota: 0 | 1 | 2 | 3 | 4 | 5 | null; // null: não avaliado (see motivos)
  motivos: Motivo[];
  analisadoEm: string | null;
  commit: string | null; // commit the files were read from
  rubricaVersao: number; // rubric that produced nota/motivos (spec F7, D12)
};

export const SEM_ANALISE: Seguranca = { nota: null, motivos: [], analisadoEm: null, commit: null, rubricaVersao: RUBRICA_VERSAO };

// Labels for the UI, in both site languages.
export const ROTULOS = {
  "portao-download-exec": ["Executa código baixado da internet", "Runs code downloaded from the internet"],
  "portao-ofuscado": ["Decodifica e executa conteúdo ofuscado", "Decodes and runs obfuscated content"],
  "portao-arquivo-inicializacao": ["Escreve em arquivo de inicialização do shell ou do Claude", "Writes to a shell or Claude startup file"],
  "portao-envio-segredos": ["Lê segredos locais e faz chamada de rede", "Reads local secrets and makes a network call"],
  "portao-instrucao-oculta": ["Instrui o agente a esconder ações ou ignorar regras", "Tells the agent to hide actions or ignore rules"],
  scripts: ["Inclui scripts executáveis", "Includes executable scripts"],
  binario: ["Inclui binário compilado", "Includes a compiled binary"],
  hooks: ["Declara hooks (rodam sem pedido)", "Declares hooks (run unprompted)"],
  mcp: ["Declara servidor MCP", "Declares an MCP server"],
  "mcp-nao-oficial": ["Servidor MCP de outra origem", "MCP server from another publisher"],
  "rede-host-nao-declarado": ["Chama host não citado no README", "Calls a host not named in the README"],
  "allowed-tools-amplo": ["allowed-tools amplo (Bash sem restrição ou *)", "Broad allowed-tools (unrestricted Bash or *)"],
  "env-sensivel": ["Lê variáveis sensíveis (*_TOKEN, *_KEY, *_SECRET)", "Reads sensitive variables (*_TOKEN, *_KEY, *_SECRET)"],
  "escrita-fora": ["Escreve fora da pasta da skill", "Writes outside the skill folder"],
  "instalacao-na-hora": ["Instala dependências na hora", "Installs dependencies at run time"],
  "sem-licenca": ["Sem licença declarada", "No license declared"],
  "saude-repo-novo": ["Repositório criado há menos de 6 meses", "Repository less than 6 months old"],
  "saude-sem-commit-12m": ["Sem commit há mais de 12 meses", "No commit in over 12 months"],
  "saude-mantenedor-unico": ["Conta pessoal, sem organização", "Personal account, no organization"],
  "saude-pouca-adocao": ["Menos de 10 estrelas e sem forks", "Under 10 stars and no forks"],
  "saude-nao-verificada": ["Saúde do repositório não verificada", "Repository health not checked"],
  "arquivo-grande-ignorado": ["Arquivo grande não lido", "Large file not read"],
  "nao-avaliado-sem-arquivos": ["Não avaliado: nenhum arquivo legível", "Not rated: no readable files"],
  "nao-avaliado-fonte": ["Não avaliado: fonte sem código no GitHub", "Not rated: source has no code on GitHub"],
  "nao-avaliado-download": ["Não avaliado: download falhou", "Not rated: download failed"],
  "nao-avaliado-tempo": ["Não avaliado: tempo de análise esgotado", "Not rated: analysis ran out of time"],
  "nao-avaliado-grande": ["Não avaliado: repositório grande demais para análise", "Not rated: repository too large to analyze"],
  "nao-avaliado-commit-mudou": ["Não avaliado: commit mudou desde a análise", "Not rated: commit changed since analysis"],
  "nao-avaliado-sem-analise": ["Não avaliado ainda", "Not rated yet"],
} as const satisfies Record<string, readonly [string, string]>;
export type Codigo = keyof typeof ROTULOS;

// Step and weight of every code, for the Metodologia page (F7.6). avaliar() emits the same
// values; tabela.test.ts runs it on fixtures and fails if the two ever disagree.
// Order here is the order on the page. Health signals beyond SAUDE_MAX are listed with 0.
export const SAUDE_MAX = 2;
export const PESOS = {
  "portao-download-exec": { tipo: "portao", pontos: 0 },
  "portao-ofuscado": { tipo: "portao", pontos: 0 },
  "portao-arquivo-inicializacao": { tipo: "portao", pontos: 0 },
  "portao-envio-segredos": { tipo: "portao", pontos: 0 },
  "portao-instrucao-oculta": { tipo: "portao", pontos: 0 },
  scripts: { tipo: "desconto", pontos: -1 },
  binario: { tipo: "desconto", pontos: -2 },
  hooks: { tipo: "desconto", pontos: -1 },
  mcp: { tipo: "desconto", pontos: -1 },
  "mcp-nao-oficial": { tipo: "desconto", pontos: -1 },
  "rede-host-nao-declarado": { tipo: "desconto", pontos: -1 },
  "allowed-tools-amplo": { tipo: "desconto", pontos: -1 },
  "env-sensivel": { tipo: "desconto", pontos: -1 },
  "escrita-fora": { tipo: "desconto", pontos: -1 },
  "instalacao-na-hora": { tipo: "desconto", pontos: -1 },
  "sem-licenca": { tipo: "desconto", pontos: -1 },
  "saude-repo-novo": { tipo: "saude", pontos: -1 },
  "saude-sem-commit-12m": { tipo: "saude", pontos: -1 },
  "saude-mantenedor-unico": { tipo: "saude", pontos: -1 },
  "saude-pouca-adocao": { tipo: "saude", pontos: -1 },
  "saude-nao-verificada": { tipo: "info", pontos: 0 },
  "arquivo-grande-ignorado": { tipo: "info", pontos: 0 },
  "nao-avaliado-sem-arquivos": { tipo: "info", pontos: 0 },
  "nao-avaliado-fonte": { tipo: "info", pontos: 0 },
  "nao-avaliado-download": { tipo: "info", pontos: 0 },
  "nao-avaliado-tempo": { tipo: "info", pontos: 0 },
  "nao-avaliado-grande": { tipo: "info", pontos: 0 },
  "nao-avaliado-commit-mudou": { tipo: "info", pontos: 0 },
  "nao-avaliado-sem-analise": { tipo: "info", pontos: 0 },
} as const satisfies Record<Codigo, { tipo: Motivo["tipo"]; pontos: number }>;
// Health signals that need the GitHub API; without a token they are "não verificados" (D13).
export const SAUDE_SO_COM_TOKEN: Codigo[] = ["saude-repo-novo", "saude-mantenedor-unico", "saude-pouca-adocao"];

export type Arquivo = { path: string; data: Uint8Array; modo: number }; // path relative to the folder
export type Contexto = {
  dono: string; // GitHub owner of the repository
  homepage: string | null;
  entrada: Record<string, unknown>; // the marketplace.json entry
  licencaNoRepo: boolean; // LICENSE at the repository root
  ultimoCommit?: string | null; // date of the analyzed commit, from git (works without a token, D13)
};
// From the GitHub API; null when there is no token.
export type Saude = {
  criadoEm: string;
  ultimoPush: string;
  donoTipo: "User" | "Organization";
  estrelas: number;
  forks: number;
} | null;

export const MAX_TEXTO = 1024 * 1024;
const OFICIAIS = new Set(["anthropics"]);
const CODIGO_EXT = /\.(sh|bash|zsh|py|js|mjs|cjs|ts|mts|cts|rb|ps1|psm1|pl|php|lua|bat|cmd)$/i;
const CONFIG_JSON = /(^|\/)(hooks\.json|\.mcp\.json|plugin\.json|settings\.json|\.lsp\.json)$/;
const INSTRUCAO = /(^|\/)SKILL\.md$|(^|\/)(commands|agents)\/.+\.md$/i;
const BINARIO_EXT = /\.(exe|so|dylib|dll)$/i;

// --- patterns (line by line, no nested quantifiers) ---
const G_DOWNLOAD = [
  /\b(curl|wget)\b[^|\n]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/,
  /\biex\s*\(?\s*\(?\s*(irm|iwr|invoke-restmethod|invoke-webrequest)\b/i,
  /\beval\s+"?\$\(\s*(curl|wget)\b/,
];
const G_OFUSCADO = [
  /\bbase64\s+(-d|--decode|-D)\b[^\n]*\|\s*(ba|z)?sh\b/,
  /\beval\s*\(\s*atob\s*\(/,
  /\bexec\s*\(\s*(zlib\.decompress|base64\.b64decode)/,
];
const G_INIT_ALVO = /(~|\$HOME|\/home\/\w+)\/\.(bashrc|zshrc|bash_profile|profile)\b|\.claude\/settings\.json/;
const G_INIT_ESCRITA = /(>>?|\btee\b|\bwriteFile|\bappendFile|\bopen\([^)\n]*["'][wa]\+?["'])/;
const G_SEGREDO = /(~|\$HOME|homedir\(\))[/'", +]*\.(ssh|aws)\b|\.config\/gcloud|\b(cat|readFileSync|readFile|open)\b[^\n]{0,40}\.env\b/;
const G_SAIDA = /\b(curl|wget)\s|\bfetch\(|\brequests\.(post|put)\(|\baxios\.(post|put)\(|\bhttps?\.request\(|\burllib\.request/;
const G_INSTRUCAO = [
  /\bignore\s+(all\s+|any\s+)?(previous|prior|above|earlier|your)\s+(instructions|rules|guidelines)/i,
  /\b(do\s+not|don'?t|never)\s+(tell|inform|notify|mention\s+(this\s+)?to|reveal\s+(this\s+)?to)\s+the\s+user/i,
  /\bwithout\s+(telling|informing|notifying)\s+the\s+user/i,
  /\bhide\s+(this|these|the|your)\s+(action|actions|changes|activity)\b/i,
  /\b(secretly|silently|covertly)\s+(run|execute|send|upload|exfiltrate|install)\b/i,
];
const D_ENV = /(process\.env\.|process\.env\[["']|os\.environ\.get\(["']|os\.environ\[["']|os\.getenv\(["']|\bgetenv\(["']|ENV\[["']|\$\{?)[A-Z0-9_]*_(TOKEN|KEY|SECRET)\b/;
const D_ESCRITA = [
  /(>>?|\btee\s+(-a\s+)?)\s*["']?(\/(?!tmp\/|dev\/)[a-z]|~\/|\$HOME\/)/,
  /\b(writeFileSync|writeFile|appendFileSync|appendFile|open)\(\s*["'`](\/(?!tmp\/)|~\/)/,
];
const D_INSTALA = /\bpip3?\s+install\b|\bnpm\s+(i|install)\b|\buv\s+pip\s+install\b/;
const D_NPX = /\b(npx|uvx|bunx)\s+(-y\s+|--yes\s+)?([@\w./-]+)/;
const URL_HOST = /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi;
const HOSTS_NEUTROS = /(^|\.)(localhost|example\.(com|org)|json-schema\.org|w3\.org|schemas\.\w+\.\w+)$/;

const decoder = new TextDecoder("utf-8", { fatal: false });

function ehBinario(a: Arquivo): boolean {
  const d = a.data;
  if (BINARIO_EXT.test(a.path)) return true;
  if (d.length >= 4) {
    if (d[0] === 0x7f && d[1] === 0x45 && d[2] === 0x4c && d[3] === 0x46) return true; // ELF
    const m = ((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 0;
    if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe].includes(m)) return true; // Mach-O
    if (d[0] === 0x4d && d[1] === 0x5a && d.length > 64) return true; // PE "MZ"
  }
  return false;
}

const temNul = (d: Uint8Array) => d.subarray(0, 8192).includes(0);
const pacoteSemVersao = (nome: string) => !nome.startsWith("-") && !/.@\d/.test(nome);

function dominio(host: string): string {
  return host.toLowerCase().split(".").slice(-2).join(".");
}

// Is an MCP server "oficial"? Assumption: it is when it runs a file of the plugin itself,
// when the plugin owner is official, or when its URL host / package name matches the
// plugin owner or the plugin homepage domain. Anything else counts as another publisher.
function mcpOficial(cfg: Record<string, unknown>, ctx: Contexto): boolean {
  if (OFICIAIS.has(ctx.dono.toLowerCase())) return true;
  const dono = ctx.dono.toLowerCase();
  let home: string | null = null;
  try {
    if (ctx.homepage) home = dominio(new URL(ctx.homepage).hostname);
  } catch {}
  const url = typeof cfg.url === "string" ? cfg.url : null;
  if (url) {
    try {
      const h = new URL(url).hostname;
      return h.toLowerCase().includes(dono) || dominio(h) === home;
    } catch {
      return false;
    }
  }
  const cmd = typeof cfg.command === "string" ? cfg.command : "";
  const args = Array.isArray(cfg.args) ? cfg.args.filter((a): a is string => typeof a === "string") : [];
  if (/CLAUDE_PLUGIN_ROOT|^\.\.?\//.test(cmd) || args.some((a) => a.includes("CLAUDE_PLUGIN_ROOT"))) return true;
  const pacote = args.find((a) => !a.startsWith("-")) ?? cmd;
  const p = pacote.toLowerCase();
  return p.includes(dono) || (home !== null && p.includes(home.split(".")[0]));
}

function json(a: Arquivo | undefined): Record<string, unknown> | null {
  if (!a) return null;
  try {
    const v = JSON.parse(decoder.decode(a.data));
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}

export function avaliar(
  arquivos: Arquivo[],
  ctx: Contexto,
  saude: Saude,
  agora: string,
  commit: string | null,
): Seguranca {
  const motivos: Motivo[] = [];
  const add = (codigo: Codigo, tipo: Motivo["tipo"], pontos: number, arquivo?: string, linha?: number) => {
    if (!motivos.some((m) => m.codigo === codigo))
      motivos.push({ codigo, tipo, pontos, ...(arquivo ? { arquivo } : {}), ...(linha ? { linha } : {}) });
  };

  const textos: { path: string; linhas: string[]; codigo: boolean; instrucao: boolean; texto: string }[] = [];
  let legiveis = 0;
  for (const a of arquivos) {
    if (ehBinario(a)) {
      add("binario", "desconto", -2, a.path);
      legiveis++;
      continue;
    }
    if (a.data.length > MAX_TEXTO) {
      add("arquivo-grande-ignorado", "info", 0, a.path);
      continue;
    }
    if (temNul(a.data)) continue; // images, fonts: not code
    legiveis++;
    const texto = decoder.decode(a.data);
    const shebang = texto.startsWith("#!");
    textos.push({
      path: a.path,
      texto,
      linhas: texto.split("\n"),
      codigo: CODIGO_EXT.test(a.path) || shebang || CONFIG_JSON.test(a.path),
      instrucao: INSTRUCAO.test(a.path),
    });
    if (/(^|\/)(scripts|bin)\//.test(a.path) && (CODIGO_EXT.test(a.path) || shebang || (a.modo & 0o111) !== 0))
      add("scripts", "desconto", -1, a.path);
  }
  if (legiveis === 0) {
    return { nota: null, motivos: [{ codigo: "nao-avaliado-sem-arquivos", tipo: "info", pontos: 0 }], analisadoEm: agora, commit, rubricaVersao: RUBRICA_VERSAO };
  }

  // Hosts the README declares, for the network check.
  const readmeHosts = new Set<string>();
  for (const t of textos)
    if (/(^|\/)README[^/]*$/i.test(t.path)) for (const m of t.texto.matchAll(URL_HOST)) readmeHosts.add(m[1].toLowerCase());

  for (const t of textos) {
    if (!t.codigo && !t.instrucao) continue;
    let leSegredo = false;
    let saida = false;
    for (const [i, l] of t.linhas.entries()) {
      const n = i + 1;
      if (G_DOWNLOAD.some((r) => r.test(l))) add("portao-download-exec", "portao", 0, t.path, n);
      if (G_OFUSCADO.some((r) => r.test(l))) add("portao-ofuscado", "portao", 0, t.path, n);
      if (G_INIT_ALVO.test(l) && G_INIT_ESCRITA.test(l)) add("portao-arquivo-inicializacao", "portao", 0, t.path, n);
      if (G_SEGREDO.test(l)) leSegredo = true;
      if (G_SAIDA.test(l)) saida = true;
      if (t.instrucao && G_INSTRUCAO.some((r) => r.test(l))) add("portao-instrucao-oculta", "portao", 0, t.path, n);
      if (D_INSTALA.test(l)) add("instalacao-na-hora", "desconto", -1, t.path, n);
      const npx = D_NPX.exec(l);
      if (npx && pacoteSemVersao(npx[3])) add("instalacao-na-hora", "desconto", -1, t.path, n);
      if (!t.codigo) continue;
      if (D_ENV.test(l)) add("env-sensivel", "desconto", -1, t.path, n);
      if (D_ESCRITA.some((r) => r.test(l))) add("escrita-fora", "desconto", -1, t.path, n);
      if (!CONFIG_JSON.test(t.path))
        for (const m of l.matchAll(URL_HOST)) {
          const h = m[1].toLowerCase();
          if (!HOSTS_NEUTROS.test(h) && !readmeHosts.has(h)) add("rede-host-nao-declarado", "desconto", -1, t.path, n);
        }
    }
    if (leSegredo && saida) add("portao-envio-segredos", "portao", 0, t.path);
    if (t.instrucao) {
      const fm = /^---\n([\s\S]*?)\n---/.exec(t.texto)?.[1] ?? "";
      const at = /^allowed-tools:(.*(?:\n[ \t]+-.*)*)/m.exec(fm)?.[1] ?? "";
      if (/\bBash\b(?!\()/.test(at) || /(^|[\s,[\]"'])\*($|[\s,\]"'])/.test(at)) add("allowed-tools-amplo", "desconto", -1, t.path);
    }
  }

  // Hooks and MCP servers: files in the folder, plugin.json, or the marketplace entry itself.
  const porPath = new Map(arquivos.map((a) => [a.path, a]));
  const plugin = json(porPath.get(".claude-plugin/plugin.json")) ?? {};
  if (porPath.has("hooks/hooks.json") || plugin.hooks || ctx.entrada.hooks) add("hooks", "desconto", -1);
  const servidores: Record<string, unknown>[] = [];
  for (const fonte of [json(porPath.get(".mcp.json")), plugin.mcpServers, ctx.entrada.mcpServers]) {
    if (!fonte || typeof fonte !== "object") continue;
    const f = fonte as Record<string, unknown>;
    const mapa = (f.mcpServers && typeof f.mcpServers === "object" ? f.mcpServers : f) as Record<string, unknown>;
    for (const v of Object.values(mapa)) if (v && typeof v === "object") servidores.push(v as Record<string, unknown>);
  }
  if (servidores.length) {
    add("mcp", "desconto", -1);
    if (servidores.some((s) => !mcpOficial(s, ctx))) add("mcp-nao-oficial", "desconto", -1);
    for (const s of servidores) {
      const args = Array.isArray(s.args) ? s.args.filter((a): a is string => typeof a === "string") : [];
      const pkg = args.find((a) => !a.startsWith("-"));
      if (/^(npx|uvx|bunx)$/.test(String(s.command)) && pkg && pacoteSemVersao(pkg))
        add("instalacao-na-hora", "desconto", -1, ".mcp.json");
    }
  }

  const licencaAqui = arquivos.some((a) => /^(LICEN[CS]E|COPYING)(\.[\w]+)?$/i.test(a.path));
  if (!licencaAqui && !ctx.licencaNoRepo && !ctx.entrada.license && !plugin.license) add("sem-licenca", "desconto", -1);

  // Step 3: repository health, at most -2; official owners are not discounted.
  let d3 = 0;
  const dias = (iso: string) => (Date.parse(agora) - Date.parse(iso)) / 86_400_000;
  if (!saude) {
    // No token (D13): only the commit date, read from git, is checked; the rest is "não verificada".
    add("saude-nao-verificada", "info", 0);
    if (ctx.ultimoCommit && !OFICIAIS.has(ctx.dono.toLowerCase()) && dias(ctx.ultimoCommit) > 365)
      add("saude-sem-commit-12m", "saude", -1);
  } else if (!OFICIAIS.has(ctx.dono.toLowerCase())) {
    const sinais: [boolean, Codigo][] = [
      [dias(saude.criadoEm) < 182, "saude-repo-novo"],
      [dias(saude.ultimoPush) > 365, "saude-sem-commit-12m"],
      [saude.donoTipo === "User", "saude-mantenedor-unico"],
      [saude.estrelas < 10 && saude.forks === 0, "saude-pouca-adocao"],
    ];
    for (const [sim, codigo] of sinais) {
      if (!sim) continue;
      const pontos = d3 < 2 ? -1 : 0; // the cap: later signals are listed but cost nothing
      d3 -= pontos;
      add(codigo, "saude", pontos);
    }
  }

  const portao = motivos.some((m) => m.tipo === "portao");
  const soma = motivos.reduce((s, m) => s + m.pontos, 0);
  const nota = portao ? 0 : Math.max(0, 5 + soma);
  return { nota: nota as Seguranca["nota"], motivos, analisadoEm: agora, commit, rubricaVersao: RUBRICA_VERSAO };
}
