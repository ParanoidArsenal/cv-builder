import { describe, it, expect } from 'vitest';
import { resolveTemplate, TEMPLATES } from './template';
import { blankCvData } from './cv';
describe('resolveTemplate', () => {
  it('defaults to classic when absent', () => { expect(resolveTemplate(blankCvData())).toBe('classic'); });
  it('falls back to classic for unknown', () => { const d:any=blankCvData(); d.template='bogus'; expect(resolveTemplate(d)).toBe('classic'); });
  it('returns a valid template', () => { const d:any=blankCvData(); d.template='modern'; expect(resolveTemplate(d)).toBe('modern'); expect(TEMPLATES).toContain('classic'); });
});
