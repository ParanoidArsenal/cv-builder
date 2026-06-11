import { describe, it, expect } from 'vitest';
import { reorder, moveBetween, hide, show } from './layout-helpers';
import type { Layout } from '@cv/types';

const L: Layout = { main: ['summary','experience','education'], side: ['photo','contact','skills','languages'], hidden: [] };
const allKeys = (l: Layout) => [...l.main, ...l.side, ...l.hidden].sort();

describe('layout-helpers', () => {
  it('reorder moves within a region', () => {
    const r = reorder(L, 'main', 2, 0); // education to front
    expect(r.main).toEqual(['education','summary','experience']);
    expect(allKeys(r)).toEqual(allKeys(L));
    expect(L.main).toEqual(['summary','experience','education']); // input unchanged
  });
  it('moveBetween moves a key to another region at index', () => {
    const r = moveBetween(L, 'skills', 'main', 1);
    expect(r.side).not.toContain('skills');
    expect(r.main[1]).toBe('skills');
    expect(allKeys(r)).toEqual(allKeys(L));
  });
  it('hide moves a key into hidden', () => {
    const r = hide(L, 'languages');
    expect(r.side).not.toContain('languages');
    expect(r.hidden).toContain('languages');
    expect(allKeys(r)).toEqual(allKeys(L));
  });
  it('show restores a hidden key into a region', () => {
    const hidden = hide(L, 'languages');
    const r = show(hidden, 'languages', 'main');
    expect(r.hidden).not.toContain('languages');
    expect(r.main).toContain('languages');
    expect(allKeys(r)).toEqual(allKeys(L));
  });
});
