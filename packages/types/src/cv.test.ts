import { describe, it, expect } from 'vitest';
import { CvDataSchema, blankCvData, CustomSectionSchema } from './cv';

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
