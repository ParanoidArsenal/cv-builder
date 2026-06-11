import * as YAML from 'yaml';
import { CvDataSchema, EntrySchema, type CvData } from './cv';

const slug = (s: string): string =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';

export function toExportJson(data: CvData): string {
  return JSON.stringify(CvDataSchema.parse(data), null, 2);
}

export function fromNativeJson(text: string): CvData {
  return CvDataSchema.parse(JSON.parse(text));
}

export function fromJsonResume(obj: any): CvData {
  const basics = obj.basics ?? {};
  const profiles: any[] = basics.profiles ?? [];
  const usernameFor = (re: RegExp): string =>
    profiles.find((profile) => re.test(String(profile.network ?? '')))?.username ?? '';
  const location = basics.location
    ? [basics.location.city, basics.location.region].filter(Boolean).join(', ')
    : '';
  const entry = (title: string, organization: string, startDate = '', endDate = '', intro = '', bullets: string[] = []) =>
    EntrySchema.parse({ title, organization, startDate, endDate, intro, bullets });

  const experience = (obj.work ?? []).map((work: any) =>
    entry(work.position ?? '', work.name ?? work.company ?? '', work.startDate ?? '', work.endDate ?? '', work.summary ?? '', work.highlights ?? []));
  const education = (obj.education ?? []).map((edu: any) =>
    entry([edu.studyType, edu.area].filter(Boolean).join(', '), edu.institution ?? '', edu.startDate ?? '', edu.endDate ?? ''));
  const skills = (obj.skills ?? []).map((skill: any) => skill.name).filter(Boolean);
  const languages = (obj.languages ?? []).map((lang: any) => ({ name: lang.language ?? '', level: lang.fluency ?? '' }));
  const summary = basics.summary
    ? String(basics.summary).split(/\n\s*\n/).map((paragraph: string) => paragraph.trim()).filter(Boolean)
    : [];

  const customSections: any[] = [];
  const addCustom = (preset: string, title: string, entries: any[]) => {
    if (entries.length) customSections.push({ id: slug(preset), title, shape: 'entries', preset, entries, list: [], text: [] });
  };
  addCustom('projects', 'Projects', (obj.projects ?? []).map((p: any) => entry(p.name ?? '', '', p.startDate ?? '', p.endDate ?? '', p.description ?? '', p.highlights ?? [])));
  addCustom('awards', 'Awards', (obj.awards ?? []).map((a: any) => entry(a.title ?? '', a.awarder ?? '', a.date ?? '', '', a.summary ?? '')));
  addCustom('certifications', 'Certifications', (obj.certificates ?? []).map((c: any) => entry(c.name ?? '', c.issuer ?? '', c.date ?? '')));
  addCustom('publications', 'Publications', (obj.publications ?? []).map((p: any) => entry(p.name ?? '', p.publisher ?? '', p.releaseDate ?? '', '', p.summary ?? '')));
  addCustom('volunteering', 'Volunteering', (obj.volunteer ?? []).map((v: any) => entry(v.position ?? '', v.organization ?? '', v.startDate ?? '', v.endDate ?? '', v.summary ?? '', v.highlights ?? [])));

  return CvDataSchema.parse({
    profile: {
      name: basics.name ?? '', headline: basics.label ?? '', location,
      phone: basics.phone ?? '', email: basics.email ?? '',
      github: usernameFor(/github/i), telegram: usernameFor(/telegram/i),
    },
    summary, skills, languages, experience, education, customSections,
  });
}

export function fromRendercvYaml(text: string): CvData {
  const doc = YAML.parse(text) ?? {};
  const cv = doc.cv ?? {};
  const networks: any[] = cv.social_networks ?? [];
  const usernameFor = (re: RegExp): string =>
    networks.find((network) => re.test(String(network.network ?? '')))?.username ?? '';
  const sections: Record<string, any> = cv.sections ?? {};

  const mapEntry = (raw: any) => {
    if (typeof raw === 'string') return EntrySchema.parse({ title: raw, organization: '' });
    return EntrySchema.parse({
      title: raw.position ?? raw.degree ?? raw.title ?? raw.name ?? '',
      organization: raw.company ?? raw.institution ?? '',
      location: raw.location ?? '',
      startDate: raw.start_date != null ? String(raw.start_date) : '',
      endDate: raw.end_date != null ? String(raw.end_date) : '',
      intro: raw.summary ?? '',
      bullets: raw.highlights ?? [],
    });
  };

  let summary: string[] = [];
  let skills: string[] = [];
  let languages: { name: string; level: string }[] = [];
  let experience: any[] = [];
  let education: any[] = [];
  const customSections: any[] = [];
  const usedIds = new Set<string>();
  const uniqueId = (base: string): string => {
    let id = base;
    let n = 1;
    while (usedIds.has(id)) id = `${base}-${++n}`;
    usedIds.add(id);
    return id;
  };

  for (const [name, raw] of Object.entries(sections)) {
    const entries = Array.isArray(raw) ? raw : [];
    const lower = name.toLowerCase();
    if (lower.includes('summary')) {
      summary = entries.map((e: any) => (typeof e === 'string' ? e : e.summary ?? '')).filter(Boolean);
    } else if (lower.includes('experience') || lower.includes('work')) {
      experience = entries.map(mapEntry);
    } else if (lower.includes('education')) {
      education = entries.map(mapEntry);
    } else if (lower.includes('skill')) {
      skills = entries.map((e: any) => (typeof e === 'string' ? e : e.label ? `${e.label}: ${e.details ?? ''}` : e.name ?? '')).filter(Boolean);
    } else if (lower.includes('language')) {
      languages = entries.map((e: any) => (typeof e === 'string' ? { name: e, level: '' } : { name: e.name ?? e.label ?? '', level: e.level ?? e.details ?? e.fluency ?? '' }));
    } else {
      customSections.push({ id: uniqueId(slug(name)), title: name, shape: 'entries', entries: entries.map(mapEntry), list: [], text: [] });
    }
  }

  return CvDataSchema.parse({
    profile: {
      name: cv.name ?? '', headline: cv.label ?? '', location: cv.location ?? '',
      phone: cv.phone ?? '', email: cv.email ?? '',
      github: usernameFor(/github/i), telegram: usernameFor(/telegram/i),
    },
    summary, skills, languages, experience, education, customSections,
  });
}

export function importAny(filename: string, text: string): CvData {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return fromRendercvYaml(text);
  const obj = JSON.parse(text);
  if (obj && typeof obj === 'object' && 'basics' in obj) return fromJsonResume(obj);
  return fromNativeJson(text);
}
