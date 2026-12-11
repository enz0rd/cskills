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
   - `tipo: "skills-repo"` lê as pastas com `SKILL.md` do pacote do repositório:
     - um `SKILL.md` dentro da pasta de outra skill faz parte dela (exemplos, modelos), não vira item;
     - um `SKILL.md` na raiz faz do repositório inteiro uma skill, com o nome do repositório;
     - skills dentro de uma pasta de plugin (`.claude-plugin/plugin.json` acima delas) só são puladas quando o mesmo repositório também é fonte `marketplace`: lá elas já aparecem como plugin.
   - Repositórios em `src/lib/catalog/blocklist.json` são ignorados.
2. **Fonte 3 (descoberta)**: só com `GITHUB_TOKEN`. Faz uma busca de código por `.claude-plugin/marketplace.json` e aplica os critérios P-11. Sem token, ela fica desligada e não há nenhuma chamada a `api.github.com`. A descoberta de `SKILL.md` ainda não foi feita.
3. **Commit**: `git ls-remote` (sem API). Os arquivos vêm do pacote `codeload.github.com/<repo>/tar.gz/<sha>`, lido em memória.
4. **Nota**: `src/lib/seguranca/rubrica.ts`, rubrica v`RUBRICA_VERSAO` (2 desde 2026-12-10), por análise estática (D10). Nada do repositório é gravado em disco, executado, instalado ou importado (teste: `src/lib/catalog/nao-executa.test.ts`, F7.9). Regras da v2 em `../spec.md` F7.
5. **Reuso (D12)**: se o item, o `sha` e a versão da rubrica são os mesmos do índice anterior, a nota é reaproveitada sem baixar nada.
6. **Limites** (spec §6):
   - 20 MB (decimais, pacote comprimido) e 2.000 arquivos por repositório. Acima disso, os itens daquele repositório ficam "Não avaliado" (`nao-avaliado-grande`). Até 2026-12-10 o código contava MiB e arquivos por item; agora segue a spec.
   - Tempo esgotado (`CSKILLS_SCAN_DEADLINE_MS`, padrão 15 min): o item mantém a nota anterior; se não houver, fica "Não avaliado".
7. **Repositório com falha (F6.5)**: download ou `git ls-remote` falhou, ou a fonte do item caiu e foi servida da cópia anterior. O item mantém a última nota com `seguranca.desatualizadoDesde` (início da sequência de falhas). Depois de 7 dias seguidos de falha, o item sai do índice. O estado fica em `falhasDesde` no `index.json`. O prazo do próprio indexador não conta como falha. Itens de uma fonte obrigatória que cai inteira não saem (F6.3).

`getCatalog()` (`src/lib/catalog/index.ts`) lê o índice com `'use cache'` e `cacheLife` de 6 h, nesta ordem:
1. `CSKILLS_INDEX_URL` (variável de ambiente do site), se definida: a URL raw do `index.json` no ramo `data`, por exemplo `https://raw.githubusercontent.com/<dono>/<repo>/data/index.json`. Só vale se responder em até 10 s, for um índice válido e tiver a mesma versão da rubrica do código.
2. O `src/lib/catalog/generated/index.json` gerado no build.
3. A semente vazia.

`GET /api/catalog` devolve o índice inteiro. `GET /api/lista` devolve o índice sem os campos que só a página de detalhe usa (comandos, origem, motivos da nota fora o portão); é o que o navegador baixa para buscar e filtrar.

### Agenda no GitHub Actions (F6.1)

`.github/workflows/indexar.yml` roda a cada 6 h (minuto 17) e pode ser disparado à mão (`workflow_dispatch`):
- Job `scan` (`contents: read`, sem credencial gravada no checkout): baixa o `index.json` anterior do ramo `data` (reuso D12, cópia anterior F6.3, relógio de 7 dias F6.5), roda `npm run scan`, confere que o índice não está vazio e o guarda como artefato.
- Job `publicar` (`contents: write`): cria um commit órfão só com `index.json` e faz `push --force` para `data`. O ramo fica sempre com um commit. O GitHub não deixa limitar `contents: write` a um ramo; esse job só escreve em `refs/heads/data`.
- Token opcional: segredo `CSKILLS_SCAN_TOKEN` (token só de leitura). Com ele, a fonte 3 e a saúde completa ligam (D13). Sem ele, nenhuma chamada a `api.github.com`. O `GITHUB_TOKEN` embutido não é usado no scan: não conferimos se a busca de código aceita esse token.
- Deploy do ramo `data` (F6.1a): a Vercel lê o `vercel.json` do commit que vai construir, então o commit do `data` leva o seu próprio `vercel.json` com `deploymentEnabled: false`; o `vercel.json` do `main` só libera deploy para o próprio `main` (`"*": false, "main": true`), por garantia. Não verificado na Vercel: conferir no painel (Settings → Git → Ignored Build Step) quando o projeto for ligado ao repositório.
- Repositório privado: com `persist-credentials: false`, o job `scan` não consegue baixar o ramo `data`. Cada execução começa do zero (sem reuso D12, e o relógio de 7 dias da F6.5 nunca avança). O plano é um repositório público.

Nada disso roda até o repositório existir no GitHub. Para ligar: criar o repositório, rodar o workflow uma vez à mão e definir `CSKILLS_INDEX_URL` na Vercel.

## Contrato do índice (`index.json`)

`{ geradoEm, lidoEm, total, rubricaVersao, comToken, falhasDesde, fontes[], itens[] }`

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
| `seguranca` | `{ nota: 0–5 ou null ("Não avaliado"), motivos[], analisadoEm, commit, rubricaVersao, desatualizadoDesde? }` |

Cada motivo é `{ codigo, tipo: portao|desconto|saude|info, pontos, arquivo?, linha?, trecho? }`. `trecho` é a linha do sinal: 1 linha, até 200 caracteres, segredos aparentes mascarados (`ghp_****`, `KEY=****`) e caracteres invisíveis escritos como `\u{200B}` (F7.4).

`desatualizadoDesde` (ISO) aparece quando o repositório do item está falhando: a nota é a última boa (F6.5).

O índice também guarda `falhasDesde` (estado do indexador para F6.5; o site não usa).

## Limites do GitHub

- Sem token: só o raw do GitHub, `git` e `codeload`, sem nenhuma chamada à API.
- Com `GITHUB_TOKEN` (só no indexador, nunca no site):
  - busca de código: até 10 páginas, 10 por minuto, parando em 403 ou 429;
  - API REST: uma chamada por repositório, para a saúde do repositório.

## Marca

O nome, o logo, o símbolo e o favicon do cskills são © enz0rd, **todos os direitos reservados** (sem licença Creative Commons). A licença do código do site é a do repositório e não cobre a marca. Os arquivos da marca ficam em `../design/marca/`.
