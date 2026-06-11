import type { CvData } from './cv';
export const TEMPLATES = ['classic', 'slate', 'modern', 'onyx', 'sage', 'compact', 'banner', 'twocol', 'times'] as const;
export type TemplateId = typeof TEMPLATES[number];
export function resolveTemplate(data: CvData): TemplateId {
  const t = (data as any).template;
  return (TEMPLATES as readonly string[]).includes(t) ? t : 'classic';
}
