# Editor Redesign Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development. Steps use `- [ ]`.

**Goal:** Section-manager editor (Main/Sidebar regions, drag-reorder, move, hide/restore, pencil→drawer edit, change-photo) + Design tab, using Mantine + @dnd-kit. Printed PDF unchanged by default.

**Architecture:** `CvData.layout` (main/side/hidden section-key lists) drives the template's region rendering. Mantine is editor-only; `CvTemplate` stays plain CSS modules so the PDF is unaffected. Spec: `docs/superpowers/specs/2026-06-11-editor-redesign-design.md`.

**Conventions:** TDD for pure logic. Commit per task. Run from `/home/user/work/cv-builder` (cwd resets — prefix `cd`).

---

## Task 1: `layout` model + `resolveLayout` (`@cv/types`, TDD)

**Files:** create `packages/types/src/layout.ts`, `packages/types/src/layout.test.ts`; modify `cv.ts`, `index.ts`.

- [ ] Write `layout.test.ts` first: `resolveLayout` returns DEFAULT for absent layout; reconciles partial (missing key appended to its default region); drops unknown keys; de-dupes a key appearing in two regions (first wins); a hidden key stays hidden and not in main/side.
- [ ] Implement `layout.ts`:
```ts
import { z } from 'zod';
import type { CvData } from './cv';
export const MOVABLE_SECTIONS = ['photo','contact','summary','experience','education','skills','languages'] as const;
export type MovableSection = typeof MOVABLE_SECTIONS[number];
export const LayoutSchema = z.object({
  main: z.array(z.string()).default(['summary','experience','education']),
  side: z.array(z.string()).default(['photo','contact','skills','languages']),
  hidden: z.array(z.string()).default([]),
});
export type Layout = z.infer<typeof LayoutSchema>;
export const DEFAULT_LAYOUT: Layout = LayoutSchema.parse({});
export function resolveLayout(data: CvData): Layout {
  const stored = (data as any).layout ?? {};
  const base: Layout = { main: [...(stored.main ?? DEFAULT_LAYOUT.main)], side: [...(stored.side ?? DEFAULT_LAYOUT.side)], hidden: [...(stored.hidden ?? [])] };
  const seen = new Set<string>(); const keep = (arr: string[]) => arr.filter(k => (MOVABLE_SECTIONS as readonly string[]).includes(k) && !seen.has(k) && seen.add(k));
  base.main = keep(base.main); base.side = keep(base.side); base.hidden = keep(base.hidden);
  for (const k of MOVABLE_SECTIONS) if (!seen.has(k)) { (DEFAULT_LAYOUT.main.includes(k) ? base.main : base.side).push(k); seen.add(k); }
  return base;
}
```
- [ ] `cv.ts`: add `layout: LayoutSchema.optional()` to `CvDataSchema` (+ import). `index.ts`: `export * from './layout';`.
- [ ] `npm -w @cv/types run build && npm -w @cv/types test` green. Commit `feat(types): layout model + resolveLayout reconciliation`.

## Task 2: Template renders by layout (TDD-ish)

**Files:** modify `apps/web/src/template/CvTemplate.tsx`; modify `CvTemplate.test.tsx`.

- [ ] Refactor `CvTemplate` so each movable section is produced by a `renderSection(key)` (photo, contact, summary, experience, education, skills, languages) returning the existing markup (same classes, same `ovStyle(key)`). Compute `const layout = resolveLayout(data)`. Sidebar renders `layout.side.map(renderSection)`; Main renders the fixed header (name/headline) then `layout.main.map(renderSection)`. Skip keys in `hidden` (they won't be in main/side anyway). Keep all existing CSS-var inline styles on `.wrap`.
- [ ] Add a test: a CV with `layout = { main:['experience'], side:['skills'], hidden:['summary','education','photo','contact','languages'] }` renders Experience in main and Skills in sidebar and does NOT render Education/Summary. Existing test (default render) still passes.
- [ ] `npm -w @cv/web test`, `tsc --noEmit`, `npm -w @cv/web run build` green. Commit `feat(web): CvTemplate renders sections by layout`.

## Task 3: Mantine + dnd-kit setup

**Files:** modify `apps/web/package.json`, `main.tsx`.

- [ ] Add deps: `@mantine/core @mantine/hooks @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`. `cd /home/user/work/cv-builder && PUPPETEER_SKIP_DOWNLOAD=true npm install`.
- [ ] `main.tsx`: import `@mantine/core/styles.css`; wrap `<App/>` in `<MantineProvider>` (default light theme). Keep `QueryClientProvider`, `fonts.css`, router.
- [ ] `npm -w @cv/web run build` clean. Commit `chore(web): add Mantine + dnd-kit; mount MantineProvider`.

## Task 4: layout-helpers (TDD)

**Files:** create `apps/web/src/editor/layout-helpers.ts`, `layout-helpers.test.ts`.

- [ ] Write tests then implement pure fns operating on `Layout` (invariant: each movable key appears exactly once across main/side/hidden):
  - `reorder(layout, region: 'main'|'side', from, to)`
  - `moveBetween(layout, key, toRegion: 'main'|'side', toIndex)`
  - `hide(layout, key)` (remove from main/side → push to hidden)
  - `show(layout, key, region: 'main'|'side')` (remove from hidden → append to region)
- [ ] `npm -w @cv/web test` green. Commit `feat(web): layout reorder/move/hide/show helpers`.

## Task 5: SectionCard + PhotoCard

**Files:** create `apps/web/src/editor/SectionCard.tsx`, `PhotoCard.tsx`.

- [ ] `SectionCard`: Mantine `Card` + `Group`; a drag handle (dnd-kit `useSortable` listeners on a handle `ActionIcon` with ⠿), a label, `Tooltip`+`ActionIcon` pencil (`onEdit`) and trash (`onHide`). Props: `{ id, label, onEdit, onHide }`. Sortable via `useSortable({id})` (transform/transition styles).
- [ ] `PhotoCard`: Mantine `Card` with `Avatar`(photoUrl) + "Change photo" button → opens the existing crop flow (reuse `PhotoField` inside a Mantine `Modal`, or render `PhotoField` directly). Not draggable.
- [ ] `tsc --noEmit` + build clean. Commit `feat(web): SectionCard + PhotoCard`.

## Task 6: SectionsManager (dnd-kit, two lists + move-between + hidden)

**Files:** create `apps/web/src/editor/SectionsManager.tsx`.

- [ ] Props: `{ data: CvData; onLayoutChange(layout); onEditSection(key); }`. Compute `layout = resolveLayout(data)`. One `DndContext` (pointer + keyboard sensors) wrapping two `SortableContext`s ("Main column", "Sidebar") rendered as labeled groups of `SectionCard`s. `onDragEnd` determines source/target region+index → call `reorder` or `moveBetween` → `onLayoutChange`. Photo card uses `PhotoCard`. A "Hidden" `Collapse` lists hidden sections with a restore (`show`) `ActionIcon` (eye). Section labels come from a `SECTION_LABELS[key]` map (localized by CV language: e.g. experience→"Experience"/"Опыт работы").
- [ ] `tsc --noEmit` + build clean. Commit `feat(web): SectionsManager with drag-reorder, move-between, hide/restore`.

## Task 7: SectionDrawer (reuse field editors)

**Files:** create `apps/web/src/editor/SectionDrawer.tsx`.

- [ ] Mantine `Drawer` (position left, size lg). Given an open `sectionKey`, render the matching existing editor bound to the relevant slice of `data`, calling `onChange(partialCvData)`:
  - `photo` → handled by PhotoCard (drawer not used) or a simple note.
  - `contact` + header → Profile fields (`name, headline, location, phone, email, github, telegram`).
  - `summary` → `StringList` (multiline).
  - `skills` → `StringList`.
  - `languages` → `Languages`.
  - `experience` / `education` → `Entries`.
  Reuse the existing components; wrap inputs in Mantine where trivial (or leave as-is inside the drawer body). Header (name/headline) edited here too.
- [ ] `tsc --noEmit` + build clean. Commit `feat(web): SectionDrawer hosting per-section field editors`.

## Task 8: DesignPanel

**Files:** create `apps/web/src/editor/DesignPanel.tsx`.

- [ ] Reads `resolveDesign(data)`, writes `data.design` via `onChange`. Global controls (Mantine): heading font + body font (`Select` grouped by `FONT_GROUPS`), font size (`NumberInput` 7–16), line height (`Slider` 1.0–2.0 step .05), entry gap (`Slider` 0–48), section gap (`Slider` 0–48), page margin (`Slider` 0–25 mm). Per-section overrides: for `['summary','experience','education','skills','languages']`, an optional font `Select` (with "Inherit" option) + size `NumberInput`, writing `design.overrides[key]`.
- [ ] `tsc --noEmit` + build clean. Commit `feat(web): DesignPanel (global + per-section style controls)`.

## Task 9: Recompose EditPage with Tabs

**Files:** modify `apps/web/src/pages/EditPage.tsx`.

- [ ] Keep load + `data` state + debounced autosave (now also persists `layout` & `design`). Top bar: back link, title input, language `Select`, Save indicator, Export PDF (remove the standalone font `<select>` — now in Design tab). Left pane = Mantine `Tabs` ("Sections" | "Design"): Sections → `<SectionsManager data onLayoutChange={l=>patch({layout:l})} onEditSection={setDrawerKey}/>` + `<SectionDrawer sectionKey={drawerKey} data onChange={patch} onClose=.../>`; Design → `<DesignPanel data onChange={patch}/>`. Right pane = existing live `<CvTemplate>` preview. `patch` merges partial CvData into state.
- [ ] `tsc --noEmit` + `npm -w @cv/web run build` clean. Commit `feat(web): editor recomposed around Sections/Design tabs`.

## Task 10: Verify + acceptance

- [ ] Build all; `npm test` green.
- [ ] Run app (server + web). Confirm: (a) default-layout export matches current `~/work/cv/newcv_built_en.pdf` (unchanged); (b) reorder a section (e.g. Education above Experience) and hide one (e.g. Languages) → export reflects it; (c) Design tab changes (font/size/spacing/margin + a per-section font) reflect in the PDF; (d) change-photo works.
- [ ] Note results in `docs/acceptance-editor.md`. Commit.

## Definition of Done
- Mantine section manager (drag/move/hide/restore/edit-drawer/change-photo) + Design tab work.
- Default layout PDF unchanged; rearrange/hide/design changes reflected.
- Template has no Mantine; `npm test` green; builds clean.
