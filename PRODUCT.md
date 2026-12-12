# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary (confirmed 2026-12-12): a developer who uses Claude Code and is **discovering**: looking for a plugin or skill for a task, and wanting to know before installing whether it shows risk signals. The interface serves this person first.

Also served (from `../spec.md` §1):
- a developer who already knows the name and only wants the install command;
- an author of a plugin or skill checking how their item appears and why it got its score.

Readers of Portuguese or English.

## Product Purpose

cskills is an unofficial catalog of Claude Code plugins and skills. It lets a visitor find an item by text, category or score in a few seconds, see its security score and the reasons for it before installing, copy the right install command in one click, and open the item's source. Success: the visitor installs something with an informed view of its risk, or decides not to.

## Positioning

Every item, from any source, carries a **security score from 0 to 5** computed by static analysis of the item's files at a pinned commit, with each signal shown as file and line. No neighbouring directory pairs breadth (official catalog + curated repos + GitHub code search, ~4,600 items) with per-item, evidence-linked risk signals.

## Operating Context

- Visitors arrive from search or links, browse or search, open an item, read the score, copy one or two commands and paste them into a terminal or Claude Code. The site never installs or runs anything.
- Data comes from public GitHub sources, re-read every 6 hours by an indexer in GitHub Actions and published to a `data` branch; the site reads it at runtime.
- Visitors can suggest a category correction or a new source through GitHub issue forms; the maintainer approves with a label.

## Capabilities and Constraints

- Two item types: **plugin** (entry of a `marketplace.json`) and **skill** (folder with `SKILL.md`).
- Score scale (D11): 5 = no risk signal found; 0 = serious signal (gate) only; "Não avaliado / Not rated" is neither good nor bad and never shown as 0 or 5. A high score is never a guarantee: the static-analysis caveat must stay visible.
- Source tiers: Oficial, Curada, Descoberta (code search).
- Routes `/pt/...` and `/en/...`; item names and descriptions are shown as the source wrote them, untranslated; site text is translated.
- Filter state lives in the URL and must survive the language switch.
- No database, accounts, favourites, comments, analytics or tracking cookies (only the functional language cookie).
- Stack: Next.js (App Router, Cache Components), React, Tailwind CSS, shadcn/ui-style components, next-intl; hosted on Vercel Hobby at `cskills.enz0rd.com`; deploys only from `main`.
- Performance targets: LCP < 2.5 s on simulated 4G, Lighthouse performance ≥ 90 on mobile.
- The redesign may restructure pages and their order (confirmed 2026-12-12), keeping every function and all factual copy.

## Brand Commitments

- Name **cskills**; the **"não oficial / unofficial"** marker is mandatory, plus "no affiliation with Anthropic" in the footer.
- The **"Lente" logo and symbol** (`../design/marca/logo/`) are binding; the symbol also replaces the magnifier in the search field. Logo, symbol and favicon: all rights reserved, "© enz0rd".
- Visual direction (confirmed 2026-12-12): the **category standard, played straight** — a dark catalog with a large search, category chips and a card grid. Craft bar: **Vercel Templates** and **Raycast Store**. It must not read as generic or as too serious/corporate; distinction comes from finish and from the score system, not from quirks.
- Everything else about the look (palette, typography, layout, effects) is open in the redesign (confirmed 2026-12-12). Product rules that are not aesthetics still hold: the score is never conveyed by colour alone, and scores 4 and 5 stay distinguishable.

## Evidence on Hand

- Live index of ~4,600 items with scores, signals and sources (`data` branch, `index.json`).
- Methodology and rubric (`src/lib/seguranca/rubrica.ts`, `/metodologia` page, `../pesquisa-seguranca.md`).
- Brand files and guide: `../design/marca/`.
- No testimonials, user counts, install counts or press exist; none may be invented.

## Product Principles

1. Risk before install: the score and its reasons come before the install action, and warnings for low scores sit above it.
2. Honest uncertainty: never let a score read as a guarantee; show what was not checked.
3. Discovery first: a visitor with only a task in mind finds relevant items quickly; the name-search path stays fast too.
4. Nothing runs here: the site only reads and shows; every command is something the visitor chooses to paste.
5. Evidence over adjectives: every claim about an item points to a file, a line, a commit or a source.

## Accessibility & Inclusion

- WCAG 2.1 AA contrast; Lighthouse accessibility ≥ 95 in both languages.
- Everything works by keyboard in logical Tab order with visible focus; `/` focuses search, `Esc` clears.
- "Copiado", result counts and language switch are announced (`aria-live`).
- From 320 px wide: no horizontal scroll, long commands wrap or scroll in their block, filters in a collapsible panel, touch targets ≥ 44 × 44 px.
- Respect `prefers-reduced-motion`.
