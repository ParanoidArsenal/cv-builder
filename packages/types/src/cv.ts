import { z } from 'zod';
import { DesignSchema } from './design';
import { LayoutSchema } from './layout';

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
  customSections: z.array(CustomSectionSchema).default([]),
  font: z.string().optional(),
  design: DesignSchema.optional(),
  layout: LayoutSchema.optional(),
  template: z.string().optional(),
});
export type CvData = z.infer<typeof CvDataSchema>;

export const LanguageSchema = z.enum(['en', 'ru']);
export type Language = z.infer<typeof LanguageSchema>;

export function blankCvData(): CvData {
  return CvDataSchema.parse({ profile: { name: '' } });
}
