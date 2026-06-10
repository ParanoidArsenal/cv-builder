# Acceptance — App reproduces the newcv template

Date: 2026-06-11

## What was verified

1. `npm run dev` runs both apps (NestJS server :3000, Vite web :5173).
2. DB seeded with the real EN and RU CVs (`prisma/seed.ts`).
3. Photo uploaded to a CV via the editor's upload+crop endpoint (circular).
4. Exported both CVs to PDF via `GET /api/cvs/:id/pdf` (Puppeteer → web `/print/:id`).
5. **Visual comparison:** the app's EN PDF was placed side-by-side with the original
   `~/work/cv/Arsenii_Baskakov_EN_newcv.pdf`. They match: cream sidebar, circular photo,
   tan accents, contact icons (incl. Telegram), Skills list, Languages, name/headline,
   Experience + Education with justified body. The RU PDF renders correct Cyrillic and
   localized section labels (Навыки / Опыт работы / Образование).

## Result

PASS. The builder produces a CV in the same template as `newcv.pdf`, in both EN and RU,
with real selectable text and an editable circular photo. Preview and exported PDF are
produced by the same `<CvTemplate>` component (single source of truth).

## How to run

```bash
cd cv-builder
npm install
npm -w @cv/server exec prisma db push   # creates SQLite db
npm -w @cv/server run db:seed           # loads the EN + RU sample CVs
npm run dev                             # web :5173, server :3000
```
Open http://localhost:5173 → edit a CV → "Export PDF".
```

## Tests

`npm test` → 9 passing (types 3, server 5, web 1). All workspaces build clean.
