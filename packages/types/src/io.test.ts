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
