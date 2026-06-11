import { describe, it, expect } from 'vitest';
import { toExportJson, fromNativeJson, importAny, fromJsonResume, fromRendercvYaml } from './io';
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

describe('fromJsonResume', () => {
  const resume = {
    basics: {
      name: 'Grace Hopper', label: 'Computer Scientist', email: 'grace@navy.mil', phone: '555',
      location: { city: 'Arlington', region: 'VA' }, summary: 'Para one.\n\nPara two.',
      profiles: [{ network: 'GitHub', username: 'ghopper' }],
    },
    work: [{ name: 'US Navy', position: 'Rear Admiral', startDate: '1944', endDate: '1986', summary: 'COBOL', highlights: ['Compiler'] }],
    education: [{ institution: 'Yale', studyType: 'PhD', area: 'Mathematics', startDate: '1930', endDate: '1934' }],
    skills: [{ name: 'COBOL' }, { name: 'Compilers' }],
    languages: [{ language: 'English', fluency: 'Native' }],
    awards: [{ title: 'Medal of Tech', awarder: 'USA', date: '1991', summary: 'Honor' }],
  };

  it('maps basics, work, education, skills, languages', () => {
    const cv = fromJsonResume(resume);
    expect(cv.profile.name).toBe('Grace Hopper');
    expect(cv.profile.headline).toBe('Computer Scientist');
    expect(cv.profile.location).toBe('Arlington, VA');
    expect(cv.profile.github).toBe('ghopper');
    expect(cv.summary).toEqual(['Para one.', 'Para two.']);
    expect(cv.experience[0]).toMatchObject({ title: 'Rear Admiral', organization: 'US Navy', bullets: ['Compiler'] });
    expect(cv.education[0]).toMatchObject({ title: 'PhD, Mathematics', organization: 'Yale' });
    expect(cv.skills).toEqual(['COBOL', 'Compilers']);
    expect(cv.languages).toEqual([{ name: 'English', level: 'Native' }]);
  });

  it('maps awards into a custom section', () => {
    const cv = fromJsonResume(resume);
    const awards = cv.customSections.find((section) => section.preset === 'awards');
    expect(awards).toBeDefined();
    expect(awards!.shape).toBe('entries');
    expect(awards!.entries[0]).toMatchObject({ title: 'Medal of Tech', organization: 'USA' });
  });
});

describe('fromRendercvYaml', () => {
  const yaml = `
cv:
  name: Alan Turing
  email: alan@bletchley.uk
  social_networks:
    - network: GitHub
      username: aturing
  sections:
    summary:
      - Founder of computer science.
    experience:
      - company: GC&CS
        position: Cryptanalyst
        start_date: 1938
        end_date: 1945
        highlights:
          - Broke Enigma
    skills:
      - Logic
      - Cryptanalysis
    patents:
      - name: Bombe
        summary: Electromechanical device
`;

  it('maps known sections to built-ins and unknown to custom', () => {
    const cv = fromRendercvYaml(yaml);
    expect(cv.profile.name).toBe('Alan Turing');
    expect(cv.profile.github).toBe('aturing');
    expect(cv.summary).toEqual(['Founder of computer science.']);
    expect(cv.experience[0]).toMatchObject({ title: 'Cryptanalyst', organization: 'GC&CS', bullets: ['Broke Enigma'] });
    expect(cv.skills).toEqual(['Logic', 'Cryptanalysis']);
    const patents = cv.customSections.find((section) => section.title === 'patents');
    expect(patents).toBeDefined();
    expect(patents!.entries[0]).toMatchObject({ title: 'Bombe' });
  });
});

describe('importAny dispatch', () => {
  it('routes .yaml files to the rendercv adapter', () => {
    const cv = importAny('cv.yaml', 'cv:\n  name: Alan Turing\n  sections: {}\n');
    expect(cv.profile.name).toBe('Alan Turing');
  });
  it('routes .yml files to the rendercv adapter', () => {
    const cv = importAny('cv.yml', 'cv:\n  name: Ada Lovelace\n  sections: {}\n');
    expect(cv.profile.name).toBe('Ada Lovelace');
  });
  it('routes JSON containing a `basics` key to the JSON Resume adapter', () => {
    const cv = importAny('resume.json', JSON.stringify({ basics: { name: 'Grace Hopper' } }));
    expect(cv.profile.name).toBe('Grace Hopper');
  });
  it('routes plain CvData JSON to the native adapter', () => {
    const cv = importAny('backup.json', toExportJson(sample));
    expect(cv).toEqual(sample);
  });
});
