# cskills

Unofficial catalog of Claude Code plugins. Not affiliated with Anthropic. Spec: `../spec.md`.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # normalization tests, offline (Node 22.18+ runs .ts directly)
npm run build    # fetches the catalog once and prerenders / and /api/catalog
```

Behind an HTTP proxy, set `NODE_USE_ENV_PROXY=1` so the build's `fetch` uses it.

## Where the data comes from

- Sources are listed in `src/lib/catalog/sources.json`. Per spec D7 it holds only `anthropics/claude-plugins-official` (`.claude-plugin/marketplace.json`, Apache-2.0), read from `raw.githubusercontent.com` with no token.
- `src/lib/catalog/normalize.ts` turns each entry into one `Item` (name, description, author, category, origin link, skills, install commands). Entries with no `name` or no `source` are dropped and logged, and the build still passes.
- `src/lib/catalog/index.ts` → `getCatalog()`: `'use cache'` with `cacheLife({ revalidate: 6h })`.
  - At build time, the index is baked into the static output.
  - After that, Next.js refreshes it in the background at most every 6 hours, when a request comes in.
  - If GitHub is down during a refresh, the old copy keeps being served.
  - If GitHub is down during the build, the build fails, so the last deploy stays up.
- `GET /api/catalog` returns the whole index as JSON: `{ lidoEm, total, fontes, itens }` (`fontes` = per-marketplace count and dropped entries).

## GitHub limits

- Visitors never call GitHub. The app fetches from GitHub only when it builds the index or refreshes it every 6 hours.
- `raw.githubusercontent.com` has no documented rate limit. The GitHub REST API allows 60 requests/hour per IP without a token, or 5,000 with one. This app does not use the API yet. Listing skills from the repo tree (spec source 2) would need it, with a token kept only on the server.
