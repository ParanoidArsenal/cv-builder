import { Fragment } from 'react';
import styles from './BannerTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, cssVars, type Ctx } from './sections';

export function BannerTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  const accent = '#1f6f6f';
  return (
    <div className={styles.page} style={cssVars(design, { accent, 'sidebar-fg': '#2b2b2b', 'sidebar-heading': '#1a1a1a', 'heading-color': '#1a1a1a', 'name-color': '#000', muted: '#6c6c6c' })}>
      {/* banner overrides name/accent locally so the header renders light on the colored band */}
      <header className={styles.banner} style={{ background: accent, ['--name-color' as any]: '#fff', ['--accent' as any]: '#cfe6e3' }}>
        <Header data={data} />
      </header>
      <div className={styles.cols}>
        <div className={styles.pageBg} aria-hidden="true" />
        <main className={styles.main}>{layout.main.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}</main>
        <aside className={styles.side}>{layout.side.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}</aside>
      </div>
    </div>
  );
}
