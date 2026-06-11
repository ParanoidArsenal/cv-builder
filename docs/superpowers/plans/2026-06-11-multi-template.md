# Multiple Templates Implementation Plan

> Use superpowers:subagent-driven-development. Steps use `- [ ]`.

**Goal:** Three switchable CV templates (Classic default, Slate restyle, Modern single-column) via a registry + shared section renderers; per-CV `template` field; Template-picker tab. Classic output unchanged.

**Architecture:** Extract section markup into shared `sections.tsx` + `sections.module.css` (themed by CSS vars). Each template = component setting theme vars + layout CSS. `CvRenderer` selects by `data.template`. Spec: `docs/superpowers/specs/2026-06-11-multi-template-design.md`.

**Conventions:** TDD for pure logic. Commit per task. Run from repo root (`cd` prefix). `turbo run build/test`.

---

## Task 1: `template` field + `resolveTemplate` (`@cv/types`, TDD)
**Files:** create `packages/types/src/template.ts`, `template.test.ts`; modify `cv.ts`, `index.ts`.
- [ ] Test: `resolveTemplate({})==='classic'`; unknown → `'classic'`; `'modern'` → `'modern'`.
- [ ] Implement:
```ts
import type { CvData } from './cv';
export const TEMPLATES = ['classic','slate','modern'] as const;
export type TemplateId = typeof TEMPLATES[number];
export function resolveTemplate(data: CvData): TemplateId {
  const t = (data as any).template;
  return (TEMPLATES as readonly string[]).includes(t) ? t : 'classic';
}
```
- [ ] `cv.ts`: add `template: z.string().optional()` to `CvDataSchema`. `index.ts`: `export * from './template';`.
- [ ] `npm -w @cv/types test` + `run build` green. Commit `feat(types): template field + resolveTemplate`.

## Task 2: Extract shared section renderers
**Files:** create `apps/web/src/template/sections.tsx`, `sections.module.css`; modify `icons.tsx`.
- [ ] Move the per-section markup out of `CvTemplate.tsx` into `sections.tsx`:
  - `export function Header({ data }: { data: CvData }) ` → `.name` + `.headline`.
  - `export function renderSection(key: string, ctx: { data: CvData; language: Language; photoUrl: string|null; design: Design }): React.ReactNode` — the existing `photo/contact/summary/skills/languages/experience/education` markup (verbatim), using classes from `sections.module.css` and the per-section override style derived from `ctx.design.overrides[key]`.
- [ ] `sections.module.css`: move the section-content rules (`.crow/.sbh/.skill/.lang/.name/.headline/.summary/.section/.section::before/.entry/.ehead/.etitle/.edate/.esub/.eintro/.bullets/.stack/.photo`) here, replacing hardcoded colors with vars: `#BFAC8C`→`var(--accent)`, sidebar text `#2b2b2b`→`var(--sidebar-fg, #2b2b2b)`, dark headings keep `var(--heading-color, #1a1a1a)`, rule `#softcol`→`var(--rule-color,#d2d7de)`. Keep the wrap/justify/break-word/contact-wrap rules.
- [ ] `icons.tsx`: change each `stroke="#BFAC8C"`/telegram `fill="#BFAC8C"` → `currentColor`. (Section CSS sets `.crow { color: ... }` and an icon wrapper `color: var(--accent)`.)
- [ ] tsc + `npm -w @cv/web run build` clean. Commit `refactor(web): extract shared section renderers + themed section CSS`.

## Task 3: ClassicTemplate (parity with current)
**Files:** create `apps/web/src/template/ClassicTemplate.tsx`, `ClassicTemplate.module.css`.
- [ ] `ClassicTemplate({data,language,photoUrl})`: compute `design=resolveDesign(data)`, `layout=resolveLayout(data)`. Render the `.wrap` (set design CSS vars as today + theme vars `--sidebar-bg:#EFEAE2; --accent:#BFAC8C; --sidebar-fg:#2b2b2b; --rule-color:#d2d7de; --heading-color:#1a1a1a`), the print `pageBg`, `.sidebar` = `layout.side.map(k=>renderSection(k,ctx))`, `.main` = `<Header/>` + `layout.main.map(...)`. Move the layout/chrome rules (`.wrap/.sidebar/.main/.pageBg`) into `ClassicTemplate.module.css`.
- [ ] Verify the rendered DOM/classes match the old `CvTemplate` (so Classic is pixel-identical). tsc + build clean. Commit `feat(web): ClassicTemplate (parity)`.

## Task 4: CvRenderer registry + wire preview/print
**Files:** create `apps/web/src/template/CvRenderer.tsx`; modify `pages/PrintPage.tsx`, `pages/EditPage.tsx`; (CvTemplate.tsx may be deleted or left unused — remove if nothing imports it).
- [ ] `CvRenderer`: `const REGISTRY = { classic: ClassicTemplate, slate: SlateTemplate, modern: ModernTemplate }` (Slate/Modern added next tasks — import lazily or add stubs now that re-export ClassicTemplate, replaced in Tasks 5–6). Pick via `resolveTemplate(data)`, fallback ClassicTemplate. Same props.
- [ ] `PrintPage` + `EditPage` preview render `<CvRenderer .../>` instead of `<CvTemplate>`. Keep `PrintPage` dynamic `@page` margin.
- [ ] Update `CvTemplate.test.tsx` → test `CvRenderer` (or delete; ensure the Classic render test still asserts sections-by-layout). tsc + build + `npm test` clean. Commit `feat(web): CvRenderer registry; preview/print use it`.

## Task 5: SlateTemplate (dark-sidebar restyle)
**Files:** create `apps/web/src/template/SlateTemplate.tsx`, `SlateTemplate.module.css`; register in CvRenderer.
- [ ] Identical structure to Classic (sidebar+main) but theme vars: `--sidebar-bg:#1f3a5f; --sidebar-fg:#eef1f5; --accent:#c9a86a; --rule-color:#3a536f; --heading-color:#1a1a1a` (main stays white). Reuse the same shared sections; only the wrap/sidebar CSS + vars differ (can `composes`/duplicate the Classic layout rules). Ensure sidebar text/icons are light on dark (driven by `--sidebar-fg`/`--accent`).
- [ ] Register `slate` in CvRenderer. tsc + build clean. Commit `feat(web): SlateTemplate (dark sidebar)`.

## Task 6: ModernTemplate (single-column)
**Files:** create `apps/web/src/template/ModernTemplate.tsx`, `ModernTemplate.module.css`; register.
- [ ] Single full-width column. Render `<Header/>` (centered or left, with contact inline under it), then `[...layout.main, ...layout.side]` via `renderSection` in one flow (skip `photo` in the flow if you render it in the header; or render small). Theme: no sidebar; accent rule under section headings; `--accent` a modern color. Own CSS module (`.page` full width with the design margins; section CSS reused). Skills/languages render as the shared markup (acceptable single-column).
- [ ] Register `modern`. tsc + build clean. Commit `feat(web): ModernTemplate (single-column)`.

## Task 7: TemplatePanel + Template tab
**Files:** create `apps/web/src/editor/TemplatePanel.tsx`; modify `pages/EditPage.tsx`.
- [ ] `TemplatePanel({ data, language, photoUrl, onChange })`: a Mantine `SimpleGrid` of cards, one per `TEMPLATES` id; each card shows a **scaled live preview**: a fixed box (e.g. 220×311) containing `<div style={{transform:'scale(0.22)', transformOrigin:'top left', width:794, height:1123}}><CvRenderer data={{...data, template:id}} language photoUrl/></div>` (clip overflow), the template name, and an active-state highlight (`resolveTemplate(data)===id`). Click → `onChange({ template: id })`.
- [ ] `EditPage`: add a `Tabs.Tab value="template">Template` between Sections and Design; `Tabs.Panel` renders `<TemplatePanel .../>`.
- [ ] tsc + build clean. Commit `feat(web): Template picker tab with live-preview cards`.

## Task 8: Verify + acceptance
- [ ] `turbo run build` + `turbo run test` green.
- [ ] Run app; for the seeded EN CV export PDFs with each template (PATCH `template`): confirm **classic** matches current design, **slate** has a dark sidebar, **modern** is single-column with all sections present. Confirm `design` (e.g. change font) + a section reorder still apply on each. Screenshot the Template tab.
- [ ] Note results in `docs/acceptance-templates.md`. Commit.

## Definition of Done
- 3 templates selectable via the Template tab (live previews); preview + PDF reflect the choice.
- Classic unchanged; Slate dark-sidebar; Modern single-column, no data loss switching.
- `design`/layout/overrides apply across templates; tests green; builds clean.
