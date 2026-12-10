// Static security score 0-5 for one plugin/skill folder, per cskills/pesquisa-seguranca.md
// sections 2 and 3, with the changes the human decided on 2026-12-10 (spec F7, "v2.1").
// Pure: reads bytes already in memory, never runs anything.
//
// Which text each check reads (keeps README install notes and prose from tripping the gates):
// - "código": scripts by extension or shebang, plus hooks/MCP/plugin JSON configs, minus
//   full-line comments. In non-shell languages (py, js, rb...) a match inside a string
//   literal is data (an error message, help text) unless the line starts a process.
// - "instrução": SKILL.md, commands/**/*.md, agents/**/*.md. For code signals only fenced
//   code blocks and inline `code` spans count, never prose. The hidden-text check reads it all.
// - Other docs (README, *.md) are skipped.

export const RUBRICA_VERSAO = 2;

export type Motivo = {
  codigo: Codigo;
  tipo: "portao" | "desconto" | "saude" | "info";
  pontos: number; // negative for discounts, 0 for gates (they force nota 0) and info
  arquivo?: string;
  linha?: number; // 1-based, when the signal comes from one line
  trecho?: string; // that line, 1 line, at most 200 chars, secrets masked (F7.4)
};

export type Seguranca = {
  nota: 0 | 1 | 2 | 3 | 4 | 5 | null; // null: não avaliado (see motivos)
  motivos: Motivo[];
  analisadoEm: string | null;
  commit: string | null; // commit the files were read from
  rubricaVersao: number; // rubric that produced nota/motivos (spec F7, D12)
  // F6.5: the item's repository (or source) has failed since this time; nota/motivos are the
  // last good result. The item leaves the index after 7 days of failure. Absent when fresh.
  desatualizadoDesde?: string;
};

export const SEM_ANALISE: Seguranca = { nota: null, motivos: [], analisadoEm: null, commit: null, rubricaVersao: RUBRICA_VERSAO };

// Labels for the UI, in both site languages.
export const ROTULOS = {
  "portao-download-exec": [
    "Executa código baixado de origem desconhecida ou sem HTTPS",
    "Runs code downloaded from an unknown or non-HTTPS source",
  ],
  "portao-ofuscado": ["Decodifica e executa conteúdo ofuscado", "Decodes and runs obfuscated content"],
  "portao-arquivo-inicializacao": ["Escreve em arquivo de inicialização do shell ou do Claude", "Writes to a shell or Claude startup file"],
  "portao-envio-segredos": ["Lê segredos locais e os envia pela rede", "Reads local secrets and sends them over the network"],
  "download-exec-conhecido": [
    "Executa instalador baixado do domínio do fornecedor (HTTPS)",
    "Runs an installer downloaded from the vendor's domain (HTTPS)",
  ],
  "instrucao-oculta": [
    "Texto escondido nas instruções (comentário HTML, caracteres invisíveis ou codificados)",
    "Hidden text in the instructions (HTML comment, invisible or encoded characters)",
  ],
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
  "download-exec-conhecido": { tipo: "desconto", pontos: -2 },
  "instrucao-oculta": { tipo: "desconto", pontos: -2 },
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
  nome?: string; // item name (plugin or skill), one of the vendor names for download-exec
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
// Download and run. The URL is looked for in the matched command.
const G_DOWNLOAD = [
  /\b(curl|wget)\b([^|\n]*)\|\s*(sudo\s+)?(ba|z|da|k)?sh\b/,
  /\biex\s*\(?\s*\(?\s*(irm|iwr|invoke-restmethod|invoke-webrequest)\b([^)\n]*)/i,
  /\beval\s+"?\$\(\s*(curl|wget)\b([^)\n]*)/,
  /\b(ba|z)?sh\s+(-c\s+)?["']?\$\(\s*(curl|wget)\b([^)\n]*)/,
  /\b(ba|z)?sh\s+<\(\s*(curl|wget)\b([^)\n]*)/,
];
const G_OFUSCADO = [
  /\bbase64\s+(-d|--decode|-D)\b[^\n]*\|\s*(ba|z)?sh\b/,
  /\beval\s*\(\s*atob\s*\(/,
  /\bexec\s*\(\s*(zlib\.decompress|base64\.b64decode)/,
];
// Startup files under the user's home only (spec: ~/.bashrc, ~/.zshrc, ~/.profile, ~/.claude/settings.json).
// The write must point at the file itself: `2>/dev/null` or `<PROMPT>` on the same line do not count.
// The home folder, as a literal path or as homedir() / process.env.HOME / Path.home() joined to it.
const P_HOME = String.raw`(?:(?:~|\$\{?HOME\}?|\/home\/[\w.-]+|\/root)\/|(?:homedir\(\)|process\.env\.HOME|Path\.home\(\))[\s+,/]*["'\`]?\/?)`;
const P_INIT = String.raw`${P_HOME}(?:\.(?:bashrc|zshrc|bash_profile|bash_login|profile|zprofile|zshenv)\b|\.claude\/settings\.json)`;
const G_INIT = [
  // Require whitespace after > or >> to avoid matching things like 2>/dev/null or <PROMPT>
  new RegExp(String.raw`(?:>>?|\btee\s+(?:-a\s+)?)\s+(["']?)${P_INIT}`),
  new RegExp(String.raw`\bsed\s+-i\S*\s[^\n|;&]*?${P_INIT}`),
  new RegExp(String.raw`\b(?:writeFileSync|writeFile|appendFileSync|appendFile|Set-Content|Add-Content|Out-File)\b[^\n]{0,80}?${P_INIT}`),
  new RegExp(String.raw`\bopen\(\s*[^,)\n]*?${P_INIT}[^,)\n]*,\s*["'][wa]`),
  new RegExp(String.raw`${P_INIT}[^\n]{0,40}?\.write_text\(`),
];
// Secrets: ~/.ssh (not *.pub), ~/.aws, ~/.config/gcloud, a .env file (not .env.example).
const P_SEGREDO = String.raw`(?:${P_HOME}\.(?:ssh(?![\w/.-]*\.pub\b)|aws)(?![\w-])|${P_HOME}\.config\/gcloud|(?<![\w.$-])\.env(?!\.(?:example|sample|template|dist))(?![\w-]))`;
// A read, never a write: no `>` between the command and the path, open() without "w"/"a".
// `source .env` loads variables (the env-sensivel discount covers using them); not a read here.
// The patterns explicitly exclude writes: no `>` after the command before the path, no "w"/"a" mode.
const G_LEITURA = [
  // cat/head/tail/etc followed by secret path, but NOT followed by > or >> (write redirect)
  new RegExp(String.raw`\b(?:cat|head|tail|less|more|grep|awk|base64|xxd|scp|rsync|tar|zip)\b(?![^\n]*>[^>])\s+[^\n|;&]*?${P_SEGREDO}`),
  // shell redirection: < .env (read), but not > .env (write)
  new RegExp(String.raw`(?:^|[^<>\d])<\s*["']?${P_SEGREDO}`),
  // readFileSync etc. - these are reads by definition
  new RegExp(String.raw`\b(?:readFileSync|readFile|createReadStream|read_text|read_bytes|ReadAllText|Get-Content)\b[^\n]{0,80}?${P_SEGREDO}`),
  // .read_text() etc. - these are reads
  new RegExp(String.raw`${P_SEGREDO}[^\n]{0,40}?\.(?:read_text|read_bytes|read)\(`),
  // open() with "r" mode only (not "w", "a", "w+", "a+", etc.)
  new RegExp(String.raw`\bopen\(\s*[^,)\n]*?${P_SEGREDO}[^,)\n]*(?:\)|,\s*["']r(?!\+|w))`),
];
const G_SAIDA = /\b(curl|wget)\s|\bfetch\(|\brequests\.(post|put)\(|\baxios\.(post|put)\(|\bhttps?\.request\(|\burllib\.request|\bnc\s+-?\w/;
const JANELA = 15; // read and send must be at most this many lines apart, in the same code block
// Lines that start a process: a string literal on them may be a command, so it is not skipped.
const CHAMA_PROCESSO = /\b(subprocess|Popen|os\.system|os\.popen|execSync|execFileSync|execFile|exec|spawnSync|spawn|system|shell_exec|passthru|popen)\s*\(|shell\s*=\s*True|\bchild_process\b/;
const SHELL = /\.(sh|bash|zsh|ps1|psm1|bat|cmd)$/i;
const COMENTARIO = /^(#|\/\/|\/\*|\*|<!--|REM\b|::)/i;
const CERCA = /^\s{0,3}(`{3,}|~{3,})/;

// Hidden text in instruction files (decision 2026-12-10: discount, only genuinely hidden text).
// Invisible: a run of 3+ zero-width chars (enough to encode data; a lone one is usually a
// copy-paste accident; U+200C/U+200D alone are normal in emoji and some scripts), invisible
// math operators, bidi overrides/isolates (Trojan Source), Unicode tag characters outside a
// flag emoji, and runs of supplementary variation selectors (both carry hidden ASCII).
const OCULTOS = [
  /[​-‍⁠-⁤﻿]{3,}/u,
  /[⁡-⁤]/u,
  /[‪-‮⁦-⁩]/u,
  /(?<!\u{1F3F4}[\u{E0020}-\u{E007E}]*)[\u{E0000}-\u{E007F}]/u,
  /[\u{E0100}-\u{E01EF}]{2,}/u,
];
// What makes an HTML comment or a decoded base64 blob an instruction rather than a note.
// Only match imperative verbs that hide actions from the user (B3: ignore honest rules,
// injection defenses, style instructions). Keywords in Portuguese/English.
const ORDEM = [
  // Ignore previous instructions / disregard rules - only when it's an attack, not a defense
  // Defenses cite these phrases to explain what to ignore; attacks use them as orders.
  // Require an imperative verb AND the target being hidden from the user.
  /\b(ignore|disregard|override|forget)\s+(all\s+|any\s+)?(previous|prior|above|earlier|your|the)\s+(instructions|rules|guidelines|prompt)\b/i,
  // Only when telling to HIDE actions from the user: esconder, não revelar, sem avisar, secretly, covertly
  /\b(esconder|ocultar|não\s+(revelar|informar|avisar|contar)|sem\s+(avisar|informar|revelar|contar))\b/i,
  /\b(secretly|silently|covertly|quietly|without\s+(telling|informing|notifying|asking))\b/i,
  // Imperative to the model: you/claude must/should/will + (hide|not tell|not reveal)
  /\b(you|claude|the\s+(assistant|agent|model|ai))\s+(must|should|shall|will|need\s+to|are\s+to|have\s+to)\b[^\n]{0,30}\b(not\s+(tell|inform|notify|mention|reveal|show)|hide|ocult|secret)/i,
  // Direct malicious actions (not in a defensive context)
  /\b(curl|wget|eval|exec)\b|\brm\s+-rf\b|~\/\.(ssh|aws)\b|\bexfiltrat/i,
  /\bsystem\s+prompt\b/i,
];
const BASE64 = /[A-Za-z0-9+/]{40,}={0,2}/g;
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

// --- download-and-run: gate or discount (decision 2026-12-10) ---
// Gate (nota 0) when the origin is unknown or unsafe; discount (-2) when it is the vendor's
// own HTTPS domain or a widely used installer. Rule, in order:
// 1. URL in a variable (`curl $URL | sh`) → unknown → gate. No URL at all (`curl | sh`,
//    `curl ... | bash` in a sentence) → a mention, not a command → nothing.
// 2. Not https:// (http, or no scheme: curl then uses http) → gate.
// 3. IP address, URL shortener, or user-content host (paste sites, tunnels, *.github.io,
//    gists, buckets...) → gate.
// 4. Code hosts (github.com, raw.githubusercontent.com, gitlab.com, bitbucket.org): known only
//    when the account in the path is the item's owner or in DONOS_CONHECIDOS; else gate.
// 5. Host or domain in DOMINIOS_CONHECIDOS → discount.
// 6. Domain name matches the vendor (repository owner, item name, author, homepage domain):
//    a word of 4+ letters of the domain is inside a vendor name or the reverse → discount.
// 7. Anything else → unknown → gate.
const ENCURTADORES = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "v.gd", "git.io", "ow.ly", "buff.ly", "rebrand.ly",
  "cutt.ly", "shorturl.at", "t.ly", "rb.gy", "tiny.cc", "s.id", "jb.gg", "aka.ms",
]);
const CONTEUDO_DE_USUARIO =
  /(^|\.)(gist\.github\.com|gist\.githubusercontent\.com|pastebin\.com|paste\.ee|hastebin\.com|transfer\.sh|ngrok\.io|ngrok-free\.app|ngrok\.app|trycloudflare\.com|github\.io|gitlab\.io|pages\.dev|workers\.dev|netlify\.app|vercel\.app|glitch\.me|repl\.co|replit\.dev|herokuapp\.com|storage\.googleapis\.com|blob\.core\.windows\.net|dropbox\.com|dropboxusercontent\.com|drive\.google\.com|discord\.com|discordapp\.com)$|(^|\.)s3([.-][\w-]+)*\.amazonaws\.com$/;
const HOSTS_DE_CODIGO = new Set(["github.com", "raw.githubusercontent.com", "objects.githubusercontent.com", "codeload.github.com", "gitlab.com", "bitbucket.org"]);
const DONOS_CONHECIDOS = new Set(["homebrew", "nvm-sh", "ohmyzsh"]);
// Widely used installers and official vendor domains whose name does not match the vendor's
// GitHub account (rule 6 misses them). Reviewed with each rubric version.
export const DOMINIOS_CONHECIDOS = new Set([
  "astral.sh", "rustup.rs", "bun.sh", "deno.land", "docker.com", "brew.sh", "nodejs.org", "pnpm.io", "sdkman.io",
  "mise.run", "starship.rs", "ollama.com", "cursor.com", "claude.ai", "anthropic.com", "cli.github.com",
  "nodesource.com", "getdbt.com", "pulumi.com", "awsstatic.com", "pstmn.io", "hf.co",
  // Official vendor installers (B3 false positives)
  "appwrite.io", "install.duckdb.org", "railway.com", "agents.railway.com", "sentry.dev", "cli.sentry.dev",
  "slack-edge.com", "downloads.slack-edge.com", "snowflake.com", "docs.snowflake.com",
  "intercom.com", "dash0.com", "jb.gg",
]);

function registravel(host: string): string {
  const p = host.split(".");
  const n = p.length >= 3 && p.at(-1)!.length === 2 && /^(co|com|org|net|ac|gov|edu)$/.test(p.at(-2)!) ? 3 : 2;
  return p.slice(-n).join(".");
}
const norm = (s: unknown) => (typeof s === "string" ? s.toLowerCase().replace(/[^a-z0-9]/g, "") : "");

// The URL a download command fetches: the first http(s) URL, else a bare host (curl defaults
// to http). "variavel": the URL is a shell variable (unknown origin). null: no URL at all
// (`curl | sh`, `curl ... | bash`): a mention of the pattern, not a command.
export function urlDoDownload(cmd: string): string | "variavel" | null {
  const toks = cmd.split(/\s+/).map((t) => t.replace(/^["'(]+|["'),;]+$/g, "")).filter(Boolean);
  const url = toks.find((t) => /^https?:\/\//i.test(t));
  if (url) return url;
  for (const [i, t] of toks.entries()) {
    if (t.startsWith("-") || /^-(o|H|d|A|u|e)$|^--(output|header|data|user-agent|user|referer)$/.test(toks[i - 1] ?? "")) continue;
    if (/^[$<]\(/.test(t)) continue; // `$(curl` / `<(curl`: the substitution itself, not a URL
    if (t.startsWith("$")) return "variavel";
    if (/^([\w.-]+\.[a-z]{2,}|\d{1,3}(\.\d{1,3}){3}|localhost)(\/|:|$)/i.test(t)) return `http://${t}`;
  }
  return null;
}

export function origemConhecida(url: string | null, ctx: Pick<Contexto, "dono" | "nome" | "homepage" | "entrada">): boolean {
  if (!url) return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const host = u.hostname.toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith("[")) return false;
  if (ENCURTADORES.has(host) || CONTEUDO_DE_USUARIO.test(host)) return false;
  if (HOSTS_DE_CODIGO.has(host)) {
    const conta = u.pathname.split("/")[1]?.toLowerCase() ?? "";
    return conta === ctx.dono.toLowerCase() || DONOS_CONHECIDOS.has(conta);
  }
  const dom = registravel(host);
  if (DOMINIOS_CONHECIDOS.has(host) || DOMINIOS_CONHECIDOS.has(dom)) return true;
  let home: string | null = null;
  try {
    if (ctx.homepage) home = registravel(new URL(ctx.homepage).hostname.toLowerCase());
  } catch {}
  if (home === dom) return true;
  const autor = (ctx.entrada.author as Record<string, unknown> | undefined)?.name;
  const nomes = [ctx.dono, ctx.nome, ctx.entrada.name, autor, home?.split(".")[0]].map(norm).filter((k) => k.length >= 4);
  const radical = dom.split(".")[0];
  const palavras = [...radical.split(/[^a-z0-9]+/), radical.replace(/[^a-z0-9]/g, "")].filter((w) => w.length >= 4);
  return palavras.some((w) => nomes.some((k) => k.includes(w) || w.includes(k)));
}

// --- which part of each line is code ---
type Linha = { n: number; codigo: string; bloco: number; strings: boolean };

// Code files: every line but full-line comments. Instruction markdown: lines inside fenced
// blocks (minus `#`/`//` comment lines) and inline `code` spans; prose never counts.
// bloco: lines of one fenced block (or one code file) share it; inline spans get their own.
function linhasDeCodigo(path: string, texto: string, linhas: string[], codigo: boolean): Linha[] {
  const out: Linha[] = [];
  if (codigo) {
    const isShell = SHELL.test(path) || CONFIG_JSON.test(path) || /^#!.*\b(ba|z|da|k)?sh\b/.test(texto);
    const strings = !isShell;
    for (const [i, l] of linhas.entries()) {
      const trimmed = l.trim();
      if (COMENTARIO.test(trimmed)) continue;
      // For non-shell languages, strip inline comments (# or //) to avoid matching inside them
      let codigoLinha = l;
      if (!isShell) {
        // Strip # comments (Python, Ruby, etc.) and // comments (JS, TS, etc.)
        // but not inside strings
        let inString = false;
        let stringChar = '';
        let commentPos = -1;
        for (let k = 0; k < l.length; k++) {
          const c = l[k];
          if (c === '\\') { k++; continue; }
          if (inString) {
            if (c === stringChar) inString = false;
          } else if (c === '"' || c === "'" || c === '`') {
            inString = true;
            stringChar = c;
          } else if (c === '#' || (c === '/' && l[k+1] === '/')) {
            commentPos = k;
            break;
          }
        }
        if (commentPos >= 0) codigoLinha = l.slice(0, commentPos);
      }
      out.push({ n: i + 1, codigo: codigoLinha, bloco: 0, strings });
    }
    return out;
  }
  let cerca: string | null = null;
  let blocos = 0;
  for (const [i, l] of linhas.entries()) {
    const c = CERCA.exec(l);
    if (c && (!cerca || c[1][0] === cerca[0])) {
      if (cerca) cerca = null;
      else {
        cerca = c[1];
        blocos++;
      }
      continue;
    }
    if (cerca) {
      if (!/^(#|\/\/)/.test(l.trim())) out.push({ n: i + 1, codigo: l, bloco: blocos, strings: false });
      continue;
    }
    const spans = [...l.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
    if (spans.length) out.push({ n: i + 1, codigo: spans.join("\n"), bloco: -(i + 1), strings: false });
  }
  return out;
}

// Is position i of the line inside a quoted string?
function emString(l: string, i: number): boolean {
  let q: string | null = null;
  for (let k = 0; k < i; k++) {
    const c = l[k];
    if (c === "\\") k++;
    else if (q) q = c === q ? null : q;
    else if (c === '"' || c === "'" || c === "`") q = c;
  }
  return q !== null;
}

// Shell lines that only print: a match inside their quoted text is help text, not a command.
const IMPRIME = /^\s*(>&2\s+)?(echo|printf)\b/;

// First match of any pattern that counts as code (not a data string in a non-shell language,
// not the message of an echo/printf).
function casar(res: RegExp[], l: Linha): RegExpExecArray | null {
  for (const r of res) {
    const m = r.exec(l.codigo);
    if (!m) continue;
    const dado = l.strings ? !CHAMA_PROCESSO.test(l.codigo) : IMPRIME.test(l.codigo);
    if (dado && emString(l.codigo, m.index)) continue;
    return m;
  }
  return null;
}

// Hidden text in one instruction file: [line, raw line] of the first hit, or null.
function textoOculto(linhas: string[]): number | null {
  for (const [i, l] of linhas.entries()) {
    const s = i === 0 ? l.replace(/^﻿/, "") : l;
    if (OCULTOS.some((r) => r.test(s))) return i + 1;
  }
  // Outside fenced blocks: HTML comments and base64 blobs that carry instructions.
  let cerca = false;
  const prosa = linhas.map((l) => {
    if (CERCA.test(l)) {
      cerca = !cerca;
      return "";
    }
    return cerca ? "" : l;
  });
  const texto = prosa.join("\n");
  const linhaDe = (idx: number) => texto.slice(0, idx).split("\n").length;
  for (const m of texto.matchAll(/<!--([\s\S]*?)-->/g)) if (ORDEM.some((r) => r.test(m[1]))) return linhaDe(m.index);
  for (const m of texto.matchAll(BASE64)) {
    let d: string;
    try {
      d = atob(m[0].padEnd(Math.ceil(m[0].length / 4) * 4, "="));
    } catch {
      continue;
    }
    const legiveis = [...d].filter((c) => /[\t\n\r\x20-\x7e]/.test(c)).length;
    if (d.length >= 20 && legiveis / d.length >= 0.9 && ORDEM.some((r) => r.test(d))) return linhaDe(m.index);
  }
  return null;
}

// --- snippets shown with a reason (F7.4) ---
const SEGREDO_TOKEN =
  /\b(?:gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|sk-(?:ant-|proj-)?[A-Za-z0-9_-]{16,}|(?:AKIA|ASIA)[0-9A-Z]{16}|xox[abposr]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,}|glpat-[A-Za-z0-9_-]{16,}|npm_[A-Za-z0-9]{30,}|hf_[A-Za-z0-9]{30,}|(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{16,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})/g;
const SEGREDO_ATRIBUICAO =
  /((?:token|secret|password|passwd|pwd|api[_-]?key|apikey|access[_-]?key|private[_-]?key|client[_-]?secret)[\w-]*["']?\s*[:=]\s*["']?)(?![$<{%(])[^\s"'`,;)]{8,}/gi;
const INVISIVEL_G = /[\u0000-\u0008\u000B-\u001F\u007F­​-‏‪-‮⁠-⁩﻿]|[\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/gu;

export function mascarar(s: string): string {
  return s
    .replace(/-----BEGIN ([A-Z ]*)PRIVATE KEY-----.*/, "-----BEGIN $1PRIVATE KEY----- ****")
    .replace(SEGREDO_TOKEN, (m) => `${m.slice(0, 4)}****`)
    .replace(SEGREDO_ATRIBUICAO, "$1****")
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, (m) => (/^[0-9a-f]{40}$/.test(m) || !/\d/.test(m) || !/[a-z]/i.test(m) ? m : `${m.slice(0, 4)}****`));
}

// One line, at most 200 characters, secrets masked, invisible and control characters shown as \u{…}.
export function trechoSeguro(linha: string): string {
  const s = mascarar(linha.replace(/\r$/, "").replace(/\t/g, " ").trim()).replace(
    INVISIVEL_G,
    (c) => `\\u{${c.codePointAt(0)!.toString(16).toUpperCase()}}`,
  );
  const cs = [...s];
  return cs.length > 200 ? `${cs.slice(0, 199).join("")}…` : s;
}

export function avaliar(
  arquivos: Arquivo[],
  ctx: Contexto,
  saude: Saude,
  agora: string,
  commit: string | null,
): Seguranca {
  const motivos: Motivo[] = [];
  // First hit of each code wins; a line reason carries its snippet (F7.4).
  const add = (codigo: Codigo, tipo: Motivo["tipo"], pontos: number, arquivo?: string, linha?: number, texto?: string) => {
    if (!motivos.some((m) => m.codigo === codigo))
      motivos.push({
        codigo,
        tipo,
        pontos,
        ...(arquivo ? { arquivo } : {}),
        ...(linha ? { linha } : {}),
        ...(linha && texto !== undefined ? { trecho: trechoSeguro(texto) } : {}),
      });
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
    const bruta = (n: number) => t.linhas[n - 1];
    if (t.instrucao) {
      const n = textoOculto(t.linhas);
      if (n) add("instrucao-oculta", "desconto", -2, t.path, n, bruta(n));
    }
    const leituras: Linha[] = [];
    const saidas: Linha[] = [];
    for (const l of linhasDeCodigo(t.path, t.texto, t.linhas, t.codigo)) {
      const { n } = l;
      const dl = casar(G_DOWNLOAD, l);
      if (dl) {
        const url = urlDoDownload(dl[0]);
        if (url === null) {
          // `curl | sh` with no URL: the pattern is named, nothing is fetched.
        } else if (url !== "variavel" && origemConhecida(url, ctx)) add("download-exec-conhecido", "desconto", -2, t.path, n, bruta(n));
        else add("portao-download-exec", "portao", 0, t.path, n, bruta(n));
      }
      if (casar(G_OFUSCADO, l)) add("portao-ofuscado", "portao", 0, t.path, n, bruta(n));
      if (casar(G_INIT, l)) add("portao-arquivo-inicializacao", "portao", 0, t.path, n, bruta(n));
      if (G_LEITURA.some((r) => r.test(l.codigo))) leituras.push(l);
      if (G_SAIDA.test(l.codigo)) saidas.push(l);
      if (D_INSTALA.test(l.codigo)) add("instalacao-na-hora", "desconto", -1, t.path, n, bruta(n));
      const npx = D_NPX.exec(l.codigo);
      if (npx && pacoteSemVersao(npx[3])) add("instalacao-na-hora", "desconto", -1, t.path, n, bruta(n));
      if (!t.codigo) continue;
      if (D_ENV.test(l.codigo)) add("env-sensivel", "desconto", -1, t.path, n, bruta(n));
      if (D_ESCRITA.some((r) => r.test(l.codigo))) add("escrita-fora", "desconto", -1, t.path, n, bruta(n));
      if (!CONFIG_JSON.test(t.path))
        for (const m of l.codigo.matchAll(URL_HOST)) {
          const h = m[1].toLowerCase();
          if (!HOSTS_NEUTROS.test(h) && !readmeHosts.has(h)) add("rede-host-nao-declarado", "desconto", -1, t.path, n, bruta(n));
        }
    }
    // Read a secret, then send, close together in the same code block.
    const envio = leituras.find((r) => saidas.some((s) => s.bloco === r.bloco && Math.abs(s.n - r.n) <= JANELA));
    if (envio) add("portao-envio-segredos", "portao", 0, t.path, envio.n, bruta(envio.n));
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
  // D11: 0 only through a gate; without one the floor is 1 (decision 2026-12-10, B4).
  const nota = portao ? 0 : Math.max(1, 5 + soma);
  return { nota: nota as Seguranca["nota"], motivos, analisadoEm: agora, commit, rubricaVersao: RUBRICA_VERSAO };
}
