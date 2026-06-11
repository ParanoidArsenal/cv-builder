# Custom Sections + Import/Export — Design Spec

**Date:** 2026-06-11
**Status:** Approved (pending implementation plan)
**Scope:** Two features for the cv-builder app — (1) arbitrary/custom CV sections, (2) data import/export. AI assistance was considered and **explicitly deferred** (see Out of Scope).

---

## 1. Goal

- **Custom sections:** let users add sections beyond the seven built-ins (`photo, contact, summary, experience, education, skills, languages`) — both **presets** (Projects, Certifications, Awards, Volunteering, Publications, Courses) and **blank custom sections** — and place/reorder/hide them in any column, just like built-ins.
- **Import/Export:** make a CV portable — export to native JSON (backup) and import from native JSON, **rendercv YAML**, and **JSON Resume**.

These connect: import/export must serialize whatever the section model becomes, so the data-model design is shared.

## 2. Architecture decision — additive `customSections` (not a generic rewrite)

Two approaches were weighed:

- **A — Generic sections array** (reactive-resume model): rewrite `CvData` so `experience`/`education`/`skills`/… all become entries in one `sections: [{id,type,title,items}]` array. Rejected: massive rewrite of schema, the `renderSection` switch, **all 9 templates**, the editor, and seed data; breaks every existing CV (needs a migration). High risk, no user-visible payoff.
- **B — Additive `customSections` array** (**chosen**): keep the seven built-ins exactly as they are; add a new `customSections: CustomSection[]`. Each custom section is addressed by a synthetic layout key `custom:<id>`. Since `layout.main/side/hidden` are already `string[]`, custom keys slot in with no layout-schema change.

Why B works with three small, surgical edits:

1. **`resolveLayout`** (`packages/types/src/layout.ts`) stops dropping unknown keys. The valid set becomes `MOVABLE_SECTIONS ∪ {custom:<id> | section ∈ data.customSections}`. New custom sections default into `main`; layout keys for deleted sections (stale `custom:` keys) are pruned.
2. **`renderSection`** (`apps/web/src/template/sections.tsx`) gains one branch: a `custom:` key looks up the section and renders **by its shape, reusing existing renderers** — `entries` → the existing `<Section>` component, `list` → the skills-style renderer, `text` → the summary-style renderer.
3. **Per-section font overrides** already key off `design.overrides[key]` (a `z.record(z.string(), …)`), so `custom:<id>` works there with no change.

Consequence: every template iterates `resolveLayout` keys and calls `renderSection`, so **all 9 templates render custom sections with zero template changes.** No migration; existing CVs are untouched.

## 3. Data model (`@cv/types`)

### 3.1 `CustomSectionSchema` (new, in `cv.ts`)

```ts
export const CustomSectionSchema = z.object({
  id: z.string(),                                  // stable id; layout key = `custom:${id}`
  title: z.string(),                               // user-typed heading (single string, language-agnostic)
  shape: z.enum(['entries', 'list', 'text']),
  preset: z.string().optional(),                   // 'projects' | 'certifications' | … | undefined (blank)
  entries: z.array(EntrySchema).default([]),       // used when shape === 'entries'
  list: z.array(z.string()).default([]),           // used when shape === 'list'
  text: z.array(z.string()).default([]),           // used when shape === 'text'
});
export type CustomSection = z.infer<typeof CustomSectionSchema>;
```

`CvDataSchema` gains:

```ts
customSections: z.array(CustomSectionSchema).default([]),
```

**Decisions / simplifications:**
- A custom section has **one `title` string** (not per-language EN/RU). Built-in sections keep their localized labels via `labels[language]`; custom titles are free text the user types. Bilingual custom titles are a future extension, not in scope.
- The `entries` shape reuses the existing `EntrySchema` verbatim (title/organization/location/startDate/endDate/intro/bullets/stack) — no new entry type.
- Unused shape arrays stay empty (e.g. a `list` section has `entries: []`, `text: []`). The renderer reads only the array matching `shape`.

### 3.2 `sections-meta.ts` (new)

```ts
export const PRESETS: Record<string, { shape: 'entries' | 'list' | 'text'; defaultTitle: string }> = {
  projects:       { shape: 'entries', defaultTitle: 'Projects' },
  certifications: { shape: 'entries', defaultTitle: 'Certifications' },
  awards:         { shape: 'entries', defaultTitle: 'Awards' },
  volunteering:   { shape: 'entries', defaultTitle: 'Volunteering' },
  publications:   { shape: 'entries', defaultTitle: 'Publications' },
  courses:        { shape: 'list',    defaultTitle: 'Courses' },
};

export const customKey = (id: string) => `custom:${id}`;
export const isCustomKey = (key: string) => key.startsWith('custom:');
export const parseCustomId = (key: string) => (isCustomKey(key) ? key.slice('custom:'.length) : null);
```

A factory creates a section from a preset (or blank):

```ts
export function createCustomSection(opts: { preset?: string; shape?: 'entries'|'list'|'text'; title?: string; id: string }): CustomSection
```

(`id` is injected by the caller via `crypto.randomUUID()` so the function stays pure/testable.)

### 3.3 `resolveLayout` change (`layout.ts`)

`resolveLayout(data)` currently validates against the fixed `MOVABLE_SECTIONS` set and drops anything else. Change:

- Build `valid = new Set([...MOVABLE_SECTIONS, ...data.customSections.map(s => customKey(s.id))])`.
- Keep existing dedupe/keep logic but against this extended `valid` set.
- After placing built-ins, append any `custom:<id>` **not already present** in main/side/hidden into `main` (new custom sections appear in the main column by default).
- Stale `custom:` keys (whose section no longer exists) are dropped by the `valid` filter.

## 4. Rendering (`apps/web/src/template/sections.tsx`)

Add a branch at the top of `renderSection(key, ctx)`:

```ts
if (isCustomKey(key)) {
  const section = ctx.data.customSections.find(s => customKey(s.id) === key);
  if (!section) return null;
  const style = ovStyle(key); // overrides already keyed by arbitrary string
  switch (section.shape) {
    case 'entries': return <Section label={section.title} entries={section.entries} style={style} />;
    case 'list':    return /* skills-style: heading=section.title, items=section.list */;
    case 'text':    return /* summary-style: paragraphs=section.text */;
  }
}
```

- `ovStyle` is generalized to accept any `string` key (today typed `SectionKey`); behavior unchanged for built-ins.
- The `list` and `text` branches reuse the exact markup/classes of the existing `skills` and `summary` cases (extract small helpers if it reduces duplication, but no visual change).

## 5. Editor UX (`apps/web/src/editor`)

Current `SectionsManager` renders cards per layout key across **Main column / Sidebar / Hidden**, with `@dnd-kit` drag-reorder and per-card edit/hide. Changes:

- **Add section:** a "+ Add section" button opens a Mantine `Menu` with the six presets + "Blank custom section". Selecting an item calls `onAddSection(preset | 'blank')`, which (in `EditPage`) creates a `CustomSection` (`crypto.randomUUID()`), appends it to `data.customSections`, and inserts `customKey(id)` into `layout.main` — an **atomic update of both `customSections` and `layout`**. (The manager today emits only `onLayoutChange`; the add/delete handlers are lifted to `EditPage` so they can touch both.)
- **Card label:** for a custom key, `LABELS[lang][key] ?? section.title ?? key`. The manager receives `data` (it already does) to resolve titles.
- **Delete:** `SectionCard` gains an optional `onDelete` (trash icon), rendered **only for custom cards**. Built-ins keep hide-only (cannot be deleted). Delete removes the section from `customSections` and prunes its key from the layout (atomic, in `EditPage`).
- **Edit:** `SectionDrawer` gains a `custom:` branch rendering a new **`CustomSectionEditor`**: a `title` `TextInput` + a shape-specific body reusing existing components — `Entries` for `entries`, `StringList` for `list`, `StringList multiline` for `text`. No new entry-editing UI is written.
- **Font overrides:** the per-section override panel lists custom sections too (override key = `customKey(id)`), already supported by `design.overrides`.

Drag/move/hide/reorder need no changes — custom keys are ordinary strings in the layout arrays, handled by the existing `layout-helpers` (`reorder`, `moveBetween`, `hide`, `show`).

## 6. Import / Export

### 6.1 Adapters — `@cv/types/io.ts` (new)

Pure, unit-testable functions (domain logic; produce/consume `CvData`). Adds one dependency: `yaml`.

```ts
export function toExportJson(data: CvData): string;             // pretty-printed CvData JSON
export function fromNativeJson(text: string): CvData;           // parse + CvDataSchema.parse (identity round-trip)
export function fromJsonResume(obj: unknown): CvData;
export function fromRendercvYaml(text: string): CvData;
```

All importers return data validated through `CvDataSchema` (defaults fill missing fields).

### 6.2 Mappings

**Native JSON** — identity. Export then import yields a byte-equivalent `CvData` (after `CvDataSchema` normalization). This is the round-trip guarantee.

**JSON Resume** (`obj.basics` present):
- `basics.name → profile.name`, `basics.label → profile.headline`, `basics.email → profile.email`, `basics.phone → profile.phone`, `basics.location.{city,region} → profile.location`, `basics.summary → summary[]` (split on blank lines), `basics.profiles[]` → `profile.github` (network=GitHub → username) / `profile.telegram` (network=Telegram).
- `work[]` → `experience` (`name→organization`, `position→title`, `startDate`/`endDate`, `summary→intro`, `highlights→bullets`).
- `education[]` → `education` (`institution→organization`, `studyType` + `area` → `title`, dates).
- `skills[]` → `skills` (flatten `name`s).
- `languages[]` → `languages` (`language→name`, `fluency→level`).
- `projects`/`awards`/`certificates`/`publications`/`volunteer` (when present and non-empty) → `customSections` with the matching preset (`entries` shape).

**rendercv YAML** (top-level `cv` object):
- `cv.name → profile.name`, `cv.email → profile.email`, `cv.phone → profile.phone`, `cv.social_networks[]` → github/telegram by network name.
- `cv.sections` is a dict of `sectionName → entries[]`. Known names (`summary`, `experience`, `education`, `skills`, `languages` — case-insensitive) map to the built-ins; **all other section names become `customSections`** (entries shape, `title` = the section name).
- rendercv entries come in several shapes (`EducationEntry`, `ExperienceEntry`, `NormalEntry`, `OneLineEntry`, `BulletEntry`, `PublicationEntry`). Map pragmatically into `EntrySchema` (`company`/`institution`/`name → organization`; `position`/`degree`/`title → title`; `start_date`/`end_date`; `highlights → bullets`; `summary → intro`). Fields with no `EntrySchema` home degrade gracefully (dropped, not fatal).

### 6.3 UI — `apps/web/src/editor/ImportExport.tsx` (new)

A toolbar control (menu) in the editor:
- **Export** → `toExportJson(currentData)` → browser download `<profile.name || 'cv'>.cv.json`. Pure client-side; no server route.
- **Import** → hidden file `<input>` → read text → **detect format**: extension `.yaml`/`.yml` → `fromRendercvYaml`; `.json` → if parsed object has `basics` → `fromJsonResume`, else `fromNativeJson`. Run adapter → on success **create a new CV** via `POST /api/cvs` and navigate to it (safer than clobbering the open CV; matches backup/restore intent). On failure (parse or zod error) → show the error in a Mantine notification.

## 7. File structure

**`packages/types/`**
- `src/cv.ts` — add `CustomSectionSchema`, `customSections` field.
- `src/sections-meta.ts` — **new**: `PRESETS`, `customKey`/`isCustomKey`/`parseCustomId`, `createCustomSection`.
- `src/layout.ts` — `resolveLayout` accepts custom keys; appends new ones to `main`; prunes stale.
- `src/io.ts` — **new**: `toExportJson`, `fromNativeJson`, `fromJsonResume`, `fromRendercvYaml`.
- `src/index.ts` — re-export the new modules.
- `package.json` — add `yaml` dependency.

**`apps/web/`**
- `src/template/sections.tsx` — `custom:` render branch; generalize `ovStyle` key type.
- `src/editor/SectionsManager.tsx` — add-section menu; custom labels; pass through add/delete.
- `src/editor/SectionCard.tsx` — optional `onDelete` (trash, custom-only).
- `src/editor/SectionDrawer.tsx` — `custom:` branch → `CustomSectionEditor`.
- `src/editor/CustomSectionEditor.tsx` — **new**: title + shape-specific body (reuses `Entries`/`StringList`).
- `src/editor/ImportExport.tsx` — **new**: export download + import file picker.
- `src/pages/EditPage.tsx` — `onAddSection`/`onDeleteSection` (atomic data+layout); mount `ImportExport`; import → create CV + navigate.

No server-side schema or new repository is required: `customSections` rides inside the existing `Cv.data` JSON, and import reuses the existing `POST /api/cvs`.

## 8. Testing

Per repo convention (domain logic always tested; UI optional):

- **`@cv/types`**
  - `CustomSectionSchema` — parse, defaults, each shape.
  - `resolveLayout` — custom key kept; new custom appended to `main`; stale `custom:` pruned; built-in behavior unchanged.
  - `sections-meta` — `PRESETS` shape/title; `customKey`/`isCustomKey`/`parseCustomId`; `createCustomSection` from preset and blank.
  - `io` — `fromJsonResume` and `fromRendercvYaml` against sample fixtures → expected `CvData`; **export→import round-trip identity** (`fromNativeJson(toExportJson(data))` deep-equals `CvDataSchema.parse(data)`).
- **`apps/web`** (feature logic; UI optional)
  - Format detection (`detect(filename, text)`), if extracted as a pure helper.
  - Add/delete custom section produces correct `{customSections, layout}` (test the `EditPage` handlers or extracted helpers).

## 9. Out of scope (explicitly deferred)

- **AI assistance (`AiModule`).** Considered this round and deferred. The intended design, kept here for the follow-up: a **server-side NestJS `AiModule`** using `@anthropic-ai/sdk` (key server-side only, never in the client bundle), exposing single-LLM-call routes — rewrite bullet, generate summary (both streamed via SSE), translate, and tailor-to-JD (structured output via `messages.parse`). Default model `claude-opus-4-8` with adaptive thinking; routes rate-limited and `max_tokens`-capped. It reads/writes the same `CvData` (including `customSections`), so building it after this work is clean.
- **Bilingual custom-section titles** (per-language EN/RU titles).
- **Template thumbnail gallery**, rich-text fields, version history — separate ideas from the earlier brainstorm list.
