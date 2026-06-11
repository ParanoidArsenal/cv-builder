import React, { Fragment } from 'react';
import styles from './CvTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, type Ctx } from './sections';

export function CvTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };

  return (
    <div className={styles.wrap} style={{
      // Design system vars (spacing/typography)
      ['--body-font' as any]: `"${design.bodyFont}", sans-serif`,
      ['--heading-font' as any]: `"${design.headingFont}", sans-serif`,
      ['--fs' as any]: `${design.fontSize}pt`,
      ['--lh' as any]: `${design.lineHeight}`,
      ['--entry-gap' as any]: `${design.entryGap}px`,
      ['--section-gap' as any]: `${design.sectionGap}px`,
      // Classic theme color vars (equal to fallbacks — no visual change, but explicit contract)
      ['--accent' as any]: '#BFAC8C',
      ['--sidebar-fg' as any]: '#2b2b2b',
      ['--sidebar-heading' as any]: '#1a1a1a',
      ['--heading-color' as any]: '#1a1a1a',
      ['--name-color' as any]: '#000',
      ['--muted' as any]: '#6c6c6c',
    }}>
      <div className={styles.pageBg} aria-hidden="true" />
      <aside className={styles.sidebar}>
        {layout.side.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
      </aside>
      <main className={styles.main}>
        <Header data={data} />
        {layout.main.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
      </main>
    </div>
  );
}
