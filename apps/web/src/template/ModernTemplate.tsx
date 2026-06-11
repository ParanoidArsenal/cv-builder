import { Fragment } from 'react';
import styles from './ModernTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, type Ctx } from './sections';

export function ModernTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  const order = [...layout.main, ...layout.side];   // single column: main then side
  return (
    <div className={styles.page} style={{
      ['--body-font' as any]: `"${design.bodyFont}", sans-serif`,
      ['--heading-font' as any]: `"${design.headingFont}", sans-serif`,
      ['--fs' as any]: `${design.fontSize}pt`,
      ['--lh' as any]: `${design.lineHeight}`,
      ['--entry-gap' as any]: `${design.entryGap}px`,
      ['--section-gap' as any]: `${design.sectionGap}px`,
      ['--accent' as any]: '#2f6f6f',
      ['--sidebar-fg' as any]: '#2b2b2b',
      ['--sidebar-heading' as any]: '#1a1a1a',
      ['--heading-color' as any]: '#1a1a1a',
      ['--name-color' as any]: '#000',
      ['--muted' as any]: '#6c6c6c',
    }}>
      <Header data={data} />
      {order.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
    </div>
  );
}
