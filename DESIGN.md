---
name: cskills
description: Unofficial catalog of Claude Code plugins and skills, each with an evidence-linked security score from 0 to 5.
colors:
  ground: "#0b0d12"
  surface: "#141824"
  surface-sunken: "#1a1f2e"
  hairline: "#232838"
  field-stroke: "#5e6680"
  ink: "#e6e8ee"
  ink-muted: "#9aa0b4"
  tag-ink: "#c9cde0"
  primary: "#8b74ff"
  primary-ink: "#0b0d12"
  highlight: "#b9acff"
  code-ground: "#07080c"
  success: "#4ade80"
  destructive: "#f87171"
  score-5-bg: "#052e16"
  score-5-fg: "#86efac"
  score-5-bd: "#22c55e"
  score-4-bg: "#1a2e05"
  score-4-fg: "#d9f99d"
  score-4-bd: "#84cc16"
  warn-bg: "#422006"
  warn-fg: "#fcd34d"
  warn-bd: "#f59e0b"
  high-bg: "#431407"
  high-fg: "#fdba74"
  high-bd: "#f97316"
  bad-bg: "#450a0a"
  bad-fg: "#fca5a5"
  bad-bd: "#ef4444"
  none-bg: "#1a1f2e"
  none-fg: "#c9cde0"
  none-bd: "#7c839a"
  light-ground: "#f7f8fb"
  light-surface: "#ffffff"
  light-surface-sunken: "#eef0f5"
  light-hairline: "#e3e6ee"
  light-field-stroke: "#8b91a6"
  light-ink: "#0f1222"
  light-ink-muted: "#575d74"
  light-primary: "#5536e8"
  light-primary-ink: "#ffffff"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  card-title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  meta:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.05em"
  score-figure:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  command:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "8px"
  md: "11px"
  lg: "14px"
  xl: "18px"
  full: "9999px"
spacing:
  gutter-mobile: "16px"
  gutter: "24px"
  card-pad: "20px"
  grid-gap: "16px"
  container: "1200px"
  search: "720px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.surface-sunken}"
  search-hero:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "56px"
  select:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
    height: "40px"
  chip-category:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "40px"
  chip-category-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
  tag:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.tag-ink}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "{spacing.card-pad}"
  score-badge-5:
    backgroundColor: "{colors.score-5-bg}"
    textColor: "{colors.score-5-fg}"
    rounded: "{rounded.full}"
    padding: "2px 10px 2px 6px"
  score-badge-4:
    backgroundColor: "{colors.score-4-bg}"
    textColor: "{colors.score-4-fg}"
    rounded: "{rounded.full}"
    padding: "2px 10px 2px 6px"
  command-block:
    backgroundColor: "{colors.code-ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
---

# Design System: cskills

## Overview

**Creative North Star: "The Quiet Catalog"**

A calm, near-black catalog in the category standard, finished to the Vercel Templates / Raycast Store bar. Search by task leads; everything else is quiet neutral layers and hairlines so the security score is the only loud thing on the page. Dark is the primary rendition; the theme follows `prefers-color-scheme` and the light theme mirrors the same roles with its own values.

Density is medium: a centered hero (title, one-line lede with the live count, a large search, task suggestions), a slim filter toolbar, then a responsive card grid. The item page puts the install steps first, then the score panel with its file-and-line signals, with a metadata sheet in a 21rem side column. Distinction comes from finish and the score system, not from effects: one static radial glow above the search, and, in the dark theme only, a dot grid behind the hero (React Bits DotGrid) whose dots light up in the accent near the pointer.

**Key Characteristics:**
- Blue-tinted near-black ground with one raised surface and 1px hairlines.
- One violet accent, reserved for primary action, active filter, focus, selection and links.
- Score bands are the only other hues, always paired with number, label and shield icon.
- One workhorse sans (Archivo); JetBrains Mono only for commands, paths and file references.
- Generous rounding (8 to 18px, pills for chips and badges); flat at rest, lift on hover.

## Colors

Cool neutrals with a single violet voice and a five-band score palette.

### Primary
- **Lente Violet** (`primary`): primary buttons, active category chip, focus ring, selection tint, caret, checkbox accent, inline action links ("mostrar", "Limpar"). Light theme uses `light-primary`.
- **Pale Violet** (`highlight`): the dot of the Lente logo; not used for UI states.

### Neutral
- **Night Ground** (`ground`): page background, with the sticky header at 85% over a backdrop blur.
- **Raised Slate** (`surface`): cards, search field, selects, chips, side sheet.
- **Sunken Slate** (`surface-sunken`): muted fills, tags, kbd hint, outline-button hover, step counters.
- **Hairline** (`hairline`): every border and divider.
- **Field Stroke** (`field-stroke`): input and select borders, card hover border (3:1 against the surface).
- **Ink / Muted Ink** (`ink`, `ink-muted`): body text and secondary text (descriptions, repo names, meta, nav).
- **Terminal Black** (`code-ground`): command blocks, always dark in both themes.

### Score bands
Five bands, each a dark fill, light text and saturated border in dark mode (inverted in light): **5** green, **4** lime, **2–3** amber (`warn`), **1** orange (`high`), **0** red (`bad`), **not rated** grey with a dashed border (`none`).

### Named Rules
**The One Voice Rule.** Violet is the only non-score hue in the interface. Nothing decorative is violet.

**The Never Colour Alone Rule.** Every score shows its number (`5/5`), its label and a shield glyph; not-rated adds a dashed stroke and "?". Colour is a redundant channel, never the only one.

**The Two Greens Rule.** Scores 5 and 4 must stay distinguishable: green for 5, lime for 4, never the same band.

## Typography

**Display Font:** Archivo (with system-ui, sans-serif)
**Body Font:** Archivo
**Label/Mono Font:** JetBrains Mono (with ui-monospace, monospace)

**Character:** One sturdy grotesque does every job through weight and size alone; the mono appears only where the visitor will copy or locate something.

### Hierarchy
- **Display** (700, 32px mobile / 48px desktop, 1.1, -0.02em, balanced): the home h1 only.
- **Headline** (700, 32px / 40px, tight, -0.02em): item name on the item page.
- **Title** (600, 20px): section headings (Como instalar, Segurança, Descrição).
- **Card title** (600, 17px, -0.01em): item names in the grid.
- **Body** (400, 15–16px, 1.625, max 68ch): descriptions and signal text; the lede is 17px muted, max 56ch.
- **Meta** (400, 13px): repo names, tier, counts, footer, badges.
- **Label** (600, 11px, 0.05em, uppercase): the plugin/skill type marker only.
- **Score figure** (800, 40px, tabular): the big number in the score panel.
- **Command** (JetBrains Mono 14px; 12–13px for paths and file:line links).

### Named Rules
**The Mono Means Copyable Rule.** JetBrains Mono is reserved for commands, paths, commits and file references. Never for headings or decoration.

**The Tabular Numbers Rule.** Counts, scores and dates use tabular figures.

## Layout

A centered 1200px container with 16px gutters (24px from 640px). The home hero is a centered 720px column; the search field is full width inside it. The filter toolbar shows the top five category chips plus a "Mais categorias" select, and score/type/source/order selects, from 640px; below 640px they fold behind a "Filtros" toggle and the category chips become a select. The grid is `auto-fill` with a 300px minimum track (12px gap mobile, 16px from 640px), giving three columns at 1200px. The item page is a single column that becomes `content | 21rem sheet` from 960px. Every interactive target is at least 44px tall (chips and selects 40px with surrounding hit area), from 320px wide with no horizontal scroll.

Breakpoints in use: 480px (command block goes row), 640px (filters visible), 720px (header search inline), 900px (header nav visible), 960px (item two-column).

## Elevation & Depth

Tonal layering with one soft shadow. Surfaces are flat at rest: the ground, a raised slate and a sunken slate separated by hairlines. One static radial glow of the accent (14% dark, 10% light) sits behind the top of the page. In the dark theme the home hero adds a dot grid (`src/components/DotGrid.tsx`, base #232838, accent #8b74ff, 3px dots on a 22px gap) that reacts only to the pointer, fades out before the cards, draws no frames while still, and stays static under reduced motion. The single shadow token lifts the hero search, the install panel and hovered cards.

### Shadow Vocabulary
- **Card shadow** (`0 1px 2px rgb(0 0 0 / 0.4), 0 12px 32px -16px rgb(0 0 0 / 0.7)` dark; lighter blue-tinted values in light): hero search, install section, card hover.

### Named Rules
**The Flat-At-Rest Rule.** Cards gain shadow, a stronger border and a 1px rise only on hover; reduced motion drops the rise.

## Shapes

Generous, consistent rounding from one 14px base radius: 8px for small controls (kbd, copy button), 11px for buttons, selects and command blocks, 14px for the hero search, 18px for cards and panels, and full pills for chips, tags, badges and the "não oficial" marker. Borders are always 1px; dashed strokes are reserved for "not rated" and stale states and the empty-state panel.

## Components

### Buttons
- **Shape:** gently rounded (11px), min height 44px, 15px semibold.
- **Primary:** violet fill, dark ink in dark theme (white in light); hover raises brightness 10%.
- **Outline:** raised slate fill, hairline border; hover fills sunken slate and strengthens the border.
- **Copy:** primary styling inside the command block; on success turns to a 15% success tint with "Copiado ✓" for 2s, announced via aria-live.

### Chips
- **Category chip:** pill, 40px, raised slate with hairline; count in muted tabular 12px. Active: violet fill and border, count at 80% opacity. Exposed as `aria-pressed` toggles.
- **Active-filter chip:** 32px pill with an × icon; removes one filter.
- **Tag:** small sunken-slate pill for the category on cards.

### Cards / Containers
- **Corner Style:** 18px.
- **Background:** raised slate, hairline border, 20px padding.
- **Structure:** name + uppercase type marker, repo line, two-line clamped description, optional red serious-signal callout, then a hairline-divided footer with score badge, tag and source tier.
- **Hover:** see Flat-At-Rest; the whole card is one link via a stretched pseudo-element, with the focus ring on the card.

### Inputs / Fields
- **Hero search:** 56px, 14px radius, field-stroke border, Lente symbol on the left, `/` kbd hint on the right (hidden on touch, focus, or when filled), card shadow.
- **Header search / selects:** 40–44px, 11px radius, same stroke.
- **Focus:** border turns violet with a 4px violet ring at 20%; global `:focus-visible` is a 2px violet outline offset 2px.

### Navigation
- Sticky header, ground at 85% with backdrop blur and a bottom hairline. Logo + "não oficial" pill left; nav links muted 14px, ink on hover, hidden below 900px; PT/EN segmented switch right.

### Score Badge (signature)
Pill with the band's fill, text and border: shield glyph (check, warning, cross, or dashed "?"), bold tabular `n/5`, then the level label. Score 5 and 4 use their own greens; not rated is dashed grey with no number.

### Score Panel (signature)
On the item page: an 18px-radius card whose border takes the band colour, the 40px figure, level label and explanation, then a list of signals each with a round glyph, text and a mono file:line link to the pinned commit, closed by the static-analysis caveat above a hairline.

### Command Block
Terminal-black panel, mono 14px, wraps long commands inside the block, copy button on the right (stacked below 480px). Numbered steps via a counter in a 22px sunken circle.

## Do's and Don'ts

### Do:
- **Do** keep violet for action, active filter, focus, selection and links only.
- **Do** pair every score colour with its number, label and shield glyph; dash the "not rated" state.
- **Do** keep scores 5 (green) and 4 (lime) visually distinct.
- **Do** use JetBrains Mono only for commands, paths and file references.
- **Do** keep surfaces flat at rest and lift only on hover, respecting reduced motion.
- **Do** keep targets at least 44px and filters reachable by keyboard with the visible violet focus outline.

### Don't:
- **Don't** add other animated backgrounds, neon glows, sparkles or gradient text; the glow and the hero dot grid are the only atmosphere.
- **Don't** introduce a second accent hue outside the score bands.
- **Don't** show "not rated" as 0 or 5, or colour it as good or bad.
- **Don't** use a score colour for anything that is not a score or a signal.
