import { resolveTemplate, type CvData, type Language } from '@cv/types';
import { CvTemplate } from './CvTemplate';
import { SlateTemplate } from './SlateTemplate';
import { ModernTemplate } from './ModernTemplate';

const REGISTRY: Record<string, typeof CvTemplate> = { classic: CvTemplate, slate: SlateTemplate, modern: ModernTemplate };

export function CvRenderer(props: { data: CvData; language: Language; photoUrl: string | null }) {
  const T = REGISTRY[resolveTemplate(props.data)] ?? CvTemplate;
  return <T {...props} />;
}
