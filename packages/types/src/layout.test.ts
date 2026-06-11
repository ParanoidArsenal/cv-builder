import { describe, it, expect } from 'vitest';
import { resolveLayout, DEFAULT_LAYOUT, MOVABLE_SECTIONS } from './layout';
import { blankCvData } from './cv';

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
