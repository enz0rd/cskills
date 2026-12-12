---
version: 1
slug: "src-app-locale-page-tsx"
primary_target: "src/app/[locale]/page.tsx"
related_targets: ["src/components/item.tsx"]
---

# Surface brief: catálogo (home) e página de item

Scope: `/[locale]` (home: busca, filtros, lista) and the item detail routes (`/plugin/...`, `/skill/...`), sharing one shell (header, footer). Mode: **Operate**. Visitor: a developer discovering a plugin or skill for a task, deciding on risk before pasting a command.

Constraints: keep every function (URL filter state, `/` and `Esc`, language switch keeping filters, score-0 hidden with reveal, copy with announcement, back link restoring focus, suggest links). Keep the "Lente" logo/symbol and the "não oficial" marker. Fold in the 2026-12-12 critique: desktop filters visible, top categories + "Mais", source categories mapped to the curated keys, install-first item page, active-filter summary, qualified 5/5 when repo health is unverified, explained source tiers.

## Direction contract

THESIS: The category standard played straight, at Vercel Templates / Raycast Store finish: a calm dark catalog where search-by-task leads and the security score is the only loud thing. Refuses the noisy AI-directory version (neon glows, sparkles, gradient text). One exception, chosen by the owner on 2026-12-12: a pointer-reactive dot grid behind the hero, dark theme only.

OWN-WORLD: Near-black blue-tinted ground (#0b0d12) with one raised neutral layer (#141824) and hairline borders (#232838); text #e6e8ee / muted #9aa0b4; one violet accent (#7c5cff) only for primary action, focus and selection. Score bands are the only other colours, always with number + label. Rounded 12–16px cards, 1px borders, soft offset shadow on hover only. One workhorse sans (Archivo), JetBrains Mono for commands only. Light theme mirrors the same roles.

STORY: The visitor types a task (or taps a task chip), sees how many items match and which filters are on, scans cards by score and description, opens one, reads the score and its reasons, copies the install command, and leaves knowing what was not checked.

FIRST VIEWPORT: Header (Lente logo, "não oficial", nav, PT/EN). Centered hero: h1 "Plugins e skills para o Claude Code", one line with the live count and "nota de segurança de 0 a 5", a 640px search field with the Lente symbol and `/` hint, a row of top category chips ending in "Mais…". Below, a slim toolbar (count + active filters × + nota/tipo/fonte/ordem selects) and the 3-column card grid starting above the fold at 1440×900.

FORM: canon (the category standard), chosen by the user from the direction round; craft bar Vercel Templates + Raycast Store. seed:0f96165ee5bdaa61

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
