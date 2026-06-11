import { z } from 'zod';
import type { CvData, CustomSection } from './cv';
import { customKey, parseCustomId } from './sections-meta';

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
  const stored: any = (data as any).layout ?? {};
  const base: Layout = {
    main: [...(stored.main ?? DEFAULT_LAYOUT.main)],
    side: [...(stored.side ?? DEFAULT_LAYOUT.side)],
    hidden: [...(stored.hidden ?? [])],
  };
  const customKeys = ((data as any).customSections ?? []).map((s: { id: string }) => customKey(s.id));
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

/** Append a custom section to the data: add it to `customSections` and its key to the main column. */
export function addCustomSection(data: CvData, section: CustomSection): Pick<CvData, 'customSections' | 'layout'> {
  const layout = resolveLayout(data);
  return {
    customSections: [...(data.customSections ?? []), section],
    layout: { ...layout, main: [...layout.main, customKey(section.id)] },
  };
}

/** Remove a custom section by its `custom:<id>` key: drop it from `customSections` and prune the key from every column. */
export function removeCustomSection(data: CvData, key: string): Pick<CvData, 'customSections' | 'layout'> {
  const cid = parseCustomId(key);
  const layout = resolveLayout(data);
  if (!cid) return { customSections: data.customSections ?? [], layout };
  return {
    customSections: (data.customSections ?? []).filter((section) => section.id !== cid),
    layout: {
      main: layout.main.filter((k) => k !== key),
      side: layout.side.filter((k) => k !== key),
      hidden: layout.hidden.filter((k) => k !== key),
    },
  };
}
