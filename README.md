# CV Builder

A small local app to create, edit, and export CVs in the "newcv" template
(cream sidebar, circular photo, configurable sections, font/spacing settings).
React + Vite (web) and NestJS + Prisma/SQLite (server), in an npm-workspaces +
Turborepo monorepo. PDFs are rendered by headless Chrome (Puppeteer) printing the
same React template used for the live preview.

## Prerequisites
- **Node 20+**
- **Google Chrome** installed (used for PDF export). The server reads
  `PUPPETEER_EXECUTABLE_PATH` from `apps/server/.env` (defaults to
  `/usr/bin/google-chrome`).

## Setup
```bash
cd cv-builder
npm install

# create the SQLite database and load the sample CVs (EN + RU):
npm -w @cv/server exec prisma db push
npm -w @cv/server run db:seed
```

## Run (development)
```bash
npm run dev        # Turborepo runs both apps:
                   #   web    → http://localhost:5173
                   #   server → http://localhost:3000  (API under /api)
```
Open **http://localhost:5173**. Pick a CV (or "New CV"), edit it, and click
**Export PDF**. Run just one side with `npm run dev:web` or `npm run dev:server`.

## Using the editor
- **Sections tab** — drag section cards to reorder, drag between **Main column** and
  **Sidebar**, hide (trash) / restore (Hidden area), edit a section (pencil → drawer),
  and change the photo (crop). Sections render in the assigned region of the template.
- **Design tab** — heading/body font, font size, line spacing, entry/section spacing,
  page margin, and per-section font/size overrides.

## Run with Docker
A `docker-compose.yml` runs the whole app (no local Node needed). The **server** image
bundles Chromium for PDF export; the **web** image is the built static site served by
nginx, proxying `/api` + `/uploads` to the server. SQLite DB and uploaded photos persist
in named volumes.
```bash
docker compose up --build            # first build installs Chromium (~150 MB, one-time)
# optional: load the sample CVs
docker compose exec server sh -c "cd /app/apps/server && npm run db:seed"
```
Open **http://localhost:8080**. Stop with `docker compose down` (add `-v` to also wipe the
DB/photo volumes).

## Build & test
```bash
npm run build      # turbo run build  (types → server → web)
npm run test       # turbo run test   (all workspaces; cached)
```

## How PDF export works
`GET /api/cvs/:id/pdf` → the server's `PrinterService` launches headless Chrome,
navigates to the web app's hidden `/print/:id` route (which renders `<CvTemplate>`),
and prints to A4 PDF (`preferCSSPageSize`, so the page margin comes from the CV's
design settings). Preview and PDF use the **same** component, so they match.

## Project structure
```
cv-builder/
├─ packages/types/   # shared zod schema: CvData, Design, Layout + resolvers
└─ apps/
   ├─ server/        # NestJS + Prisma (SQLite) + Puppeteer; CRUD, photo, PDF
   └─ web/           # React + Vite: editor (Mantine + @dnd-kit) + CvTemplate
docs/superpowers/    # design specs + implementation plans
```

## Notes
- Fonts (Inter, Roboto, Noto Sans/Serif, Liberation, DejaVu) are bundled under
  `apps/web/public/fonts` so the preview and PDF render identically (offline).
- Uploaded photos are stored under `apps/server/uploads/` (gitignored); the DB and
  `.turbo` cache are gitignored too.
