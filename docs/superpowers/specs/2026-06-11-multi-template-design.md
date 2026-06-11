# CV Builder — Multiple Templates

- **Date:** 2026-06-11
- **Status:** Approved (brainstorm) → plan → implement
- **Builds on:** existing single `CvTemplate`, `layout` (main/side/hidden) and `design` models.

## 1. Goal
Support multiple CV templates the user can switch between per CV, via a template **registry** + **shared section renderers**. Ship three: **Classic** (current, default), **Slate** (restyle), **Modern** (single-column). Switching templates never loses content; `design` (fonts/spacing/margins) and per-section overrides apply to all. Classic output stays identical to today.

## 2. Decisions (brainstorm)
- Mix of templates: keep Classic, add one restyle (Slate) + one structurally-different (Modern single-column).
- Registry of React template components + **shared `sections.tsx`** renderers (DRY). Not config-driven (too limiting), not fully-independent (duplication).
- `layout {main,side,hidden}` is unchanged and shared; templates adapt (Modern concatenates `main` then `side`).
- Theme colors become **CSS variables** set per template; shared section CSS consumes them.
- Per-CV `template` field; **Template tab** with live-preview cards.

## 3. Data model (`@cv/types`)
- Add `template: z.string().optional()` to `CvDataSchema` (resolved default `'classic'`).
- `TEMPLATES = ['classic','slate','modern'] as const`; `resolveTemplate(data): string` → `data.template` if in `TEMPLATES`, else `'classic'`.
- `layout`, `design` unchanged.

## 4. Web architecture (`apps/web/src/template`)
- **`sections.tsx`** — shared, extracted from current `CvTemplate`:
  - `Header({ data })` (name + headline), and `renderSection(key, ctx)` for `photo/contact/summary/skills/languages/experience/education` returning the existing markup, using classes from `sections.module.css` and per-section `ovStyle` from `design`.
  - `ctx = { data, language, photoUrl, design }`.
- **`sections.module.css`** — the section *content* styling (`.crow/.entry/.ehead/.bullets/.skill/.section/.sbh` …), with colors via theme vars: `--accent`, `--heading-color`, `--text-color`, `--sidebar-bg`, `--sidebar-fg`, `--rule-color`. Keeps the wrap/justify/break rules already added.
- **Templates** (each = component `{data,language,photoUrl}` + own `*.module.css` for layout/chrome, setting the theme vars + the existing design CSS vars `--body-font/--heading-font/--fs/--lh/--entry-gap/--section-gap`):
  - `ClassicTemplate` — cream sidebar + main; theme: `--sidebar-bg:#EFEAE2; --accent:#BFAC8C; --sidebar-fg:#2b2b2b`. Renders header + `layout.main` in `.main`, `layout.side` in `.sidebar`. Pixel-identical to current.
  - `SlateTemplate` — same structure; theme: dark navy sidebar (`--sidebar-bg:#1f3a5f; --sidebar-fg:#f2f2f2; --accent:#c9a86a`).
  - `ModernTemplate` — single full-width column: `Header`, then `[...layout.main, ...layout.side]` rendered in one flow; skills/languages render inline-compact; theme uses a top accent rule. No sidebar.
  - The print-only full-height `pageBg` (sidebar background) stays in the sidebar templates only.
- **`CvRenderer({ data, language, photoUrl })`** — `const T = REGISTRY[resolveTemplate(data)] ?? ClassicTemplate; return <T .../>`. Replaces direct `CvTemplate` usage in the editor preview and `PrintPage`. (Keep `CvTemplate` name as the Classic component, or rename to `ClassicTemplate` and re-point imports.)
- **Icons** (`icons.tsx`) switch `stroke="#BFAC8C"` → `stroke="currentColor"`; section CSS sets icon color to `var(--accent)`.

## 5. Editor (`apps/web`)
- Add a **Template tab** (Mantine `Tabs`: Sections | Template | Design) — `TemplatePanel`:
  - A card per template; each renders a **scaled live `<CvRenderer template=X>`** of the current CV (transform: scale ~0.22 in a fixed-size card), with name + active highlight; click sets `data.template` via `onChange({template:X})`.
- `EditPage` preview uses `<CvRenderer>` (not `CvTemplate` directly).

## 6. Out of scope
User-defined/custom templates; >3 templates; per-template stored layout; template-specific section sets.

## 7. Testing
- `@cv/types`: `resolveTemplate` (absent/unknown → classic; valid passes).
- web: `CvRenderer` renders the component for each `template` value (smoke); each template renders the seeded CV without crashing; Classic render matches the prior snapshot/structure.

## 8. Acceptance
- Template tab lists Classic/Slate/Modern with live previews; selecting one updates preview + exported PDF.
- **Classic** export is unchanged vs current `~/work/cv/newcv_built_en.pdf`.
- **Slate** = dark sidebar variant; **Modern** = single-column (no sidebar), content intact (side sections flow after main).
- `design`/layout/overrides still apply on every template; `npm test` green; builds clean.
