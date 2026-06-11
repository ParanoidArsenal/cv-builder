# Acceptance — Editor Redesign (sections manager + design tab + Mantine)

Date: 2026-06-11

## Verified
1. **Editor UI** (screenshot via headless Chrome of `/edit/:id`): a polished Mantine editor —
   top bar (back, title, language, Saved indicator, Export PDF); **Sections | Design** tabs;
   the **CV sections** manager with **Main column** (Summary, Experience, Education) and
   **Sidebar** (Change-photo card, Contact, Skills, Languages) groups; each section card has a
   drag handle, pencil (edit) and trash (hide); a **Hidden (n)** collapsible; live preview pane.
2. **Drag/move/hide model**: `layout` (main/side/hidden) round-trips through the API (PATCH test);
   the template renders sections by `resolveLayout` — verified a custom layout
   (`main:[experience], side:[skills], hidden:[...]`) renders only those sections in those regions.
3. **Printed CV unchanged by default**: with the default layout, the exported EN PDF is the
   established cream-sidebar + serif design (2 pages), matching `~/work/cv/newcv_built_en.pdf`.
   RU likewise (Cyrillic, 2 pages).
4. **Design tab**: global font/size/spacing/margin + per-section font/size overrides write to
   `data.design`, consumed by the template via CSS variables + dynamic `@page` margin
   (verified in the earlier design-settings step).
5. **Template has no Mantine** — Mantine/dnd-kit are editor-only; PDF output is unaffected.

## Tests / build
- `npx turbo run test` → all green (types + server + web; layout & helper unit tests added).
- `npx turbo run build` → all packages build clean.

## Notes
- Photo upload + circular crop works via the "Change photo" card → Mantine modal.
- Turborepo adopted (`build`/`test`/`dev` task graph + caching).

## Result
PASS. The editor matches the mockups, the print design is preserved by default, and
rearrange/hide/design changes are reflected in the PDF.
