import { describe, it, expect } from 'vitest';
import { resolveLayout, DEFAULT_LAYOUT, MOVABLE_SECTIONS, addCustomSection, removeCustomSection } from './layout';
import { blankCvData, type CustomSection } from './cv';

const makeSection = (id: string, shape: CustomSection['shape'] = 'entries'): CustomSection =>
  ({ id, title: id.toUpperCase(), shape, entries: [], list: [], text: [] });

describe('resolveLayout', () => {
  it('returns the default arrangement when no layout stored', () => {
    expect(resolveLayout(blankCvData())).toEqual(DEFAULT_LAYOUT);
  });
  it('appends missing sections to their default region', () => {
    const d: any = blankCvData(); d.layout = { main: ['summary'], side: [], hidden: [] };
    const r = resolveLayout(d);
    // every movable section present exactly once across the three lists
    const all = [...r.main, ...r.side, ...r.hidden].sort();
    expect(all).toEqual([...MOVABLE_SECTIONS].sort());
    expect(r.main).toContain('summary');
  });
  it('drops unknown keys and de-dupes (first occurrence wins)', () => {
    const d: any = blankCvData(); d.layout = { main: ['summary','bogus','skills'], side: ['skills'], hidden: [] };
    const r = resolveLayout(d);
    expect(r.main).not.toContain('bogus');
    expect([...r.main, ...r.side].filter(k => k === 'skills').length).toBe(1);
    expect(r.main).toContain('skills'); // first occurrence (main) wins
  });
  it('keeps hidden sections out of main/side', () => {
    const d: any = blankCvData(); d.layout = { main: ['summary'], side: [], hidden: ['languages'] };
    const r = resolveLayout(d);
    expect(r.hidden).toContain('languages');
    expect(r.main).not.toContain('languages');
    expect(r.side).not.toContain('languages');
  });
});

describe('resolveLayout with custom sections', () => {
  it('keeps a stored custom key and drops stale custom keys', () => {
    const d: any = blankCvData();
    d.customSections = [{ id: 'p1', title: 'Projects', shape: 'entries', entries: [], list: [], text: [] }];
    d.layout = { main: ['summary', 'custom:p1', 'custom:gone'], side: [], hidden: [] };
    const r = resolveLayout(d);
    expect(r.main).toContain('custom:p1');
    expect(r.main).not.toContain('custom:gone');
  });
  it('appends a new custom section (absent from layout) to main', () => {
    const d: any = blankCvData();
    d.customSections = [{ id: 'p2', title: 'Awards', shape: 'entries', entries: [], list: [], text: [] }];
    d.layout = { main: ['summary'], side: [], hidden: [] };
    const r = resolveLayout(d);
    expect(r.main).toContain('custom:p2');
  });
});

describe('addCustomSection', () => {
  it('appends the section to customSections and its key to main', () => {
    const section = makeSection('n1');
    const result = addCustomSection(blankCvData(), section);
    expect(result.customSections).toContainEqual(section);
    expect(result.layout!.main).toContain('custom:n1');
  });
  it('preserves existing custom sections and their layout placement', () => {
    const data: any = blankCvData();
    data.customSections = [makeSection('old', 'list')];
    data.layout = { main: ['summary', 'custom:old'], side: [], hidden: [] };
    const result = addCustomSection(data, makeSection('new'));
    expect(result.customSections!.map((section) => section.id)).toEqual(['old', 'new']);
    expect(result.layout!.main).toContain('custom:old');
    expect(result.layout!.main).toContain('custom:new');
  });
});

describe('removeCustomSection', () => {
  it('removes the section and prunes its key from every column', () => {
    const data: any = blankCvData();
    data.customSections = [makeSection('a'), makeSection('b', 'list')];
    data.layout = { main: ['summary', 'custom:a'], side: ['custom:b'], hidden: [] };
    const result = removeCustomSection(data, 'custom:a');
    expect(result.customSections!.map((section) => section.id)).toEqual(['b']);
    expect(result.layout!.main).not.toContain('custom:a');
    expect(result.layout!.side).toContain('custom:b');
  });
  it('is a no-op for a non-custom key (built-in stays in the layout)', () => {
    const data: any = blankCvData();
    data.customSections = [makeSection('a')];
    data.layout = { main: ['summary', 'custom:a'], side: [], hidden: [] };
    const result = removeCustomSection(data, 'summary');
    expect(result.customSections!.map((section) => section.id)).toEqual(['a']);
    expect(result.layout!.main).toContain('summary');
    expect(result.layout!.main).toContain('custom:a');
  });
});
