import { resolveTemplate, type CvData, type Language } from '@cv/types';
import { CvTemplate } from './CvTemplate';
import { SlateTemplate } from './SlateTemplate';
import { ModernTemplate } from './ModernTemplate';
import { OnyxTemplate } from './OnyxTemplate';
import { SageTemplate } from './SageTemplate';
import { CompactTemplate } from './CompactTemplate';
import { BannerTemplate } from './BannerTemplate';
import { TwoColTemplate } from './TwoColTemplate';
import { TimesTemplate } from './TimesTemplate';

const REGISTRY: Record<string, typeof CvTemplate> = {
  classic: CvTemplate,
  slate: SlateTemplate,
  modern: ModernTemplate,
  onyx: OnyxTemplate,
  sage: SageTemplate,
  compact: CompactTemplate,
  banner: BannerTemplate,
  twocol: TwoColTemplate,
  times: TimesTemplate,
};

export function CvRenderer(props: { data: CvData; language: Language; photoUrl: string | null }) {
  const T = REGISTRY[resolveTemplate(props.data)] ?? CvTemplate;
  return <T {...props} />;
}
