import type { Language } from './cv';
export const labels: Record<Language, { experience: string; education: string; skills: string; languages: string }> = {
  en: { experience: 'Experience', education: 'Education', skills: 'Skills', languages: 'Languages' },
  ru: { experience: 'Опыт работы', education: 'Образование', skills: 'Навыки', languages: 'Языки' },
};
