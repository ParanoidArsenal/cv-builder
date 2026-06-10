# CV Builder — Design Spec

- **Date:** 2026-06-11
- **Status:** Approved (brainstorm complete) → next: implementation plan (`/plan`)
- **Author:** Arsenii Baskakov

## 1. Goal

A small, local full-stack app to **create, edit, and export CVs** that use the
`newcv.pdf` template (cream left sidebar, circular photo, tan accents, sections,
justified body). Personal tool — no auth. Inspired by reactive-resume (React +
NestJS) and open-resume.

The design template already exists as HTML/CSS at `~/work/cv/en-version/cv_en.html`
and will be ported into the app as a React component.

## 2. Key decisions (from brainstorm)

| Decision | Choice |
| --- | --- |
| Scope | **Personal, local, single-user, no auth** |
| Bilingual | **One language per CV** (`language: 'en' \| 'ru'`) + "Duplicate & switch language". Section labels follow the CV language. |
| Template→PDF | **Approach A**: one `<CvTemplate>` React component is the single source of truth; live preview uses it; PDF export = NestJS Puppeteer prints a hidden `/print/:id` route. |
| Photo | **Editable**: upload → circular crop/zoom (`react-easy-crop`) → stored server-side; replaceable anytime. |
| Templates | One template ships; `<CvTemplate>` is structured to be swappable later (YAGNI). |

## 3. Architecture

Lightweight monorepo (npm workspaces):

```
cv-builder/
├─ packages/types/      # shared CV zod schema + TS types + RU/EN label dictionary
└─ apps/
   ├─ server/           # NestJS + Prisma (SQLite) + Puppeteer
   └─ web/              # React 18 + Vite + TS (editor, <CvTemplate>, /print route)
```

**Stack**
- **web:** React 18, Vite, TypeScript, `react-hook-form` (editor), TanStack Query (API), CSS Modules for `<CvTemplate>` (ported from the existing design CSS), `react-easy-crop` (photo).
- **server:** NestJS, Prisma ORM, **SQLite** (`./data/cv.db`), **Puppeteer** for PDF.
- **shared (`packages/types`):** a **zod schema** = single source of truth for a CV's shape; used by web (form validation) and server (DTO validation). Also exports the `labels[language]` dictionary.

## 4. Data model

Stored as one row per CV with a JSON `data` blob (no over-normalization).

```ts
// Prisma
model Cv {
  id        String   @id @default(cuid())
  title     String                 // internal label, e.g. "CV — EN"
  language  String                 // 'en' | 'ru'
  photoPath String?                // path to cropped photo file
  data      Json                   // CvData (validated by zod)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

```ts
// packages/types (zod)
CvData = {
  profile:   { name, headline, location, phone, email, github, telegram }
  summary:   string[]                 // paragraphs
  skills:    string[]                 // sidebar flat list
  languages: { name: string; level: string }[]   // e.g. { "Russian", "Native" }
  experience: Entry[]
  education:  Entry[]
}
Entry = {
  title: string; organization: string; location: string;
  startDate: string; endDate: string;       // free text, e.g. "July 2021" / "Present"
  intro?: string; bullets: string[]; stack?: string;
}
```

`labels = { en: { experience:'Experience', education:'Education', skills:'Skills', languages:'Languages' }, ru: { experience:'Опыт работы', … } }`.

## 5. Backend (NestJS)

- **CvModule**
  - `GET  /api/cvs` — list (`id, title, language, updatedAt`)
  - `POST /api/cvs` — create (blank, or from a sample seed)
  - `GET  /api/cvs/:id`
  - `PATCH /api/cvs/:id` — update `data` / `title` / `language`
  - `DELETE /api/cvs/:id`
  - `POST /api/cvs/:id/duplicate?language=en|ru` — clone, optional language switch
- **PhotoModule**
  - `POST /api/cvs/:id/photo` — multipart upload of the **cropped** image → stores file under `server/uploads/`, sets `photoPath`
  - photos served back (static) for preview + print
- **PdfModule / PrinterService**
  - `GET /api/cvs/:id/pdf` — reused (singleton) Puppeteer browser opens the web `/print/:id` page, waits for fonts + image, `page.pdf({ format:'A4', printBackground:true, margin:0 })`, streams `application/pdf`.
  - Print target URL configurable via env (`WEB_PRINT_BASE`, default `http://localhost:5173`).
- **Validation:** a zod pipe validates `CvData` on create/update using `packages/types`.
- **PrismaService** lifecycle module; SQLite file under `server/data/`.

## 6. Frontend (React + Vite)

**Routes**
- `/` — CV list. Cards (title, language, updated) with: New, Edit, Duplicate, Delete, Export PDF.
- `/edit/:id` — split editor:
  - **Left:** `react-hook-form` sections — Profile, Summary, Skills, Languages, Experience, Education. Array sections support add / remove / reorder (up-down buttons in v1). `<PhotoField>` in Profile.
  - **Right:** live `<CvTemplate data={watched}>` preview.
  - **Top bar:** language toggle, Export PDF (downloads from `/api/cvs/:id/pdf`).
  - **Autosave:** debounced PATCH on change.
- `/print/:id` — bare full-page `<CvTemplate>` (fetches CV, no editor chrome). `@page { size:A4; margin:0 }`, `printBackground`. This is the Puppeteer target.

**Components**
- `<CvTemplate data labels>` — THE design (cream sidebar, circular photo, tan accents, justified body). Single source of truth for preview + print. CSS ported from `cv_en.html`.
- `<PhotoField>` — upload image → crop/zoom in a circular frame (`react-easy-crop`) → uploads cropped result to server, shows it in the template.
- Section editors (`ExperienceEditor`, `EducationEditor`, list editors for skills/languages).

## 7. PDF / print flow

```
web "Export PDF" → GET /api/cvs/:id/pdf
   → server PrinterService (singleton Puppeteer)
   → open WEB_PRINT_BASE/print/:id  (renders <CvTemplate> with API data)
   → wait for fonts + photo
   → page.pdf({format:'A4', printBackground:true, margin:0})
   → stream application/pdf back to the browser (download)
```
Template CSS owns A4 sizing, the cream sidebar background, and `text-align: justify`.

## 8. Seeding

A **"Create from sample"** action (and a `prisma/seed.ts`) pre-fills two CVs from
**real content** produced in prior work:
- **EN seed** — the English content from `~/work/cv/en-version/build.py`.
- **RU seed** — the Russian content (summary, JustAI/EmphaSoft/Evrasem entries,
  education `"Нанотехнологии и микросистемная техника", магистр`, skills, languages).

## 9. Definition of Done / Acceptance

1. Can create, edit (all sections + photo crop), duplicate (with language switch),
   delete, and export a CV to PDF locally.
2. **Fidelity check (explicit acceptance test):** seed the **EN sample**, export its
   PDF, and confirm it visually matches the existing `~/work/cv/Arsenii_Baskakov_EN_newcv.pdf`
   / `~/work/cv/newcv.pdf` template — same layout, cream sidebar, circular photo,
   tan accents, justified body, Telegram line. Do the same for the **RU sample**.
   This is the closing step of implementation: build the newcv CV in the app and
   compare the rendered PDF.
3. Preview and exported PDF are visually identical (same component).

## 10. Testing

- `packages/types`: zod schema unit tests (valid/invalid CvData).
- `server`: `CvService` CRUD + duplicate tests; `PrinterService` smoke test (returns a non-empty PDF for a seeded CV).
- `web`: light component tests — `<CvTemplate>` renders given data; `<PhotoField>` crop produces an output blob.

## 11. Out of scope (v1, YAGNI)

Auth / multi-user, multiple templates, share links, import from other formats,
undo history, editor-UI i18n (editor UI is English; only CV *content* + section
labels are RU/EN), drag-based reordering (up/down buttons suffice in v1).
