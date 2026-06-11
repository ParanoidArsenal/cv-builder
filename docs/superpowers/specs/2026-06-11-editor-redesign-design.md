# CV Builder — Editor Redesign (Sections Manager + Design Panel + UI kit)

- **Date:** 2026-06-11
- **Status:** Approved (brainstorm) → plan → implement (pre-approved by user for each step)
- **Builds on:** the existing cv-builder app and the already-landed design-settings model (`@cv/types` `Design`).

## 1. Goal

Replace the flat editor form with a polished **section manager** (matching the user's mockups) plus a **Design tab**, using the **Mantine** UI kit. The user can reorder sections, move them between the two template regions, hide/show them, edit a section's fields via a drawer, and change the photo. **The printed PDF is unchanged by default** — `layout` only re-places sections within the *existing* cream-sidebar + main template; the template itself keeps its plain CSS-module styling (Mantine is editor-only, so PDF output is byte-for-byte unaffected).

## 2. Key decisions (from brainstorm)

| Decision | Choice |
| --- | --- |
| Configurability | Rearrange/hide **known** sections only (no custom section types). |
| Print layout | **Unchanged.** Two real regions: **Main column** + **Sidebar**. Default arrangement reproduces today's PDF exactly. |
| Section regions in editor | Two groups: **Main column** and **Sidebar**. (No separate "Top column"; there is no top band in the print design.) |
| UI kit | **Mantine** (`@mantine/core`, `@mantine/hooks`), editor-only. |
| Drag & drop | **@dnd-kit** (`core`, `sortable`, `utilities`). |
| Section editing | Pencil opens a Mantine **Drawer** hosting the section's existing field editors. |
| Design settings | A **Design tab** with global knobs + per-section font/size overrides (model already exists). |

## 3. Data model (`@cv/types`)

Add a `layout` to `CvData` (optional, with a default that reproduces the current look):

```ts
export const MOVABLE_SECTIONS = ['photo','contact','summary','experience','education','skills','languages'] as const;
export type MovableSection = typeof MOVABLE_SECTIONS[number];

export const LayoutSchema = z.object({
  main: z.array(z.string()).default(['summary','experience','education']),
  side: z.array(z.string()).default(['photo','contact','skills','languages']),
  hidden: z.array(z.string()).default([]),
});
export type Layout = z.infer<typeof LayoutSchema>;
export const DEFAULT_LAYOUT: Layout = LayoutSchema.parse({});
```
- Add `layout: LayoutSchema.optional()` to `CvDataSchema`.
- `resolveLayout(data): Layout` — like `resolveDesign`: merge stored layout over `DEFAULT_LAYOUT`, and **reconcile** (every movable section appears exactly once across main/side/hidden; unknown keys dropped; missing keys appended to their default region). This guarantees a valid, complete layout even for older CVs without `layout`.
- The **header** (name + headline) is NOT a movable section — it always renders at the top of the Main column.

## 4. Template (`apps/web/src/template`)

`CvTemplate` renders by `resolveLayout(data)`:
- A `renderSection(key)` map: `photo`, `contact`, `summary`, `experience`, `education`, `skills`, `languages` → the existing markup for each (extracted from current inline JSX into small functions/sub-components). Each keeps its current CSS classes and per-section override style (`ovStyle(key)`), so styling is identical.
- **Sidebar** (`.sidebar`) renders `layout.side` in order; **Main** (`.main`) renders the fixed header then `layout.main` in order. `layout.hidden` sections are not rendered.
- No Mantine, no new styling — the template stays plain CSS modules. PDF output for the default layout is identical to current.
- Unit-testable: given a `layout`, the correct sections render in the correct region/order.

## 5. Editor (`apps/web`)

- **MantineProvider** mounted in `app` (main.tsx) with a light theme; Mantine core CSS imported.
- **EditPage** recomposed: top bar (back, title, language, Save indicator, Export PDF) + left pane **Mantine `Tabs`: "Sections" | "Design"** + right pane live `<CvTemplate>` preview (unchanged).
- **`editor/SectionsManager.tsx`** — two labeled groups (Main column / Sidebar), each a `@dnd-kit` `SortableContext`; a single `DndContext` allows dragging within and **between** the two lists; on drop, recompute `layout` and autosave. A "Hidden" `Collapse` lists hidden sections with a restore (eye) action.
- **`editor/SectionCard.tsx`** — Mantine `Card` + drag handle (`⠿`), label, `ActionIcon` pencil (edit) + trash (hide). Special variants: **PhotoCard** ("Change photo", `Avatar` thumbnail → opens crop) and a fixed **Header card** (name/headline; pencil only, not draggable/hideable).
- **`editor/SectionDrawer.tsx`** — Mantine `Drawer` (left) hosting the section's fields, reusing the existing `StringList`/`Entries`/`Languages`/Profile editors (wrapped/restyled with Mantine `TextInput`/`Textarea` where trivial; functional logic unchanged).
- **`editor/DesignPanel.tsx`** — global: heading font, body font (`Select` grouped by Sans/Serif/Mono via `FONT_GROUPS`), font size (`NumberInput`), line height (`Slider`), entry gap (`Slider`), section gap (`Slider`), page margin (`Slider`). Per-section overrides: a list of the movable text sections, each with an optional font `Select` + size `NumberInput` (blank = inherit). Writes to `data.design` (model already exists).
- Autosave persists the whole `CvData` (now incl. `layout` + `design`).

## 6. Layout helpers (`apps/web/src/editor/layout-helpers.ts`)

Pure functions (unit-tested): `move(layout, key, toRegion, toIndex)`, `reorder(layout, region, from, to)`, `hide(layout, key)`, `show(layout, key, region)`. All keep the invariant that each movable section appears exactly once across `main`/`side`/`hidden`.

## 7. Out of scope (YAGNI)

Custom/new section types; multi-page layout config; per-section spacing overrides (global spacing only); changing the print design itself; theming the template with Mantine.

## 8. Testing

- `@cv/types`: `resolveLayout` reconciliation tests (absent/partial/duplicate/unknown keys).
- web: `layout-helpers` unit tests (move/reorder/hide/show invariants); a `CvTemplate` test that a custom `layout` renders sections in the right region/order; light render check that the default layout PDF still matches.

## 9. Acceptance

- Editor shows the Mantine section manager (Main/Sidebar groups, drag-reorder, move between, hide/restore, pencil-drawer edit, change-photo) + Design tab.
- With the default layout, the exported PDF is unchanged from the current `newcv_built_*.pdf`.
- Moving/reordering a section re-places it in the PDF using the same styling.
- `npm test` green; builds clean.
