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
    const section = createCustomSection({ preset: 'courses', id: 'x' });
    expect(section).toEqual({ id: 'x', title: PRESETS.courses.defaultTitle, shape: PRESETS.courses.shape, preset: 'courses', entries: [], list: [], text: [] });
  });
  it('blank section defaults to entries shape with a fallback title', () => {
    const section = createCustomSection({ id: 'y' });
    expect(section.shape).toBe('entries');
    expect(section.preset).toBeUndefined();
    expect(section.title).toBe('New section');
  });
  it('blank section honors an explicit shape and title', () => {
    const section = createCustomSection({ id: 'z', shape: 'list', title: 'Hobbies' });
    expect(section.shape).toBe('list');
    expect(section.title).toBe('Hobbies');
  });
});
