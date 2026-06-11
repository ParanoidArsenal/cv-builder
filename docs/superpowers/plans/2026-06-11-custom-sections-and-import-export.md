# Custom Sections + Import/Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add user-defined CV sections (presets + blank, in any column) and data import/export (native JSON + rendercv YAML + JSON Resume) to the cv-builder app.

**Architecture:** Additive — keep the seven built-in sections untouched; add a `customSections: CustomSection[]` array to `CvData`, addressed in the existing string-keyed layout via synthetic `custom:<id>` keys. `resolveLayout` and `renderSection` get small branches; all 9 templates render custom sections unchanged. Import/export adapters are pure functions in `@cv/types`.

**Tech Stack:** TypeScript, zod, React + Vite + Mantine + @dnd-kit (web), NestJS (server, unchanged), vitest. New dep: `yaml`.

**Spec:** `docs/superpowers/specs/2026-06-11-custom-sections-and-import-export-design.md`

**Branch:** `feat/custom-sections-import-export` (already created).

**Conventions to follow:**
- Tests colocated as `*.test.ts` next to source; `@cv/types` runs them via vitest (`npm -w @cv/types test`).
- Per repo CLAUDE.md: domain logic always tested; web UI tests optional — UI tasks verify via `npx tsc --noEmit -p apps/web/tsconfig.json` + manual run.
- No one-letter variables; name after the value (`section`, `entry`, `key`).
- Commit after each task.

---

### Task 1: `CustomSection` schema + `customSections` field

**Files:**
- Modify: `packages/types/src/cv.ts`
- Test: `packages/types/src/cv.test.ts` (append)

- [ ] **Step 1: Write the failing test** — append to `packages/types/src/cv.test.ts`:

```ts
import { CustomSectionSchema } from './cv';

describe('CustomSectionSchema', () => {
  it('fills empty shape arrays by default', () => {
    const s = CustomSectionSchema.parse({ id: 'a', title: 'Projects', shape: 'entries' });
    expect(s).toEqual({ id: 'a', title: 'Projects', shape: 'entries', entries: [], list: [], text: [] });
  });
  it('rejects an unknown shape', () => {
    expect(() => CustomSectionSchema.parse({ id: 'a', title: 'X', shape: 'grid' })).toThrow();
  });
});

describe('CvDataSchema customSections', () => {
  it('defaults customSections to []', () => {
    expect(blankCvData().customSections).toEqual([]);
  });
});
```

(If `blankCvData` is not already imported at the top of `cv.test.ts`, add `import { blankCvData } from './cv';`.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npm -w @cv/types test`
Expected: FAIL — `CustomSectionSchema` is not exported / `customSections` is undefined.

- [ ] **Step 3: Implement** — in `packages/types/src/cv.ts`, add after `EntrySchema`/`Entry` (around line 15):

```ts
export const CustomSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  shape: z.enum(['entries', 'list', 'text']),
  preset: z.string().optional(),
  entries: z.array(EntrySchema).default([]),
  list: z.array(z.string()).default([]),
  text: z.array(z.string()).default([]),
});
export type CustomSection = z.infer<typeof CustomSectionSchema>;
```

And add this field inside `CvDataSchema` (e.g. right after the `education` line):

```ts
  customSections: z.array(CustomSectionSchema).default([]),
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm -w @cv/types test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/types/src/cv.ts packages/types/src/cv.test.ts
git commit -m "feat(types): add CustomSection schema + customSections field"
```

---

### Task 2: `sections-meta.ts` — presets, key helpers, factory

**Files:**
- Create: `packages/types/src/sections-meta.ts`
- Create: `packages/types/src/sections-meta.test.ts`
- Modify: `packages/types/src/index.ts`

- [ ] **Step 1: Write the failing test** — create `packages/types/src/sections-meta.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { PRESETS, customKey, isCustomKey, parseCustomId, createCustomSection } from './sections-meta';

describe('section key helpers', () => {
  it('round-trips a custom key', () => {
    expect(customKey('abc')).toBe('custom:abc');
    expect(isCustomKey('custom:abc')).toBe(true);
    expect(isCustomKey('summary')).toBe(false);
    expect(parseCustomId('custom:abc')).toBe('abc');
    expect(parseCustomId('summary')).toBeNull();
  });
});

describe('createCustomSection', () => {
  it('uses the preset shape and default title', () => {
    const s = createCustomSection({ preset: 'courses', id: 'x' });
    expect(s).toEqual({ id: 'x', title: PRESETS.courses.defaultTitle, shape: 'courses' in PRESETS ? PRESETS.courses.shape : 'entries', preset: 'courses', entries: [], list: [], text: [] });
  });
  it('blank section defaults to entries shape with a fallback title', () => {
    const s = createCustomSection({ id: 'y' });
    expect(s.shape).toBe('entries');
    expect(s.preset).toBeUndefined();
    expect(s.title).toBe('New section');
  });
  it('blank section honors an explicit shape and title', () => {
    const s = createCustomSection({ id: 'z', shape: 'list', title: 'Hobbies' });
    expect(s.shape).toBe('list');
    expect(s.title).toBe('Hobbies');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm -w @cv/types test`
Expected: FAIL — module `./sections-meta` not found.

- [ ] **Step 3: Implement** — create `packages/types/src/sections-meta.ts`:

```ts
import type { CustomSection } from './cv';

export const PRESETS: Record<string, { shape: 'entries' | 'list' | 'text'; defaultTitle: string }> = {
  projects:       { shape: 'entries', defaultTitle: 'Projects' },
  certifications: { shape: 'entries', defaultTitle: 'Certifications' },
  awards:         { shape: 'entries', defaultTitle: 'Awards' },
  volunteering:   { shape: 'entries', defaultTitle: 'Volunteering' },
  publications:   { shape: 'entries', defaultTitle: 'Publications' },
  courses:        { shape: 'list',    defaultTitle: 'Courses' },
};

export const customKey = (id: string): string => `custom:${id}`;
export const isCustomKey = (key: string): boolean => key.startsWith('custom:');
export const parseCustomId = (key: string): string | null =>
  isCustomKey(key) ? key.slice('custom:'.length) : null;

export function createCustomSection(opts: {
  id: string;
  preset?: string;
  shape?: 'entries' | 'list' | 'text';
  title?: string;
}): CustomSection {
  const preset = opts.preset ? PRESETS[opts.preset] : undefined;
  return {
    id: opts.id,
    title: opts.title ?? preset?.defaultTitle ?? 'New section',
    shape: opts.shape ?? preset?.shape ?? 'entries',
    preset: opts.preset,
    entries: [],
    list: [],
    text: [],
  };
}
```

- [ ] **Step 4: Export it** — change `packages/types/src/index.ts` to add the new module:

```ts
export * from './cv'; export * from './labels'; export * from './design'; export * from './layout'; export * from './template'; export * from './sections-meta';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm -w @cv/types test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/types/src/sections-meta.ts packages/types/src/sections-meta.test.ts packages/types/src/index.ts
git commit -m "feat(types): add section presets, key helpers, createCustomSection"
```

---

### Task 3: `resolveLayout` accepts custom keys

**Files:**
- Modify: `packages/types/src/layout.ts`
- Test: `packages/types/src/layout.test.ts` (append)

- [ ] **Step 1: Write the failing test** — append to `packages/types/src/layout.test.ts`:

```ts
describe('resolveLayout with custom sections', () => {
  it('keeps a stored custom key and drops stale custom keys', () => {
    const d: any = blankCvData();
    d.customSections = [{ id: 'p1', title: 'Projects', shape: 'entries', entries: [], list: [], text: [] }];
    d.layout = { main: ['summary', 'custom:p1', 'custom:gone'], side: [], hidden: [] };
    const r = resolveLayout(d);
    expect(r.main).toContain('custom:p1');
    expect(r.main).not.toContain('custom:gone'); // section deleted → key pruned
  });
  it('appends a new custom section (absent from layout) to main', () => {
    const d: any = blankCvData();
    d.customSections = [{ id: 'p2', title: 'Awards', shape: 'entries', entries: [], list: [], text: [] }];
    d.layout = { main: ['summary'], side: [], hidden: [] };
    const r = resolveLayout(d);
    expect(r.main).toContain('custom:p2');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm -w @cv/types test`
Expected: FAIL — `custom:p1` is dropped (not in `MOVABLE_SECTIONS`).

- [ ] **Step 3: Implement** — rewrite the body of `resolveLayout` in `packages/types/src/layout.ts` (replace lines 16–36). It now (a) treats existing `custom:<id>` keys as valid, (b) appends new custom sections to `main`, (c) prunes stale custom keys:

```ts
export function resolveLayout(data: CvData): Layout {
  const stored: any = (data as any).layout ?? {};
  const base: Layout = {
    main: [...(stored.main ?? DEFAULT_LAYOUT.main)],
    side: [...(stored.side ?? DEFAULT_LAYOUT.side)],
    hidden: [...(stored.hidden ?? [])],
  };
  const customKeys = ((data as any).customSections ?? []).map((s: { id: string }) => `custom:${s.id}`);
  const valid = new Set<string>([...(MOVABLE_SECTIONS as readonly string[]), ...customKeys]);
  const seen = new Set<string>();
  const keep = (arr: string[]) => arr.filter(k => valid.has(k) && !seen.has(k) && (seen.add(k), true));
  base.main = keep(base.main);
  base.side = keep(base.side);
  base.hidden = keep(base.hidden);
  for (const k of MOVABLE_SECTIONS) {
    if (!seen.has(k)) {
      (DEFAULT_LAYOUT.main.includes(k) ? base.main : base.side).push(k);
      seen.add(k);
    }
  }
  for (const k of customKeys) {
    if (!seen.has(k)) { base.main.push(k); seen.add(k); }
  }
  return base;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm -w @cv/types test`
Expected: PASS (including the pre-existing "drops unknown keys" test — `bogus` is still dropped because it is neither a built-in nor a custom key).

- [ ] **Step 5: Commit**

```bash
git add packages/types/src/layout.ts packages/types/src/layout.test.ts
git commit -m "feat(types): resolveLayout supports custom:<id> keys"
```

---

### Task 4: `io.ts` — export + native JSON import + round-trip

**Files:**
- Create: `packages/types/src/io.ts`
- Create: `packages/types/src/io.test.ts`
- Modify: `packages/types/src/index.ts`
- Modify: `packages/types/package.json` (add `yaml` dep)

- [ ] **Step 1: Add the `yaml` dependency**

```bash
npm -w @cv/types install yaml@^2.4.0
```

Expected: `"yaml": "^2.4.0"` appears under `dependencies` in `packages/types/package.json`.

- [ ] **Step 2: Write the failing test** — create `packages/types/src/io.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { toExportJson, fromNativeJson, importAny } from './io';
import { CvDataSchema } from './cv';

const sample = CvDataSchema.parse({
  profile: { name: 'Ada Lovelace', email: 'ada@x.io' },
  summary: ['First programmer.'],
  skills: ['Math', 'Analytical Engine'],
  experience: [{ title: 'Analyst', organization: 'BabbageCo', bullets: ['Wrote Note G'] }],
  customSections: [{ id: 'proj', title: 'Projects', shape: 'entries', preset: 'projects',
    entries: [{ title: 'Engine notes', organization: '' }], list: [], text: [] }],
});

describe('native JSON round-trip', () => {
  it('export → import yields identical CvData', () => {
    expect(fromNativeJson(toExportJson(sample))).toEqual(sample);
  });
  it('importAny dispatches .json native by default', () => {
    expect(importAny('backup.json', toExportJson(sample))).toEqual(sample);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm -w @cv/types test`
Expected: FAIL — module `./io` not found.

- [ ] **Step 4: Implement** — create `packages/types/src/io.ts` with the native + dispatch functions (the two foreign adapters are filled in Tasks 5–6; reference them now so the module compiles):

```ts
import * as YAML from 'yaml';
import { CvDataSchema, EntrySchema, type CvData } from './cv';

const slug = (s: string): string =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';

export function toExportJson(data: CvData): string {
  return JSON.stringify(CvDataSchema.parse(data), null, 2);
}

export function fromNativeJson(text: string): CvData {
  return CvDataSchema.parse(JSON.parse(text));
}

export function fromJsonResume(obj: any): CvData {
  const basics = obj.basics ?? {};
  const profiles: any[] = basics.profiles ?? [];
  const usernameFor = (re: RegExp): string =>
    profiles.find((profile) => re.test(String(profile.network ?? '')))?.username ?? '';
  const location = basics.location
    ? [basics.location.city, basics.location.region].filter(Boolean).join(', ')
    : '';
  const entry = (title: string, organization: string, startDate = '', endDate = '', intro = '', bullets: string[] = []) =>
    EntrySchema.parse({ title, organization, startDate, endDate, intro, bullets });

  const experience = (obj.work ?? []).map((work: any) =>
    entry(work.position ?? '', work.name ?? work.company ?? '', work.startDate ?? '', work.endDate ?? '', work.summary ?? '', work.highlights ?? []));
  const education = (obj.education ?? []).map((edu: any) =>
    entry([edu.studyType, edu.area].filter(Boolean).join(', '), edu.institution ?? '', edu.startDate ?? '', edu.endDate ?? ''));
  const skills = (obj.skills ?? []).map((skill: any) => skill.name).filter(Boolean);
  const languages = (obj.languages ?? []).map((lang: any) => ({ name: lang.language ?? '', level: lang.fluency ?? '' }));
  const summary = basics.summary
    ? String(basics.summary).split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
    : [];

  const customSections: any[] = [];
  const addCustom = (preset: string, title: string, entries: any[]) => {
    if (entries.length) customSections.push({ id: slug(preset), title, shape: 'entries', preset, entries, list: [], text: [] });
  };
  addCustom('projects', 'Projects', (obj.projects ?? []).map((p: any) => entry(p.name ?? '', '', p.startDate ?? '', p.endDate ?? '', p.description ?? '', p.highlights ?? [])));
  addCustom('awards', 'Awards', (obj.awards ?? []).map((a: any) => entry(a.title ?? '', a.awarder ?? '', a.date ?? '', '', a.summary ?? '')));
  addCustom('certifications', 'Certifications', (obj.certificates ?? []).map((c: any) => entry(c.name ?? '', c.issuer ?? '', c.date ?? '')));
  addCustom('publications', 'Publications', (obj.publications ?? []).map((p: any) => entry(p.name ?? '', p.publisher ?? '', p.releaseDate ?? '', '', p.summary ?? '')));
  addCustom('volunteering', 'Volunteering', (obj.volunteer ?? []).map((v: any) => entry(v.position ?? '', v.organization ?? '', v.startDate ?? '', v.endDate ?? '', v.summary ?? '', v.highlights ?? [])));

  return CvDataSchema.parse({
    profile: {
      name: basics.name ?? '', headline: basics.label ?? '', location,
      phone: basics.phone ?? '', email: basics.email ?? '',
      github: usernameFor(/github/i), telegram: usernameFor(/telegram/i),
    },
    summary, skills, languages, experience, education, customSections,
  });
}

export function fromRendercvYaml(text: string): CvData {
  const doc = YAML.parse(text) ?? {};
  const cv = doc.cv ?? {};
  const networks: any[] = cv.social_networks ?? [];
  const usernameFor = (re: RegExp): string =>
    networks.find((network) => re.test(String(network.network ?? '')))?.username ?? '';
  const sections: Record<string, any> = cv.sections ?? {};

  const mapEntry = (raw: any) => {
    if (typeof raw === 'string') return EntrySchema.parse({ title: raw, organization: '' });
    return EntrySchema.parse({
      title: raw.position ?? raw.degree ?? raw.title ?? raw.name ?? '',
      organization: raw.company ?? raw.institution ?? raw.name ?? '',
      location: raw.location ?? '',
      startDate: raw.start_date ?? '',
      endDate: raw.end_date ?? '',
      intro: raw.summary ?? '',
      bullets: raw.highlights ?? [],
    });
  };

  let summary: string[] = [];
  let skills: string[] = [];
  let languages: { name: string; level: string }[] = [];
  let experience: any[] = [];
  let education: any[] = [];
  const customSections: any[] = [];

  for (const [name, raw] of Object.entries(sections)) {
    const entries = Array.isArray(raw) ? raw : [];
    const lower = name.toLowerCase();
    if (lower.includes('summary')) {
      summary = entries.map((e: any) => (typeof e === 'string' ? e : e.summary ?? '')).filter(Boolean);
    } else if (lower.includes('experience') || lower.includes('work')) {
      experience = entries.map(mapEntry);
    } else if (lower.includes('education')) {
      education = entries.map(mapEntry);
    } else if (lower.includes('skill')) {
      skills = entries.map((e: any) => (typeof e === 'string' ? e : e.label ? `${e.label}: ${e.details ?? ''}` : e.name ?? '')).filter(Boolean);
    } else if (lower.includes('language')) {
      languages = entries.map((e: any) => (typeof e === 'string' ? { name: e, level: '' } : { name: e.name ?? e.label ?? '', level: e.level ?? e.details ?? e.fluency ?? '' }));
    } else {
      customSections.push({ id: slug(name), title: name, shape: 'entries', entries: entries.map(mapEntry), list: [], text: [] });
    }
  }

  return CvDataSchema.parse({
    profile: {
      name: cv.name ?? '', headline: cv.label ?? '', location: cv.location ?? '',
      phone: cv.phone ?? '', email: cv.email ?? '',
      github: usernameFor(/github/i), telegram: usernameFor(/telegram/i),
    },
    summary, skills, languages, experience, education, customSections,
  });
}

export function importAny(filename: string, text: string): CvData {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return fromRendercvYaml(text);
  const obj = JSON.parse(text);
  if (obj && typeof obj === 'object' && 'basics' in obj) return fromJsonResume(obj);
  return fromNativeJson(text);
}
```

- [ ] **Step 5: Export it** — change `packages/types/src/index.ts` to add `./io`:

```ts
export * from './cv'; export * from './labels'; export * from './design'; export * from './layout'; export * from './template'; export * from './sections-meta'; export * from './io';
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm -w @cv/types test`
Expected: PASS (the round-trip + native dispatch tests).

- [ ] **Step 7: Commit**

```bash
git add packages/types/src/io.ts packages/types/src/io.test.ts packages/types/src/index.ts packages/types/package.json package-lock.json
git commit -m "feat(types): export + native JSON import + adapters scaffold (yaml dep)"
```

---

### Task 5: JSON Resume import — test the mapping

> The mapper was written in Task 4; this task locks its behavior with a fixture test.

**Files:**
- Test: `packages/types/src/io.test.ts` (append)

- [ ] **Step 1: Write the test** — append to `packages/types/src/io.test.ts`:

```ts
import { fromJsonResume } from './io';

describe('fromJsonResume', () => {
  const resume = {
    basics: {
      name: 'Grace Hopper', label: 'Computer Scientist', email: 'grace@navy.mil', phone: '555',
      location: { city: 'Arlington', region: 'VA' }, summary: 'Para one.\n\nPara two.',
      profiles: [{ network: 'GitHub', username: 'ghopper' }],
    },
    work: [{ name: 'US Navy', position: 'Rear Admiral', startDate: '1944', endDate: '1986', summary: 'COBOL', highlights: ['Compiler'] }],
    education: [{ institution: 'Yale', studyType: 'PhD', area: 'Mathematics', startDate: '1930', endDate: '1934' }],
    skills: [{ name: 'COBOL' }, { name: 'Compilers' }],
    languages: [{ language: 'English', fluency: 'Native' }],
    awards: [{ title: 'Medal of Tech', awarder: 'USA', date: '1991', summary: 'Honor' }],
  };

  it('maps basics, work, education, skills, languages', () => {
    const cv = fromJsonResume(resume);
    expect(cv.profile.name).toBe('Grace Hopper');
    expect(cv.profile.headline).toBe('Computer Scientist');
    expect(cv.profile.location).toBe('Arlington, VA');
    expect(cv.profile.github).toBe('ghopper');
    expect(cv.summary).toEqual(['Para one.', 'Para two.']);
    expect(cv.experience[0]).toMatchObject({ title: 'Rear Admiral', organization: 'US Navy', bullets: ['Compiler'] });
    expect(cv.education[0]).toMatchObject({ title: 'PhD, Mathematics', organization: 'Yale' });
    expect(cv.skills).toEqual(['COBOL', 'Compilers']);
    expect(cv.languages).toEqual([{ name: 'English', level: 'Native' }]);
  });

  it('maps awards into a custom section', () => {
    const cv = fromJsonResume(resume);
    const awards = cv.customSections.find((s) => s.preset === 'awards');
    expect(awards).toBeDefined();
    expect(awards!.shape).toBe('entries');
    expect(awards!.entries[0]).toMatchObject({ title: 'Medal of Tech', organization: 'USA' });
  });
});
```

- [ ] **Step 2: Run test**

Run: `npm -w @cv/types test`
Expected: PASS (mapper already implemented in Task 4). If any assertion fails, fix the mapping in `io.ts` to match, then re-run.

- [ ] **Step 3: Commit**

```bash
git add packages/types/src/io.test.ts
git commit -m "test(types): JSON Resume import mapping"
```

---

### Task 6: rendercv YAML import — test the mapping

**Files:**
- Test: `packages/types/src/io.test.ts` (append)

- [ ] **Step 1: Write the test** — append to `packages/types/src/io.test.ts`:

```ts
import { fromRendercvYaml } from './io';

describe('fromRendercvYaml', () => {
  const yaml = `
cv:
  name: Alan Turing
  email: alan@bletchley.uk
  social_networks:
    - network: GitHub
      username: aturing
  sections:
    summary:
      - Founder of computer science.
    experience:
      - company: GC&CS
        position: Cryptanalyst
        start_date: 1938
        end_date: 1945
        highlights:
          - Broke Enigma
    skills:
      - Logic
      - Cryptanalysis
    patents:
      - name: Bombe
        summary: Electromechanical device
`;

  it('maps known sections to built-ins and unknown to custom', () => {
    const cv = fromRendercvYaml(yaml);
    expect(cv.profile.name).toBe('Alan Turing');
    expect(cv.profile.github).toBe('aturing');
    expect(cv.summary).toEqual(['Founder of computer science.']);
    expect(cv.experience[0]).toMatchObject({ title: 'Cryptanalyst', organization: 'GC&CS', bullets: ['Broke Enigma'] });
    expect(cv.skills).toEqual(['Logic', 'Cryptanalysis']);
    const patents = cv.customSections.find((s) => s.title === 'patents');
    expect(patents).toBeDefined();
    expect(patents!.entries[0]).toMatchObject({ title: 'Bombe' });
  });
});
```

- [ ] **Step 2: Run test**

Run: `npm -w @cv/types test`
Expected: PASS. If an assertion fails, adjust the `fromRendercvYaml` mapping in `io.ts`, then re-run.

- [ ] **Step 3: Commit**

```bash
git add packages/types/src/io.test.ts
git commit -m "test(types): rendercv YAML import mapping"
```

---

### Task 7: Render custom sections in the template

**Files:**
- Modify: `apps/web/src/template/sections.tsx`

- [ ] **Step 1: Implement** — in `apps/web/src/template/sections.tsx`:

(a) Update the import on line 3 to include the key helper:

```ts
import { labels, type CvData, type Language, resolveDesign, type SectionKey, isCustomKey, customKey } from '@cv/types';
```

(b) Widen `ovStyle` to accept any string key. Change its signature (line 61) from `(sectionKey: SectionKey)` to:

```ts
  const ovStyle = (sectionKey: string): React.CSSProperties => {
```

(the body is unchanged; `design.overrides[sectionKey]` already accepts a string key).

(c) Add a custom-section branch as the **first** thing inside `renderSection`, immediately after the `const ovStyle = …` block and before `switch (key) {`:

```ts
  if (isCustomKey(key)) {
    const section = data.customSections.find((s) => customKey(s.id) === key);
    if (!section) return null;
    const style = ovStyle(key);
    if (section.shape === 'entries') {
      return <Section label={section.title} entries={section.entries} style={style} />;
    }
    if (section.shape === 'list') {
      return (
        <div style={style}>
          <div className={styles.sbh}>{section.title}</div>
          {section.list.map((item, i) => <div key={i} className={styles.skill}>{item}</div>)}
        </div>
      );
    }
    return (
      <div style={style}>
        <div className={styles.sbh}>{section.title}</div>
        {section.text.map((paragraph, i) => <div key={i} className={styles.summary}>{paragraph}</div>)}
      </div>
    );
  }
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web/tsconfig.json` (from `apps/web`, or with the full path from repo root)
Expected: no errors.

- [ ] **Step 3: Manual verify** — run the app (`npm -w @cv/types run build && npm run dev:web`), open a CV, and confirm: with a `customSections` entry + its `custom:<id>` key in a column, the section renders (heading = its title). (Editor UI to create one lands in Task 8; for now you can verify by seeding the data via the API or DevTools, or defer this manual check until after Task 8.)

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/template/sections.tsx
git commit -m "feat(web): render custom sections by shape (entries/list/text)"
```

---

### Task 8: Sections manager — add menu, custom labels, delete

**Files:**
- Modify: `apps/web/src/editor/SectionCard.tsx`
- Modify: `apps/web/src/editor/SectionsManager.tsx`
- Modify: `apps/web/src/pages/EditPage.tsx`

- [ ] **Step 1: Add an optional delete action to `SectionCard`** — replace `apps/web/src/editor/SectionCard.tsx` with:

```tsx
import type { CSSProperties } from 'react';
import { Card, Group, Text, ActionIcon, Tooltip } from '@mantine/core';
import { IconGripVertical, IconPencil, IconEyeOff, IconTrash } from '@tabler/icons-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export function SectionCard({ id, label, onEdit, onHide, onDelete }: {
  id: string; label: string; onEdit: () => void; onHide: () => void; onDelete?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <Card ref={setNodeRef} style={style} withBorder padding="xs" radius="md" mb="xs">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs" wrap="nowrap">
          <ActionIcon variant="subtle" color="gray" {...attributes} {...listeners} style={{ cursor: 'grab' }} aria-label="Drag to reorder">
            <IconGripVertical size={18} />
          </ActionIcon>
          <Text size="sm">{label}</Text>
        </Group>
        <Group gap={4} wrap="nowrap">
          <Tooltip label="Edit"><ActionIcon variant="default" onClick={onEdit} aria-label="Edit section"><IconPencil size={16} /></ActionIcon></Tooltip>
          <Tooltip label="Hide"><ActionIcon variant="light" onClick={onHide} aria-label="Hide section"><IconEyeOff size={16} /></ActionIcon></Tooltip>
          {onDelete && (
            <Tooltip label="Delete"><ActionIcon variant="light" color="red" onClick={onDelete} aria-label="Delete section"><IconTrash size={16} /></ActionIcon></Tooltip>
          )}
        </Group>
      </Group>
    </Card>
  );
}
```

- [ ] **Step 2: Wire add/delete + custom labels into `SectionsManager`** — apply these edits to `apps/web/src/editor/SectionsManager.tsx`:

Update imports (lines 1–9):

```tsx
import { Box, Text, Card, Group, ActionIcon, Avatar, Button, Collapse, Tooltip, Menu } from '@mantine/core';
import { IconGripVertical, IconCamera, IconEye, IconChevronDown, IconChevronRight, IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { DndContext, closestCorners, PointerSensor, KeyboardSensor, useSensor, useSensors, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { resolveLayout, DEFAULT_LAYOUT, PRESETS, isCustomKey, parseCustomId, type CvData, type Language, type Layout } from '@cv/types';
import { reorder, moveBetween, hide, show } from './layout-helpers';
import { SectionCard } from './SectionCard';
```

Add a label resolver and pass `data` through to `Region`. Replace the `Region` component (lines 35–54) with a version that resolves custom titles and forwards delete:

```tsx
function Region({ id, label, items, data, language, photoUrl, onEdit, onHide, onDelete, onChangePhoto }: {
  id: 'main' | 'side'; label: string; items: string[]; data: CvData; language: Language; photoUrl: string | null;
  onEdit: (k: string) => void; onHide: (k: string) => void; onDelete: (k: string) => void; onChangePhoto: () => void;
}) {
  const { setNodeRef } = useDroppable({ id });
  const labelFor = (key: string): string => {
    if (isCustomKey(key)) {
      const cid = parseCustomId(key);
      return data.customSections.find((s) => s.id === cid)?.title ?? key;
    }
    return LABELS[language][key] ?? key;
  };
  return (
    <Box mb="md">
      <Text fw={700} size="sm" c="dimmed" mb="xs">{label}</Text>
      <Box ref={setNodeRef} style={{ minHeight: 12 }}>
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          {items.map((key) =>
            key === 'photo'
              ? <SortablePhotoCard key={key} photoUrl={photoUrl} onChange={onChangePhoto} />
              : <SectionCard key={key} id={key} label={labelFor(key)} onEdit={() => onEdit(key)} onHide={() => onHide(key)} onDelete={isCustomKey(key) ? () => onDelete(key) : undefined} />
          )}
        </SortableContext>
      </Box>
    </Box>
  );
}
```

Extend the `SectionsManager` props and render an "Add section" menu. Update the signature (lines 56–59) to add `onAddSection`/`onDeleteSection`:

```tsx
export function SectionsManager({ data, language, photoUrl, onLayoutChange, onEditSection, onChangePhoto, onAddSection, onDeleteSection }: {
  data: CvData; language: Language; photoUrl: string | null;
  onLayoutChange: (l: Layout) => void; onEditSection: (k: string) => void; onChangePhoto: () => void;
  onAddSection: (preset?: string) => void; onDeleteSection: (k: string) => void;
}) {
```

Pass `data`, `onDelete` to both `Region` instances and add the Add menu. Replace the `<DndContext>…</DndContext>` block (lines 87–90) with:

```tsx
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        <Region id="main" label="Main column" items={layout.main} data={data} language={language} photoUrl={photoUrl} onEdit={onEditSection} onHide={(k) => onLayoutChange(hide(layout, k))} onDelete={onDeleteSection} onChangePhoto={onChangePhoto} />
        <Region id="side" label="Sidebar" items={layout.side} data={data} language={language} photoUrl={photoUrl} onEdit={onEditSection} onHide={(k) => onLayoutChange(hide(layout, k))} onDelete={onDeleteSection} onChangePhoto={onChangePhoto} />
      </DndContext>

      <Menu position="bottom-start">
        <Menu.Target>
          <Button size="sm" variant="light" leftSection={<IconPlus size={16} />} mt="xs">Add section</Button>
        </Menu.Target>
        <Menu.Dropdown>
          {Object.entries(PRESETS).map(([key, meta]) => (
            <Menu.Item key={key} onClick={() => onAddSection(key)}>{meta.defaultTitle}</Menu.Item>
          ))}
          <Menu.Divider />
          <Menu.Item onClick={() => onAddSection(undefined)}>Blank custom section…</Menu.Item>
        </Menu.Dropdown>
      </Menu>
```

- [ ] **Step 3: Add the atomic handlers in `EditPage`** — in `apps/web/src/pages/EditPage.tsx`:

Update the `@cv/types` import (line 5):

```tsx
import { resolveLayout, createCustomSection, customKey, parseCustomId, type CvData, type Language, type Layout } from '@cv/types';
```

Add these handlers right after `const patch = …` (line 46):

```tsx
  const addSection = (preset?: string) => {
    const id = crypto.randomUUID();
    const section = createCustomSection({ preset, id });
    setData((d) => {
      const layout = resolveLayout(d!);
      return {
        ...d!,
        customSections: [...(d!.customSections ?? []), section],
        layout: { ...layout, main: [...layout.main, customKey(id)] },
      };
    });
    setDrawerKey(customKey(id));
  };

  const deleteSection = (key: string) => {
    const cid = parseCustomId(key);
    if (!cid) return;
    setData((d) => {
      const layout = resolveLayout(d!);
      return {
        ...d!,
        customSections: (d!.customSections ?? []).filter((s) => s.id !== cid),
        layout: {
          main: layout.main.filter((k) => k !== key),
          side: layout.side.filter((k) => k !== key),
          hidden: layout.hidden.filter((k) => k !== key),
        },
      };
    });
    setDrawerKey((current) => (current === key ? null : current));
  };
```

Pass them to `SectionsManager` (inside the `<Tabs.Panel value="sections">` block, lines 66–73) by adding two props:

```tsx
              <SectionsManager
                data={data}
                language={language}
                photoUrl={photoUrl}
                onLayoutChange={(l: Layout) => patch({ layout: l })}
                onEditSection={(k) => setDrawerKey(k)}
                onChangePhoto={() => setPhotoOpen(true)}
                onAddSection={addSection}
                onDeleteSection={deleteSection}
              />
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit -p apps/web/tsconfig.json`
Expected: no errors. (The `SectionDrawer` won't *edit* custom sections until Task 9, but opening it on a custom key is harmless — it renders an empty drawer body.)

- [ ] **Step 5: Manual verify** — run the web app; on the Sections tab, click **Add section → Projects**: a "Projects" card appears in Main column and the preview shows a (empty) Projects heading. Delete it via the trash icon; card and preview entry disappear.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/editor/SectionCard.tsx apps/web/src/editor/SectionsManager.tsx apps/web/src/pages/EditPage.tsx
git commit -m "feat(web): add/delete custom sections in the sections manager"
```

---

### Task 9: Edit custom sections in the drawer

**Files:**
- Create: `apps/web/src/editor/CustomSectionEditor.tsx`
- Modify: `apps/web/src/editor/SectionDrawer.tsx`

- [ ] **Step 1: Create the editor** — `apps/web/src/editor/CustomSectionEditor.tsx`:

```tsx
import { Stack, TextInput } from '@mantine/core';
import type { CustomSection } from '@cv/types';
import { StringList } from './StringList';
import { Entries } from './Entries';

export function CustomSectionEditor({ section, onChange }: {
  section: CustomSection; onChange: (patch: Partial<CustomSection>) => void;
}) {
  return (
    <Stack gap="sm">
      <TextInput label="Section title" value={section.title} onChange={(e) => onChange({ title: e.currentTarget.value })} />
      {section.shape === 'entries' && <Entries label="Entries" items={section.entries} onChange={(v) => onChange({ entries: v })} />}
      {section.shape === 'list' && <StringList label="Items" items={section.list} onChange={(v) => onChange({ list: v })} />}
      {section.shape === 'text' && <StringList label="Paragraphs" items={section.text} onChange={(v) => onChange({ text: v })} multiline />}
    </Stack>
  );
}
```

- [ ] **Step 2: Wire it into `SectionDrawer`** — apply to `apps/web/src/editor/SectionDrawer.tsx`:

Update imports (lines 1–6):

```tsx
import { Drawer, Stack, TextInput } from '@mantine/core';
import { parseCustomId, type CvData, type CustomSection } from '@cv/types';
import { StringList } from './StringList';
import { Entries } from './Entries';
import { Languages } from './Languages';
import { CustomSectionEditor } from './CustomSectionEditor';
import './editor.css';
```

Inside the component, after `const setP = …` (line 21), compute the custom section + its updater, and a header title:

```tsx
  const customId = sectionKey ? parseCustomId(sectionKey) : null;
  const customSection = customId ? (data.customSections ?? []).find((s) => s.id === customId) ?? null : null;
  const setCustom = (patch: Partial<CustomSection>) =>
    onChange({ customSections: (data.customSections ?? []).map((s) => (s.id === customId ? { ...s, ...patch } : s)) });
  const headerTitle = customSection ? customSection.title : sectionKey ? (TITLES[sectionKey] ?? sectionKey) : '';
```

Change the `Drawer`'s `title` prop to use `headerTitle`:

```tsx
    <Drawer opened={open} onClose={onClose} position="left" size="lg" title={headerTitle} padding="md">
```

Add the custom branch alongside the built-in ones (after the `education` line, line 39):

```tsx
      {customSection && <CustomSectionEditor section={customSection} onChange={setCustom} />}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit -p apps/web/tsconfig.json`
Expected: no errors.

- [ ] **Step 4: Manual verify** — Add a "Projects" section, click its pencil: the drawer opens titled "Projects" with the Entries editor. Add an entry with a title + bullet; the preview updates live. Rename the title in the drawer; the card label and preview heading both update. For a "Courses" preset (list shape), the drawer shows the Items list editor.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/editor/CustomSectionEditor.tsx apps/web/src/editor/SectionDrawer.tsx
git commit -m "feat(web): edit custom sections (title + shape-specific body) in the drawer"
```

---

### Task 10: List custom sections in per-section font overrides

**Files:**
- Modify: `apps/web/src/editor/DesignPanel.tsx`

The Design tab's "Per-section font overrides" list is hard-coded to the five built-ins (`OVERRIDE_SECTIONS`, line 5). Custom sections must appear there too so their font/size can be overridden (the renderer already applies `overrides[custom:<id>]` from Task 7).

- [ ] **Step 1: Implement** — in `apps/web/src/editor/DesignPanel.tsx`:

Update the import (line 2):

```tsx
import { resolveDesign, FONT_GROUPS, customKey, type CvData, type Design } from '@cv/types';
```

Remove the two constants on lines 5–6 (`OVERRIDE_SECTIONS` and `SEC_LABEL`) and, inside the component after `const setOverride = …` (line 12), build the override list from built-ins + custom sections:

```tsx
  const overrideSections = [
    { key: 'summary', label: 'Summary' },
    { key: 'experience', label: 'Experience' },
    { key: 'education', label: 'Education' },
    { key: 'skills', label: 'Skills' },
    { key: 'languages', label: 'Languages' },
    ...(data.customSections ?? []).map((section) => ({ key: customKey(section.id), label: section.title })),
  ];
```

Replace the `{OVERRIDE_SECTIONS.map((key) => { … })}` block (lines 26–37) with one that iterates `overrideSections`:

```tsx
        {overrideSections.map(({ key, label }) => {
          const ov = d.overrides[key] ?? {};
          return (
            <div key={key}>
              <Text size="sm" fw={600} mb={4}>{label}</Text>
              <Stack gap="xs">
                <Select placeholder="Inherit body font" data={fontData} value={ov.font ?? null} clearable onChange={(v) => setOverride(key, { font: v ?? undefined })} />
                <NumberInput placeholder="Inherit size" min={6} max={20} step={0.5} value={ov.fontSize ?? ''} onChange={(v) => setOverride(key, { fontSize: typeof v === 'number' ? v : undefined })} />
              </Stack>
            </div>
          );
        })}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web/tsconfig.json`
Expected: no errors.

- [ ] **Step 3: Manual verify** — add a custom section, open the Design tab, scroll to "Per-section font overrides": the custom section is listed by its title; setting a font/size for it changes only that section in the preview.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/editor/DesignPanel.tsx
git commit -m "feat(web): include custom sections in per-section font overrides"
```

---

### Task 11: Import/Export UI

**Files:**
- Create: `apps/web/src/editor/ImportExport.tsx`
- Modify: `apps/web/src/pages/EditPage.tsx`

- [ ] **Step 1: Create the control** — `apps/web/src/editor/ImportExport.tsx`:

```tsx
import { useRef } from 'react';
import { Menu, Button } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { toExportJson, importAny, type CvData } from '@cv/types';
import { api } from '../api';

export function ImportExport({ data, title }: { data: CvData; title: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const doExport = () => {
    const blob = new Blob([toExportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(data.profile.name || 'cv').replace(/\s+/g, '_')}.cv.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = importAny(file.name, await file.text());
      const created = await api.create({ title: `${title} (imported)`, language: 'en', data: imported });
      navigate(`/edit/${created.id}`);
    } catch (err) {
      alert(`Import failed: ${(err as Error).message}`);
    }
  };

  return (
    <>
      <input ref={fileRef} type="file" accept=".json,.yaml,.yml" style={{ display: 'none' }} onChange={onFile} />
      <Menu position="bottom-end">
        <Menu.Target>
          <Button size="sm" variant="default">Import / Export</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={doExport}>Export JSON</Menu.Item>
          <Menu.Item onClick={() => fileRef.current?.click()}>Import (JSON / rendercv YAML / JSON Resume)…</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
}
```

> Note: import creates a **new** CV (per spec §6.3) and navigates to it; errors use a simple `alert` (no Mantine notifications provider is configured in this app).

- [ ] **Step 2: Mount it in the topbar** — in `apps/web/src/pages/EditPage.tsx`:

Add the import near the other editor imports (after line 12):

```tsx
import { ImportExport } from '../editor/ImportExport';
```

Add the control to the topbar, right before the Export PDF button (line 55):

```tsx
        <ImportExport data={data} title={title} />
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit -p apps/web/tsconfig.json`
Expected: no errors.

- [ ] **Step 4: Manual verify**
  - **Export:** click Import / Export → Export JSON; a `<name>.cv.json` downloads. Open it — it's the CvData (includes `customSections`).
  - **Round-trip:** Import that file → a new "(imported)" CV opens identical to the original.
  - **rendercv:** Import a `.yaml` rendercv file (e.g. your own CV) → new CV with experience/education/skills mapped and unknown sections as custom.
  - **JSON Resume:** Import a JSON Resume file (has `basics`) → mapped correctly.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/editor/ImportExport.tsx apps/web/src/pages/EditPage.tsx
git commit -m "feat(web): import/export toolbar (JSON export, multi-format import)"
```

---

### Task 12: Full build + test gate

**Files:** none (verification only)

- [ ] **Step 1: Build everything**

Run: `npx turbo run build` (from repo root)
Expected: all packages build clean.

- [ ] **Step 2: Run all tests**

Run: `npx turbo run test`
Expected: all green (the `@cv/types` suite covers schema, sections-meta, layout, and the three importers + round-trip).

- [ ] **Step 3: Typecheck web**

Run: `npx tsc --noEmit -p apps/web/tsconfig.json`
Expected: no errors.

- [ ] **Step 4: Smoke-test the rendered output** — open the app, add a couple of custom sections (one `entries`, one `list`), move one to the Sidebar, switch templates across a few of the 9, and **Export PDF** — confirm custom sections appear in the PDF in their columns. (Reuses the existing Puppeteer `/print/:id` path; no server change.)

---

## Notes / decisions baked into this plan

- **No server changes.** `customSections` rides inside the existing `Cv.data` JSON; import reuses `POST /api/cvs`. The Nest server, Prisma schema, and Docker setup are untouched.
- **Backward compatibility.** Existing CVs have no `customSections`; `CvDataSchema` defaults it to `[]`, and web code guards with `?? []` for data loaded before re-save. `resolveLayout` is unchanged for built-ins (verified by the pre-existing tests).
- **Custom-section ids on import** are deterministic slugs of the section/preset name (testable); ids created in the editor use `crypto.randomUUID()`.
- **AI (`AiModule`) is out of scope** — see spec §9 for the deferred design.
