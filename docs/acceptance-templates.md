# Acceptance — Multiple Templates

Date: 2026-06-11

## Verified
1. **Three templates** render for the seeded CV (exported PDFs, page-1 compared 3-up):
   - **Classic** — cream sidebar + main, serif. Visually **identical** to the pre-refactor output (parity confirmed by rendering the refactored Classic and comparing to the established design).
   - **Slate** — same sidebar+main structure, **dark navy sidebar** with light text + gold accent.
   - **Modern** — **single full-width column** (no sidebar); `layout.main` then `layout.side` concatenated; no content lost.
2. **Registry/selection**: `CvRenderer` picks the component by `resolveTemplate(data)` (default/unknown → Classic). Used by both the live preview and the `/print/:id` PDF route.
3. **Template tab** in the editor (Sections | Template | Design) shows a card per template with a **scaled live preview** of the current CV; the active one is highlighted; clicking switches `data.template` and updates the main preview + PDF.
4. **Design + layout still apply** on every template (fonts/sizes/spacing/margins via shared CSS vars; per-section overrides; section reorder/hide).
5. Switching templates is **lossless** — `layout {main,side,hidden}` is shared; sidebar sections flow into the single column on Modern and return when switching back.

## Tests / build
- `turbo run test` → green (types + server + web; `resolveTemplate` + existing suites).
- `turbo run build` → all packages clean.

## Known refinement (not blocking)
- **Modern** runs ~4 pages for this full CV (single column with all bullets + a large photo). Could be tightened later (smaller photo, inline skills/contacts, two sub-columns). The structure/feature is correct.

## Result
PASS. Users can switch between Classic / Slate / Modern; Classic is unchanged; design & layout settings work across all templates.
