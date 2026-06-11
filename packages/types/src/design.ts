import { z } from 'zod';
import type { CvData } from './cv';

export const SECTION_KEYS = ['summary', 'experience', 'education', 'skills', 'languages'] as const;
export type SectionKey = typeof SECTION_KEYS[number];

export const FONT_GROUPS: Record<string, string[]> = {
  'Sans-serif': ['Inter', 'Roboto', 'Noto Sans', 'Liberation Sans', 'DejaVu Sans'],
  'Serif': ['Noto Serif', 'Liberation Serif', 'DejaVu Serif'],
  'Monospace': ['DejaVu Sans Mono', 'Liberation Mono'],
};
export const ALL_FONTS = Object.values(FONT_GROUPS).flat();

export const SectionOverrideSchema = z.object({
  font: z.string().optional(),
  fontSize: z.number().optional(), // pt
});
export type SectionOverride = z.infer<typeof SectionOverrideSchema>;

export const DesignSchema = z.object({
  headingFont: z.string().default('Noto Serif'),
  bodyFont: z.string().default('Noto Serif'),
  fontSize: z.number().default(10),    // pt
  lineHeight: z.number().default(1.45),
  entryGap: z.number().default(20),    // px between entries
  sectionGap: z.number().default(20),  // px above section headings
  pageMargin: z.number().default(13),  // mm
  overrides: z.record(z.string(), SectionOverrideSchema).default({}),
});
export type Design = z.infer<typeof DesignSchema>;

export const DEFAULT_DESIGN: Design = DesignSchema.parse({});

/** Merge stored (possibly partial/absent) design + legacy `font` field into a fully-populated Design. */
export function resolveDesign(data: CvData): Design {
  const stored = (data as any).design ?? {};
  const legacyFont = (data as any).font as string | undefined;
  return {
    ...DEFAULT_DESIGN,
    ...(legacyFont ? { headingFont: legacyFont, bodyFont: legacyFont } : {}),
    ...stored,
    overrides: { ...(stored.overrides ?? {}) },
  };
}
