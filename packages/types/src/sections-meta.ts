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
