// Items whose source gives no category (every SKILL.md skill, most third-party plugins) get one
// guessed from name + description. First matching rule wins, so specific ones come first.
// Values reuse the category keys the i18n files already label.
// shortcut: keyword rules, not a model; misses stay "Sem categoria". Upgrade if the miss rate matters.
import type { Item } from "./normalize.ts";
// Hand corrections, item id → category key; filled from "Sugerir categoria" issues. Beats everything.
import correcoes from "./categorias.json" with { type: "json" };

const REGRAS: [string, RegExp][] = [
  ["security", /\b(secur\w*|vulnerab\w*|pentest\w*|owasp|cve|exploit\w*|malware|threat\w*|auth(entication|orization)?|oauth|secrets?|encrypt\w*|compliance)\b/],
  ["testing", /\b(tests?|testing|tdd|e2e|playwright|cypress|jest|vitest|pytest|qa|unit[- ]tests?)\b/],
  ["database", /\b(databases?|sql|postgres\w*|mysql|sqlite|mongo\w*|redis|supabase|prisma|drizzle|orm|bigquery|snowflake)\b/],
  ["deployment", /\b(deploy\w*|vercel|netlify|docker\w*|kubernetes|k8s|helm|terraform|ci\/cd|ci|cd|infra\w*|aws|gcp|azure|cloudflare|devops|release\w*|cloud|ssh|sysadmin|linux|macos|windows|tmux|terminal|containers?|ansible|clusters?)\b/],
  ["monitoring", /\b(monitor\w*|observab\w*|logs?|logging|metrics|sentry|datadog|grafana|alert\w*|tracing|incident\w*|debug\w*|troubleshoot\w*|diagnos\w*|benchmark\w*|performance|flamegraphs?)\b/],
  ["migration", /\b(migrat\w*|upgrade\w*|moderni[sz]\w*)\b/],
  ["documents", /\b(docx|pdf|pptx|xlsx|spreadsheets?|excel|word|powerpoint|slides?|documents?|documentation|docs|markdown|readme|writing|copy\w*|blog\w*|resumes?|ppt|wiki|rfc|reports?)\b/],
  ["design", /\b(design\w*|ui|ux|figma|css|tailwind|frontend|front-end|animat\w*|icons?|images?|colou?rs?|fonts?|typograph\w*|brand\w*|canvas|svg|video|art|screenshots?|audio|speech|tts|asr|transcri\w*|memes?|media|excalidraw)\b/],
  ["finance", /\b(financ\w*|stocks?|invest\w*|accounting|trading|traders?|crypto\w*|stripe|payments?|ifrs|gaap|bonds?|fx|fund|tax\w*|revenue|pricing)\b/],
  ["marketing", /\b(marketing|seo|aso|ads|advertis\w*|campaigns?|copywriting|social media|growth|signup|onboarding|competitors?|sales)\b/],
  ["math", /\b(math\w*|statistic\w*|calculus|algebra|equations?)\b/],
  ["location", /\b(maps?|geo\w*|location\w*|gps)\b/],
  ["learning", /\b(learn\w*|teach\w*|tutor\w*|educat\w*|course\w*|explain\w*|study|research\w*|papers?|thinking|reason\w*|decisions?|questions?)\b/],
  ["automation", /\b(automat\w*|workflows?|agents?|hooks?|orchestrat\w*|pipelines?|scrap\w*|browser|cron|schedul\w*|bots?)\b/],
  ["productivity", /\b(productiv\w*|notes?|tasks?|todo|calendar|email|slack|notion|jira|linear|meeting\w*|plan\w*|project management|business|shop\w*|e-?commerce|crm|whatsapp|messag\w*|notif\w*|careers?|jobs?|memory|journal\w*|booking|recipes?)\b/],
  ["development", /\b(code|coding|develop\w*|programm\w*|refactor\w*|git|github|api|sdk|typescript|javascript|python|rust|golang|java|react|next\.?js|node|lint\w*|review\w*|commit\w*|pr|cli|backend|framework\w*|languages?|compil\w*|android|kotlin|swift|ios|go|shell|bash|architecture|specs?|mcp|servers?|a11y|accessib\w*|codebases?|prompts?|llms?|codex|eval\w*|claude\.md)\b/],
];

export function inferirCategoria(i: Pick<Item, "nome" | "titulo" | "descricao">): string | null {
  const texto = `${i.nome} ${i.titulo} ${i.descricao}`.replace(/[-_]/g, " ").toLowerCase();
  return REGRAS.find(([, re]) => re.test(texto))?.[0] ?? null;
}

// Sources send ~85 free-form categories ("developer-tools", "Developer Tools", "ai-ml"…); the site
// shows only the keys above. A source value maps here, or is dropped and the item is guessed.
const VALIDAS = new Set(REGRAS.map(([k]) => k));
const SINONIMOS: Record<string, string> = {
  frontend: "design", creative: "design", media: "design", "media-processing": "design", video: "design", assets: "design", accessibility: "design",
  "developer-tools": "development", "development-tools": "development", tooling: "development", api: "development", languages: "development",
  web: "development", mobile: "development", sdk: "development", git: "development", "github-and-git": "development", backend: "development",
  architecture: "development", engineering: "development", "claude-code": "development", "code-intelligence": "development",
  "environment-and-config": "development", "skill-development": "development",
  documentation: "documents", docs: "documents", cms: "documents",
  utilities: "productivity", leadership: "productivity", business: "productivity", product: "productivity", communication: "productivity",
  woocommerce: "productivity", memory: "productivity", "knowledge-and-memory": "productivity", "project-management": "productivity",
  "social-and-lifestyle": "productivity",
  compliance: "security", auth: "security", governance: "security",
  research: "learning", "research-ops": "learning", knowledge: "learning",
  workflows: "automation", workflow: "automation", hooks: "automation", orchestration: "automation", integrations: "automation",
  agents: "automation", "agent-development": "automation", "web-and-retrieval": "automation", ai: "automation", "ai-ml": "automation",
  "ai-and-reasoning": "automation",
  quality: "testing",
  data: "database", "data-and-visualization": "database",
  infrastructure: "deployment", devops: "deployment", operations: "deployment",
  performance: "monitoring",
  modernization: "migration",
  "business-growth": "marketing", seo: "marketing", commercial: "marketing", "content-creation": "marketing",
  payments: "finance", blockchain: "finance",
};

export function daFonte(v: string | null): string | null {
  if (!v) return null;
  const k = v.trim().toLowerCase().replace(/[\s_]+/g, "-");
  return VALIDAS.has(k) ? k : (SINONIMOS[k] ?? null);
}

// Order: hand correction, then the source's category (mapped to a site key), then the guess.
export function comCategoria<T extends { itens: Item[] }>(c: T, fixas: Record<string, string> = correcoes): T {
  return {
    ...c,
    itens: c.itens.map((i) => ({ ...i, categoria: (Object.hasOwn(fixas, i.id) ? fixas[i.id] : null) ?? daFonte(i.categoria) ?? inferirCategoria(i) })),
  };
}
