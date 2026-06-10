# CV Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local, single-user React + NestJS app to create, edit, and export CVs in the `newcv.pdf` template (cream sidebar, circular photo, tan accents, justified body), RU/EN.

**Architecture:** npm-workspaces monorepo. `packages/types` holds a zod schema (single source of truth for a CV). `apps/server` (NestJS + Prisma + SQLite) does CRUD, photo upload, and PDF export via a singleton Puppeteer that prints the web `/print/:id` route. `apps/web` (React + Vite) is a split editor (form + live `<CvTemplate>` preview) reusing the exact same template component for preview and print.

**Tech Stack:** TypeScript, npm workspaces; NestJS, Prisma, SQLite, Puppeteer, zod; React 18, Vite, react-hook-form, TanStack Query, react-easy-crop, Vitest.

**Reference artifacts (already exist on disk — read them):**
- Template HTML/CSS to port: `/home/user/work/cv/en-version/cv_en.html` (the `<style>` block + markup).
- Content seeds: `/home/user/work/cv/en-version/build.py` (EN content) and `/home/user/work/cv/source/Баскаков_Арсений_CV.md` (RU content).
- Target PDFs for the acceptance check: `/home/user/work/cv/Arsenii_Baskakov_EN_newcv.pdf`, `/home/user/work/cv/newcv.pdf`.

**Conventions:** TDD (red → green → commit). Commit after every task. Run commands from repo root `/home/user/work/cv-builder` unless stated. Node 20+.

---

## Task 1: Monorepo scaffold

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `.gitignore`, `.nvmrc`, `README.md`

- [ ] **Step 1: Root `package.json` with workspaces**

```json
{
  "name": "cv-builder",
  "private": true,
  "workspaces": ["packages/*", "apps/*"],
  "scripts": {
    "dev": "npm-run-all -p dev:server dev:web",
    "dev:server": "npm -w @cv/server run dev",
    "dev:web": "npm -w @cv/web run dev",
    "build": "npm -w @cv/types run build && npm -w @cv/server run build && npm -w @cv/web run build",
    "test": "npm -w @cv/types test && npm -w @cv/server test && npm -w @cv/web test"
  },
  "devDependencies": { "npm-run-all": "^4.1.5", "typescript": "^5.5.0" }
}
```

- [ ] **Step 2: `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022", "module": "ESNext", "moduleResolution": "Bundler",
    "strict": true, "esModuleInterop": true, "skipLibCheck": true,
    "declaration": true, "resolveJsonModule": true, "forceConsistentCasingInFileNames": true
  }
}
```

- [ ] **Step 3: `.gitignore`**

```
node_modules/
dist/
apps/server/data/*.db
apps/server/uploads/
*.log
.DS_Store
```

- [ ] **Step 4: `.nvmrc`** → `20` ; **`README.md`** → one paragraph: "Local CV builder. `npm install` then `npm run dev` (web :5173, server :3000). See docs/superpowers/specs."

- [ ] **Step 5: Install root + commit**

Run: `npm install`
Expected: creates root `node_modules`, no errors.
```bash
git add -A && git commit -m "chore: monorepo scaffold"
```

---

## Task 2: Shared types — `packages/types`

**Files:**
- Create: `packages/types/package.json`, `packages/types/tsconfig.json`, `packages/types/src/cv.ts`, `packages/types/src/labels.ts`, `packages/types/src/index.ts`, `packages/types/src/cv.test.ts`, `packages/types/vitest.config.ts`

- [ ] **Step 1: `packages/types/package.json`**

```json
{
  "name": "@cv/types", "version": "0.0.0", "type": "module",
  "main": "src/index.ts", "types": "src/index.ts",
  "scripts": { "build": "tsc -p tsconfig.json", "test": "vitest run" },
  "dependencies": { "zod": "^3.23.0" },
  "devDependencies": { "vitest": "^2.0.0" }
}
```
`tsconfig.json`: `{ "extends": "../../tsconfig.base.json", "compilerOptions": { "outDir": "dist", "rootDir": "src" }, "include": ["src"] }`
`vitest.config.ts`: `import {defineConfig} from 'vitest/config'; export default defineConfig({test:{environment:'node'}});`

- [ ] **Step 2: Write failing test `src/cv.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { CvDataSchema, blankCvData } from './cv';

describe('CvDataSchema', () => {
  it('accepts a blank CV', () => {
    expect(CvDataSchema.safeParse(blankCvData()).success).toBe(true);
  });
  it('rejects missing profile.name', () => {
    const bad = blankCvData() as any; delete bad.profile.name;
    expect(CvDataSchema.safeParse(bad).success).toBe(false);
  });
  it('validates an experience entry with bullets', () => {
    const d = blankCvData();
    d.experience.push({ title:'Dev', organization:'X', location:'SPb', startDate:'2021', endDate:'Present', bullets:['a'] });
    expect(CvDataSchema.safeParse(d).success).toBe(true);
  });
});
```

- [ ] **Step 3: Run test, verify FAIL**

Run: `npm -w @cv/types test`
Expected: FAIL — `Cannot find module './cv'`.

- [ ] **Step 4: Implement `src/cv.ts`**

```ts
import { z } from 'zod';

export const EntrySchema = z.object({
  title: z.string(),
  organization: z.string(),
  location: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  intro: z.string().optional(),
  bullets: z.array(z.string()).default([]),
  stack: z.string().optional(),
});
export type Entry = z.infer<typeof EntrySchema>;

export const CvDataSchema = z.object({
  profile: z.object({
    name: z.string(),
    headline: z.string().default(''),
    location: z.string().default(''),
    phone: z.string().default(''),
    email: z.string().default(''),
    github: z.string().default(''),
    telegram: z.string().default(''),
  }),
  summary: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  languages: z.array(z.object({ name: z.string(), level: z.string() })).default([]),
  experience: z.array(EntrySchema).default([]),
  education: z.array(EntrySchema).default([]),
});
export type CvData = z.infer<typeof CvDataSchema>;

export const LanguageSchema = z.enum(['en', 'ru']);
export type Language = z.infer<typeof LanguageSchema>;

export function blankCvData(): CvData {
  return CvDataSchema.parse({ profile: { name: '' } });
}
```

- [ ] **Step 5: Implement `src/labels.ts`**

```ts
import type { Language } from './cv';
export const labels: Record<Language, { experience: string; education: string; skills: string; languages: string }> = {
  en: { experience: 'Experience', education: 'Education', skills: 'Skills', languages: 'Languages' },
  ru: { experience: 'Опыт работы', education: 'Образование', skills: 'Навыки', languages: 'Языки' },
};
```

- [ ] **Step 6: `src/index.ts`** → `export * from './cv'; export * from './labels';`

- [ ] **Step 7: Run test, verify PASS; commit**

Run: `npm -w @cv/types test`  → Expected: 3 passed.
```bash
git add -A && git commit -m "feat(types): CV zod schema, labels, blank factory"
```

---

## Task 3: Server scaffold + Prisma + SQLite

**Files:**
- Create: `apps/server/package.json`, `apps/server/tsconfig.json`, `apps/server/nest-cli.json`, `apps/server/.env`, `apps/server/prisma/schema.prisma`, `apps/server/src/main.ts`, `apps/server/src/app.module.ts`, `apps/server/src/prisma/prisma.service.ts`, `apps/server/src/prisma/prisma.module.ts`

- [ ] **Step 1: `apps/server/package.json`**

```json
{
  "name": "@cv/server", "version": "0.0.0",
  "scripts": {
    "dev": "nest start --watch", "build": "nest build", "start": "node dist/main.js",
    "test": "vitest run", "db:push": "prisma db push", "db:seed": "tsx prisma/seed.ts"
  },
  "dependencies": {
    "@cv/types": "*", "@nestjs/common": "^10", "@nestjs/core": "^10",
    "@nestjs/platform-express": "^10", "@prisma/client": "^5.18", "puppeteer": "^23",
    "reflect-metadata": "^0.2", "rxjs": "^7", "zod": "^3.23"
  },
  "devDependencies": {
    "@nestjs/cli": "^10", "@nestjs/schematics": "^10", "@types/express": "^4",
    "@types/node": "^20", "prisma": "^5.18", "tsx": "^4", "typescript": "^5.5", "vitest": "^2"
  }
}
```
`nest-cli.json`: `{ "collection": "@nestjs/schematics", "sourceRoot": "src" }`
`tsconfig.json`: `{ "extends": "../../tsconfig.base.json", "compilerOptions": { "module":"CommonJS","moduleResolution":"Node","emitDecoratorMetadata":true,"experimentalDecorators":true,"outDir":"dist" }, "include":["src","prisma"] }`
`.env`: `DATABASE_URL="file:./data/cv.db"`  and  `WEB_PRINT_BASE="http://localhost:5173"`

- [ ] **Step 2: `prisma/schema.prisma`**

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "sqlite"; url = env("DATABASE_URL") }

model Cv {
  id        String   @id @default(cuid())
  title     String
  language  String   @default("en")
  photoPath String?
  data      String   // JSON-serialized CvData
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```
(SQLite has no native JSON column; store `data` as a JSON string, parse/stringify in the service.)

- [ ] **Step 3: Generate client + create DB**

Run: `cd apps/server && npx prisma generate && npx prisma db push`
Expected: `data/cv.db` created; "Your database is now in sync".

- [ ] **Step 4: `src/prisma/prisma.service.ts` + `prisma.module.ts`**

```ts
// prisma.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() { await this.$connect(); }
}
```
```ts
// prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
@Global() @Module({ providers:[PrismaService], exports:[PrismaService] })
export class PrismaModule {}
```

- [ ] **Step 5: `src/app.module.ts` + `src/main.ts`**

```ts
// app.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { CvModule } from './cv/cv.module';
@Module({ imports: [PrismaModule, CvModule] })
export class AppModule {}
```
```ts
// main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: true });
  app.setGlobalPrefix('api');
  await app.listen(3000);
}
bootstrap();
```
(Note: `CvModule` is created in Task 4. Until then comment its import to compile, or do Step 5 import after Task 4.)

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(server): NestJS scaffold + Prisma SQLite"
```

---

## Task 4: CvService + CvModule CRUD (TDD)

**Files:**
- Create: `apps/server/src/cv/cv.service.ts`, `cv.controller.ts`, `cv.module.ts`, `cv.dto.ts`, `apps/server/src/cv/cv.service.test.ts`
- Modify: `apps/server/src/app.module.ts` (uncomment CvModule import)

- [ ] **Step 1: `cv.dto.ts` (zod-validated shapes)**

```ts
import { CvDataSchema, LanguageSchema } from '@cv/types';
import { z } from 'zod';
export const CreateCvSchema = z.object({
  title: z.string().min(1), language: LanguageSchema,
  data: CvDataSchema, photoPath: z.string().nullable().optional(),
});
export const UpdateCvSchema = CreateCvSchema.partial();
export type CreateCvDto = z.infer<typeof CreateCvSchema>;
export type UpdateCvDto = z.infer<typeof UpdateCvSchema>;
```

- [ ] **Step 2: Write failing test `cv.service.test.ts`**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { CvService } from './cv.service';
import { blankCvData } from '@cv/types';

// in-memory fake of the PrismaService methods CvService uses
function fakePrisma() {
  const rows = new Map<string, any>(); let n = 0;
  return { _rows: rows, cv: {
    create: async ({ data }: any) => { const id = 'id'+(++n); const row={ id, createdAt:new Date(), updatedAt:new Date(), ...data }; rows.set(id,row); return row; },
    findMany: async () => [...rows.values()],
    findUnique: async ({ where }: any) => rows.get(where.id) ?? null,
    update: async ({ where, data }: any) => { const r={...rows.get(where.id),...data,updatedAt:new Date()}; rows.set(where.id,r); return r; },
    delete: async ({ where }: any) => { rows.delete(where.id); },
  }};
}

describe('CvService', () => {
  let svc: CvService; let prisma: any;
  beforeEach(() => { prisma = fakePrisma(); svc = new CvService(prisma); });

  it('creates and reads a CV (parsing data JSON)', async () => {
    const created = await svc.create({ title:'T', language:'en', data: blankCvData() });
    const got = await svc.findOne(created.id);
    expect(got!.title).toBe('T');
    expect(got!.data.profile).toBeDefined(); // parsed object, not string
  });

  it('updates data', async () => {
    const c = await svc.create({ title:'T', language:'en', data: blankCvData() });
    const d = blankCvData(); d.profile.name = 'Arsenii';
    const up = await svc.update(c.id, { data: d });
    expect(up.data.profile.name).toBe('Arsenii');
  });

  it('throws NotFound for missing id', async () => {
    await expect(svc.findOneOrThrow('nope')).rejects.toThrow();
  });
});
```

- [ ] **Step 3: Run test, verify FAIL** — Run: `npm -w @cv/server test` → Expected: FAIL (`./cv.service` missing).

- [ ] **Step 4: Implement `cv.service.ts`**

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CvData } from '@cv/types';
import { CreateCvDto, UpdateCvDto } from './cv.dto';

function serialize(row: any) { return { ...row, data: JSON.parse(row.data) as CvData }; }

@Injectable()
export class CvService {
  constructor(private prisma: PrismaService) {}
  async list() {
    const rows = await this.prisma.cv.findMany();
    return rows.map((r: any) => ({ id:r.id, title:r.title, language:r.language, photoPath:r.photoPath, updatedAt:r.updatedAt }));
  }
  async create(dto: CreateCvDto) {
    const row = await this.prisma.cv.create({ data: { title:dto.title, language:dto.language, photoPath:dto.photoPath ?? null, data: JSON.stringify(dto.data) } });
    return serialize(row);
  }
  async findOne(id: string) { const r = await this.prisma.cv.findUnique({ where:{ id } }); return r ? serialize(r) : null; }
  async findOneOrThrow(id: string) { const r = await this.findOne(id); if (!r) throw new NotFoundException('CV not found'); return r; }
  async update(id: string, dto: UpdateCvDto) {
    await this.findOneOrThrow(id);
    const data: any = { ...dto }; if (dto.data) data.data = JSON.stringify(dto.data);
    const row = await this.prisma.cv.update({ where:{ id }, data });
    return serialize(row);
  }
  async remove(id: string) { await this.findOneOrThrow(id); await this.prisma.cv.delete({ where:{ id } }); }
}
```

- [ ] **Step 5: Run test, verify PASS** — Run: `npm -w @cv/server test` → Expected: 3 passed.

- [ ] **Step 6: Implement controller + module + zod pipe**

```ts
// cv.controller.ts
import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CvService } from './cv.service';
import { CreateCvSchema, UpdateCvSchema } from './cv.dto';
@Controller('cvs')
export class CvController {
  constructor(private svc: CvService) {}
  @Get() list() { return this.svc.list(); }
  @Post() create(@Body() body: unknown) { return this.svc.create(CreateCvSchema.parse(body)); }
  @Get(':id') get(@Param('id') id: string) { return this.svc.findOneOrThrow(id); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: unknown) { return this.svc.update(id, UpdateCvSchema.parse(body)); }
  @Delete(':id') remove(@Param('id') id: string) { return this.svc.remove(id); }
}
```
```ts
// cv.module.ts
import { Module } from '@nestjs/common';
import { CvService } from './cv.service';
import { CvController } from './cv.controller';
@Module({ providers:[CvService], controllers:[CvController], exports:[CvService] })
export class CvModule {}
```
Uncomment `CvModule` import in `app.module.ts`.

- [ ] **Step 7: Smoke-run server, then commit**

Run: `npm -w @cv/server run dev` (Ctrl-C after "Nest application successfully started"). Verify no boot errors.
```bash
git add -A && git commit -m "feat(server): CV CRUD service, controller, zod validation"
```

---

## Task 5: Duplicate endpoint (TDD)

**Files:** Modify `cv.service.ts`, `cv.controller.ts`; Modify `cv.service.test.ts`

- [ ] **Step 1: Add failing test (append to `cv.service.test.ts`)**

```ts
it('duplicates a CV and can switch language', async () => {
  const c = await svc.create({ title:'CV', language:'en', data: blankCvData() });
  const dup = await svc.duplicate(c.id, 'ru');
  expect(dup.id).not.toBe(c.id);
  expect(dup.language).toBe('ru');
  expect(dup.title).toContain('copy');
});
```

- [ ] **Step 2: Run, verify FAIL** — `npm -w @cv/server test` → FAIL (`svc.duplicate` not a function).

- [ ] **Step 3: Implement `duplicate` in `cv.service.ts`**

```ts
import { Language } from '@cv/types';
// ...inside CvService:
async duplicate(id: string, language?: Language) {
  const src = await this.findOneOrThrow(id);
  return this.create({ title: `${src.title} (copy)`, language: language ?? (src.language as Language), data: src.data, photoPath: src.photoPath });
}
```

- [ ] **Step 4: Run, verify PASS** — `npm -w @cv/server test` → 4 passed.

- [ ] **Step 5: Add controller route**

```ts
// in cv.controller.ts
import { Query } from '@nestjs/common';
@Post(':id/duplicate') duplicate(@Param('id') id: string, @Query('language') language?: 'en'|'ru') { return this.svc.duplicate(id, language); }
```

- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat(server): duplicate CV with optional language switch"`

---

## Task 6: Photo upload module

**Files:** Create `apps/server/src/photo/photo.module.ts`, `photo.controller.ts`; Modify `app.module.ts`, `main.ts`

- [ ] **Step 1: Serve uploads statically (`main.ts`)**

Add before `listen`:
```ts
import { join } from 'path';
import * as express from 'express';
app.use('/uploads', express.static(join(process.cwd(), 'uploads')));
```

- [ ] **Step 2: `photo.controller.ts`** (multer disk storage)

```ts
import { Controller, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { CvService } from '../cv/cv.service';

@Controller('cvs')
export class PhotoController {
  constructor(private svc: CvService) {}
  @Post(':id/photo')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (_req, file, cb) => cb(null, `${Date.now()}${extname(file.originalname) || '.jpg'}`),
    }),
  }))
  async upload(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    const photoPath = `/uploads/${file.filename}`;
    await this.svc.update(id, { photoPath });
    return { photoPath };
  }
}
```

- [ ] **Step 3: `photo.module.ts`** and register in `app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { PhotoController } from './photo.controller';
import { CvModule } from '../cv/cv.module';
@Module({ imports:[CvModule], controllers:[PhotoController] })
export class PhotoModule {}
```
Add `PhotoModule` to `app.module.ts` imports.

- [ ] **Step 4: Manual verify + commit**

Run server; `curl -F file=@/home/user/work/cv/source/photo_crop.jpg http://localhost:3000/api/cvs/<id>/photo` (use a real id after seeding, or skip until Task 8). Expected JSON `{ "photoPath": "/uploads/...jpg" }`.
```bash
git add -A && git commit -m "feat(server): photo upload + static serving"
```

---

## Task 7: PrinterService (Puppeteer) + PDF endpoint

**Files:** Create `apps/server/src/pdf/printer.service.ts`, `pdf.controller.ts`, `pdf.module.ts`; Modify `app.module.ts`; Create `apps/server/src/pdf/printer.service.test.ts`

- [ ] **Step 1: `printer.service.ts` (singleton browser)**

```ts
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import puppeteer, { Browser } from 'puppeteer';

@Injectable()
export class PrinterService implements OnModuleDestroy {
  private browser?: Browser;
  private async getBrowser() {
    if (!this.browser) this.browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    return this.browser;
  }
  async renderCvPdf(id: string): Promise<Buffer> {
    const base = process.env.WEB_PRINT_BASE ?? 'http://localhost:5173';
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    try {
      await page.goto(`${base}/print/${id}`, { waitUntil: 'networkidle0', timeout: 30000 });
      await page.evaluateHandle('document.fonts.ready');
      return Buffer.from(await page.pdf({ format: 'A4', printBackground: true, margin: { top:'0', right:'0', bottom:'0', left:'0' } }));
    } finally { await page.close(); }
  }
  async onModuleDestroy() { await this.browser?.close(); }
}
```

- [ ] **Step 2: Failing smoke test `printer.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { PrinterService } from './printer.service';

describe('PrinterService', () => {
  it('produces a non-empty PDF buffer for a data: URL page', async () => {
    const svc = new PrinterService();
    // monkeypatch base to a data URL via a subclass-free override:
    (svc as any).renderCvPdf = PrinterService.prototype.renderCvPdf.bind(svc);
    process.env.WEB_PRINT_BASE = 'data:text/html,<h1>hi</h1>#'; // goto data url + /print/x ignored by hash
    // simpler: call the browser directly through a tiny helper
    const buf = await (svc as any).getBrowser().then(async (b: any) => {
      const p = await b.newPage(); await p.setContent('<h1 style="background:#eee">hello</h1>');
      const out = Buffer.from(await p.pdf({ format:'A4', printBackground:true })); await p.close(); return out;
    });
    await (svc as any).onModuleDestroy();
    expect(buf.length).toBeGreaterThan(1000);
  }, 60000);
});
```

- [ ] **Step 3: Run, verify FAIL then PASS**

Run: `npm -w @cv/server test` — first run fails (no `printer.service`); after Step 1 file exists it should PASS. Expected: 1 passed (Puppeteer launches headless).
(If Puppeteer can't find Chrome, set `PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome` in `.env` and pass `executablePath` from env in `puppeteer.launch`.)

- [ ] **Step 4: `pdf.controller.ts` + `pdf.module.ts`**

```ts
// pdf.controller.ts
import { Controller, Get, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import { PrinterService } from './printer.service';
@Controller('cvs')
export class PdfController {
  constructor(private printer: PrinterService) {}
  @Get(':id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response) {
    const buf = await this.printer.renderCvPdf(id);
    res.set({ 'Content-Type':'application/pdf', 'Content-Disposition':`inline; filename="cv-${id}.pdf"` }).send(buf);
  }
}
```
```ts
// pdf.module.ts
import { Module } from '@nestjs/common';
import { PrinterService } from './printer.service';
import { PdfController } from './pdf.controller';
@Module({ providers:[PrinterService], controllers:[PdfController] })
export class PdfModule {}
```
Add `PdfModule` to `app.module.ts`.

- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat(server): Puppeteer PDF export of /print/:id"`

---

## Task 8: Seed real CV content (RU + EN)

**Files:** Create `apps/server/prisma/seed.ts`, `apps/server/prisma/seed-data.ts`

- [ ] **Step 1: `seed-data.ts`** — transcribe content from the reference artifacts.

Read `/home/user/work/cv/en-version/build.py` (EN strings) and `/home/user/work/cv/source/Баскаков_Арсений_CV.md` (RU strings). Export two `CvData` objects: `enCv` and `ruCv`, each populated with `profile` (name "Arsenii Baskakov"/"Арсений Баскаков", headline "Senior Frontend Engineer", location, phone "+7 931 542 55 30", email baskakovarsenii@gmail.com, github ParanoidArsenal, telegram @Paranoid_Arsenal), `summary` (2 paragraphs), `skills` (the flat sidebar list), `languages` ([{Russian/Русский, Native/родной},{English/Английский, B2}]), `experience` (JustAI, EmphaSoft, Evrasem entries with intro+bullets+stack and dates), `education` (the `"Nanotechnology…"/"Нанотехнологии…"` master entry). Types come from `@cv/types`.

```ts
import { CvData } from '@cv/types';
export const enCv: CvData = { /* full EN content (see build.py) */ } as CvData;
export const ruCv: CvData = { /* full RU content (see cv.md) */ } as CvData;
```
(The implementing agent fills these objects verbatim from the two source files — every bullet, the stack lines, dates. No abbreviations.)

- [ ] **Step 2: `seed.ts`**

```ts
import { PrismaClient } from '@prisma/client';
import { enCv, ruCv } from './seed-data';
const db = new PrismaClient();
async function main() {
  await db.cv.create({ data: { title: 'CV — EN', language: 'en', data: JSON.stringify(enCv) } });
  await db.cv.create({ data: { title: 'CV — RU', language: 'ru', data: JSON.stringify(ruCv) } });
}
main().finally(() => db.$disconnect());
```

- [ ] **Step 3: Run seed, verify**

Run: `cd apps/server && npx prisma db push && npm run db:seed`
Then: `curl -s http://localhost:3000/api/cvs` (server running) → Expected: JSON array with two CVs (en, ru).

- [ ] **Step 4: Commit** — `git add -A && git commit -m "feat(server): seed real EN/RU CV content"`

---

## Task 9: Web scaffold + API client

**Files:** Create `apps/web/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/api.ts`, `src/queryClient.ts`

- [ ] **Step 1: `package.json`**

```json
{
  "name": "@cv/web", "version": "0.0.0", "type": "module",
  "scripts": { "dev": "vite --port 5173", "build": "vite build", "test": "vitest run" },
  "dependencies": {
    "@cv/types": "*", "@tanstack/react-query": "^5", "react": "^18", "react-dom": "^18",
    "react-easy-crop": "^5", "react-hook-form": "^7", "react-router-dom": "^6"
  },
  "devDependencies": {
    "@testing-library/react": "^16", "@types/react": "^18", "@types/react-dom": "^18",
    "@vitejs/plugin-react": "^4", "jsdom": "^25", "typescript": "^5.5", "vite": "^5", "vitest": "^2"
  }
}
```
`vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins:[react()], server:{ proxy:{ '/api':'http://localhost:3000', '/uploads':'http://localhost:3000' } }, test:{ environment:'jsdom' } });
```
`tsconfig.json`: extends base, `"jsx":"react-jsx"`, `"moduleResolution":"Bundler"`, include `src`.
`index.html`: standard Vite root with `<div id="root">` + `src/main.tsx`.

- [ ] **Step 2: `src/api.ts`**

```ts
import type { CvData, Language } from '@cv/types';
export type CvSummary = { id:string; title:string; language:Language; photoPath:string|null; updatedAt:string };
export type Cv = CvSummary & { data: CvData };
const J = (r:Response) => { if(!r.ok) throw new Error(r.statusText); return r.json(); };
export const api = {
  list: (): Promise<CvSummary[]> => fetch('/api/cvs').then(J),
  get: (id:string): Promise<Cv> => fetch(`/api/cvs/${id}`).then(J),
  create: (b:Partial<Cv>) => fetch('/api/cvs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(J),
  update: (id:string,b:Partial<Cv>) => fetch(`/api/cvs/${id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(J),
  remove: (id:string) => fetch(`/api/cvs/${id}`,{method:'DELETE'}),
  duplicate: (id:string,language?:Language) => fetch(`/api/cvs/${id}/duplicate${language?`?language=${language}`:''}`,{method:'POST'}).then(J),
  uploadPhoto: (id:string, blob:Blob) => { const fd=new FormData(); fd.append('file',blob,'photo.jpg'); return fetch(`/api/cvs/${id}/photo`,{method:'POST',body:fd}).then(J); },
  pdfUrl: (id:string) => `/api/cvs/${id}/pdf`,
};
```

- [ ] **Step 3: `queryClient.ts`, `main.tsx`, `App.tsx`** — set up `QueryClientProvider` + `react-router` with routes `/`, `/edit/:id`, `/print/:id` (components added in later tasks; stub them as `<div/>` for now so it compiles).

- [ ] **Step 4: Boot + commit** — Run `npm -w @cv/web run dev`, open `http://localhost:5173`, see blank app, no console errors. `git add -A && git commit -m "feat(web): Vite React scaffold + API client + router"`

---

## Task 10: `<CvTemplate>` component + CSS (the design)

**Files:** Create `apps/web/src/template/CvTemplate.tsx`, `CvTemplate.module.css`, `icons.tsx`, `apps/web/src/template/CvTemplate.test.tsx`

- [ ] **Step 1: Port CSS** — copy the entire `<style>` block from `/home/user/work/cv/en-version/cv_en.html` into `CvTemplate.module.css`, converting selectors to module classes (`.wrap`, `.sidebar`, `.main`, `.photo`, `.crow`, `.sbh`, `.skill`, `.name`, `.headline`, `.summary`, `.section`, `.entry`, `.ehead`, `.etitle`, `.edate`, `.esub`, `.eintro`, `.bullets`, `.stack`). Keep colors: cream `#EFEAE2`, tan `#BFAC8C`, dark `#1a1a1a`, body `#2b2b2b`, date `#6c6c6c`. Keep `@page { size:A4; margin:0 }` in `/print` global CSS (Task 11), not the module.

- [ ] **Step 2: `icons.tsx`** — copy the 5 inline SVGs (location, phone, mail, github, telegram) from `build.py`'s `IC` dict as React components returning the same `<svg>` markup (stroke=`#BFAC8C`).

- [ ] **Step 3: Write failing test `CvTemplate.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { CvTemplate } from './CvTemplate';
import { blankCvData } from '@cv/types';

it('renders name, headline, section labels (EN)', () => {
  const data = blankCvData();
  data.profile.name = 'Arsenii Baskakov'; data.profile.headline = 'Senior Frontend Engineer';
  data.experience.push({ title:'Dev', organization:'JustAI', location:'SPb', startDate:'2021', endDate:'Present', bullets:['Built things'] });
  render(<CvTemplate language="en" data={data} photoUrl={null} />);
  expect(screen.getByText('Arsenii Baskakov')).toBeTruthy();
  expect(screen.getByText('Experience')).toBeTruthy();
  expect(screen.getByText('Built things')).toBeTruthy();
});
```
(Add `import '@testing-library/jest-dom'` only if installed; otherwise use truthy assertions as above.)

- [ ] **Step 4: Run, verify FAIL** — `npm -w @cv/web test` → FAIL (no `CvTemplate`).

- [ ] **Step 5: Implement `CvTemplate.tsx`**

```tsx
import styles from './CvTemplate.module.css';
import { labels, type CvData, type Language } from '@cv/types';
import { Loc, Phone, Mail, Github, Telegram } from './icons';

export function CvTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const L = labels[language];
  const p = data.profile;
  return (
    <div className={styles.wrap}>
      <aside className={styles.sidebar}>
        {photoUrl && <img className={styles.photo} src={photoUrl} alt="" />}
        <div>
          {p.location && <div className={styles.crow}><Loc/><span>{p.location}</span></div>}
          {p.phone && <div className={styles.crow}><Phone/><span>{p.phone}</span></div>}
          {p.email && <div className={styles.crow}><Mail/><a href={`mailto:${p.email}`}>{p.email}</a></div>}
          {p.github && <div className={styles.crow}><Github/><a href={`https://github.com/${p.github}`}>GitHub {p.github}</a></div>}
          {p.telegram && <div className={styles.crow}><Telegram/><a href={`https://t.me/${p.telegram.replace('@','')}`}>{p.telegram}</a></div>}
        </div>
        <div className={styles.sbh}>{L.skills}</div>
        {data.skills.map((s,i) => <div key={i} className={styles.skill}>{s}</div>)}
        <div className={styles.sbh}>{L.languages}</div>
        {data.languages.map((l,i) => <div key={i} className={styles.lang}><b>{l.name}</b> — {l.level}</div>)}
      </aside>
      <main className={styles.main}>
        <div className={styles.name}>{p.name}</div>
        <div className={styles.headline}>{p.headline}</div>
        {data.summary.map((s,i) => <div key={i} className={styles.summary}>{s}</div>)}
        <Section label={L.experience} entries={data.experience} />
        <Section label={L.education} entries={data.education} />
      </main>
    </div>
  );
}

function Section({ label, entries }: { label: string; entries: CvData['experience'] }) {
  if (!entries.length) return null;
  return (<>
    <div className={styles.section}>{label}</div>
    {entries.map((e,i) => (
      <div key={i} className={styles.entry}>
        <div className={styles.ehead}>
          <div className={styles.etitle}>{e.title}</div>
          <div className={styles.edate}>{e.startDate}<br/>{e.endDate}</div>
        </div>
        <div className={styles.esub}>{e.organization}{e.location?`, ${e.location}`:''}</div>
        {e.intro && <div className={styles.eintro}>{e.intro}</div>}
        {e.bullets.length>0 && <ul className={styles.bullets}>{e.bullets.map((b,j)=><li key={j}>{b}</li>)}</ul>}
        {e.stack && <div className={styles.stack}><b>Stack:</b> {e.stack}</div>}
      </div>
    ))}
  </>);
}
```

- [ ] **Step 6: Run, verify PASS; commit** — `npm -w @cv/web test` → passes. `git add -A && git commit -m "feat(web): CvTemplate component + ported design CSS"`

---

## Task 11: `/print/:id` route

**Files:** Create `apps/web/src/pages/PrintPage.tsx`, `apps/web/src/print.css`; Modify `App.tsx`, `main.tsx`

- [ ] **Step 1: `PrintPage.tsx`**

```tsx
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { CvTemplate } from '../template/CvTemplate';
import '../print.css';

export function PrintPage() {
  const { id } = useParams();
  const { data } = useQuery({ queryKey:['cv',id], queryFn:()=>api.get(id!) });
  if (!data) return null;
  return <CvTemplate data={data.data} language={data.language} photoUrl={data.photoPath} />;
}
```

- [ ] **Step 2: `print.css`** — `@page { size:A4; margin:0 } html,body{ margin:0 } #root{}` and ensure no app chrome.

- [ ] **Step 3: Route it** — in `App.tsx` add `<Route path="/print/:id" element={<PrintPage/>} />`. Verify `http://localhost:5173/print/<seeded-id>` renders the CV full-page.

- [ ] **Step 4: End-to-end PDF check + commit**

With server + web running: open `http://localhost:3000/api/cvs/<id>/pdf` → a PDF renders. Commit: `git add -A && git commit -m "feat(web): /print route for PDF rendering"`

---

## Task 12: CV list page (`/`)

**Files:** Create `apps/web/src/pages/ListPage.tsx`; Modify `App.tsx`

- [ ] **Step 1: `ListPage.tsx`** — `useQuery(api.list)`; render cards with title/language/updatedAt; buttons: Edit (`navigate('/edit/'+id)`), Duplicate (`api.duplicate` then invalidate), Delete (confirm → `api.remove` → invalidate), New (`api.create` blank → navigate to editor), Export PDF (`window.open(api.pdfUrl(id))`). Use `useMutation` + `queryClient.invalidateQueries(['cvs'])`.

- [ ] **Step 2: Route `/` → `<ListPage/>`; verify list shows the two seeded CVs; commit**

`git add -A && git commit -m "feat(web): CV list page with CRUD actions"`

---

## Task 13: Editor page (`/edit/:id`) + autosave

**Files:** Create `apps/web/src/pages/EditPage.tsx`, `apps/web/src/editor/*` (ProfileForm, SummaryForm, ListForm for skills, LanguagesForm, EntriesForm); Modify `App.tsx`

- [ ] **Step 1: `EditPage.tsx` shell** — `useForm<CvData>({ defaultValues: cv.data })`; left column renders the section forms, right column renders `<CvTemplate data={watch()} language={lang} photoUrl={cv.photoPath}/>`. Top bar: language `<select>` (PATCH on change), "Export PDF" button (`window.open(api.pdfUrl(id))`).

- [ ] **Step 2: Autosave** — `const values = watch();` debounce 600ms (`useEffect` + `setTimeout`) → `api.update(id, { data: values, language })`. Show a "Saved ✓ / Saving…" indicator.

- [ ] **Step 3: `EntriesForm`** — `useFieldArray` for `experience`/`education`: each entry has inputs for title, organization, location, startDate, endDate, intro (textarea), bullets (`useFieldArray` nested: add/remove/▲▼), stack. `ListForm` for skills (string array add/remove/▲▼). `LanguagesForm` for `{name,level}` rows.

- [ ] **Step 4: Verify editing updates the live preview and persists (reload keeps changes); commit**

`git add -A && git commit -m "feat(web): split editor with all sections + debounced autosave"`

---

## Task 14: `<PhotoField>` (upload + circular crop)

**Files:** Create `apps/web/src/editor/PhotoField.tsx`, `apps/web/src/editor/cropImage.ts`; Modify `ProfileForm`

- [ ] **Step 1: `cropImage.ts`** — helper that takes an image `src` + `react-easy-crop` `croppedAreaPixels` and returns a `Blob` (draw the crop region onto a canvas at e.g. 600×600, `canvas.toBlob`).

```ts
export async function getCroppedBlob(src: string, area: { x:number;y:number;width:number;height:number }): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((res,rej)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>res(i); i.onerror=rej; i.src=src; });
  const c = document.createElement('canvas'); c.width=600; c.height=600;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, 600, 600);
  return await new Promise<Blob>(r => c.toBlob(b=>r(b!), 'image/jpeg', 0.92)!);
}
```

- [ ] **Step 2: `PhotoField.tsx`** — file `<input type="file">` → object URL → `<Cropper image aspect={1} cropShape="round" ...>` (react-easy-crop) with zoom slider → "Save photo" → `getCroppedBlob` → `api.uploadPhoto(id, blob)` → on success refetch CV (preview shows new `photoPath`). Show current photo when not editing.

- [ ] **Step 3: Wire into `ProfileForm`; verify upload→crop→preview updates; commit**

`git add -A && git commit -m "feat(web): photo upload with circular crop/zoom"`

---

## Task 15: Final wiring + polish

**Files:** Modify `ListPage` (New uses a blank `CvData` from `@cv/types`'s `blankCvData()`), error/loading states, basic layout CSS for editor.

- [ ] **Step 1:** "New CV" creates `{ title:'Untitled', language:'en', data: blankCvData() }` then navigates to `/edit/:id`.
- [ ] **Step 2:** Loading + error states on list/editor (TanStack `isLoading`/`isError`).
- [ ] **Step 3:** Editor layout CSS (two columns, preview scrollable, sticky top bar).
- [ ] **Step 4: Commit** — `git add -A && git commit -m "feat(web): new-CV flow, loading/error states, editor layout"`

---

## Task 16: Acceptance — reproduce `newcv.pdf` and verify

**Files:** Create `docs/acceptance.md`

- [ ] **Step 1: Run full app** — `npm run dev` (server :3000 + web :5173). Run `npm -w @cv/server run db:seed` if DB empty.
- [ ] **Step 2: Verify the EN seed** matches the reference: open `/edit/<en-id>`, confirm all sections populated (profile incl. Telegram @Paranoid_Arsenal, summary, skills, JustAI/EmphaSoft/Evrasem experience with stacks, education `"Nanotechnology and Microsystem Engineering", Master`, languages).
- [ ] **Step 3: Export PDF** — from the list, Export PDF on the EN CV → save to `/tmp/app_en.pdf`. Repeat for RU → `/tmp/app_ru.pdf`.
- [ ] **Step 4: Compare** — render both to PNG (`pdftoppm -png -r 100 /tmp/app_en.pdf /tmp/cmp_en`) and visually compare against `/home/user/work/cv/Arsenii_Baskakov_EN_newcv.pdf` and `/home/user/work/cv/newcv.pdf`: same cream sidebar, circular photo, tan accents, section layout, justified body, Telegram line. Note any visual deltas in `docs/acceptance.md` and fix in the template CSS if needed.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "docs: acceptance check — app reproduces newcv template"`

---

## Definition of Done

- `npm run dev` runs both apps; `npm test` is green across all workspaces.
- Create / edit (all sections + photo crop) / duplicate (with language switch) / delete / export PDF all work locally.
- The EN and RU seeds render a PDF that visually matches `newcv.pdf` / `Arsenii_Baskakov_EN_newcv.pdf` (Task 16).
- Preview and exported PDF are produced by the same `<CvTemplate>` and look identical.
