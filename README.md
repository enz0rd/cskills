# cskills

Catálogo não oficial de plugins e skills do Claude Code, com nota de segurança de 0 a 5. Sem vínculo com a Anthropic. Especificação: `../spec.md`.

## Rodar

```bash
npm install
npm run dev        # http://localhost:3000 (não acessa a rede: usa o último índice)
npm test           # testes offline (Node 22.18+ roda .ts direto)
npm run scan       # roda o indexador: lê as fontes, analisa e grava o índice
npm run build      # roda o indexador (prebuild) e gera o site
```

Atrás de um proxy HTTP, use `NODE_USE_ENV_PROXY=1` para o `fetch` do Node usar o proxy (o `git` já lê `https_proxy`).

### Build sem rede

```bash
CSKILLS_SCAN=0 npm run build
```

Com `CSKILLS_SCAN=0` o indexador não acessa a rede. O build usa o último `src/lib/catalog/generated/index.json`. Se ele não existir (checkout novo), copia a semente vazia `src/lib/catalog/index.seed.json`. Nesse caso o site sai sem itens.

Sem `CSKILLS_SCAN=0` e sem rede, o build também passa:
- cada fonte que falha mantém os itens e as notas do índice anterior e aparece como `desatualizada`;
- se não houver índice anterior, o build usa a semente.

O indexador nunca derruba o build.

## De onde vêm os dados (spec D3, D7, D13)

O indexador (`scripts/scan.ts`) é o único código que fala com o GitHub. O site só lê o `index.json` que ele grava.

1. **Fontes**:
   - `src/lib/catalog/sources.json` (o catálogo oficial `anthropics/claude-plugins-official` e as fontes curadas), lido pelo raw do GitHub.
   - `tipo: "marketplace"` lê um `marketplace.json`.
   - `tipo: "skills-repo"` lê as pastas com `SKILL.md` do pacote do repositório.
   - Repositórios em `src/lib/catalog/blocklist.json` são ignorados.
2. **Fonte 3 (descoberta)**: só com `GITHUB_TOKEN`. Faz uma busca de código por `.claude-plugin/marketplace.json` e aplica os critérios P-11. Sem token, ela fica desligada e não há nenhuma chamada a `api.github.com`. A descoberta de `SKILL.md` ainda não foi feita.
3. **Commit**: `git ls-remote` (sem API). Os arquivos vêm do pacote `codeload.github.com/<repo>/tar.gz/<sha>`, lido em memória.
4. **Nota**: `src/lib/seguranca/rubrica.ts`, rubrica v`RUBRICA_VERSAO`, por análise estática (D10). Nada do repositório é gravado em disco, executado, instalado ou importado.
5. **Reuso (D12)**: se o item, o `sha` e a versão da rubrica são os mesmos do índice anterior, a nota é reaproveitada sem baixar nada.
6. **Limites**:
   - 20 MB por repositório e 2.000 arquivos por item. Acima disso, o item fica "Não avaliado".
   - Download falho ou tempo esgotado (`CSKILLS_SCAN_DEADLINE_MS`, padrão 15 min): o item mantém a nota anterior; se não houver, fica "Não avaliado".

`getCatalog()` (`src/lib/catalog/index.ts`) lê o índice com `'use cache'` e `cacheLife` de 6 h. `GET /api/catalog` devolve o índice inteiro.

Quando o repositório público existir, o plano (D3) é o indexador publicar o `index.json` num ramo `data` e o site ler de lá. Até lá, o índice vai junto com o build.

## Contrato do índice (`index.json`)

`{ geradoEm, lidoEm, total, rubricaVersao, comToken, fontes[], itens[] }`

- `geradoEm`: quando o indexador rodou (`null` na semente).
- `lidoEm`: a leitura mais antiga entre as fontes com dados.
- `comToken`: `true` quando a fonte 3 e a saúde completa do repositório estavam ligadas.
- `fontes[]`: `{ nome, repo, tipo, estado: ok|desatualizada|erro, erro, lidoEm, total, descartados[] }`.

Cada item (`Item`, em `src/lib/catalog/normalize.ts`) tem:

| Campo | Conteúdo |
|---|---|
| `id` | plugin: `nome@marketplace`; skill: `nome@dono/repo` |
| `tipo` | `plugin` ou `skill` |
| `nome`, `titulo`, `descricao`, `autor`, `categoria` | dados da fonte, sem tradução |
| `marketplace` | `{ nome, repo }`, só em plugins; `null` em skills |
| `fonteTier` | `oficial`, `curada` ou `descoberta` |
| `repositorio`, `caminho` | onde estão os arquivos do item (`dono/repo`, pasta) |
| `origem` | `{ tipo, url, sha }` |
| `homepage`, `skills` | site do item e skills do plugin |
| `instalar[]` | todos os comandos, em ordem |
| `comandoInstalacao` | o comando principal: `/plugin install …` ou o comando `git` da skill (P-10) |
| `seguranca` | `{ nota: 0–5 ou null ("Não avaliado"), motivos[], analisadoEm, commit, rubricaVersao }` |

Cada motivo é `{ codigo, tipo: portao|desconto|saude|info, pontos, arquivo?, linha? }`.

## Limites do GitHub

- Sem token: só o raw do GitHub, `git` e `codeload`, sem nenhuma chamada à API.
- Com `GITHUB_TOKEN` (só no indexador, nunca no site):
  - busca de código: até 10 páginas, 10 por minuto, parando em 403 ou 429;
  - API REST: uma chamada por repositório, para a saúde do repositório.
