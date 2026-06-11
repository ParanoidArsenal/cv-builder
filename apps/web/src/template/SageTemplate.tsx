import { Fragment } from 'react';
import styles from './SageTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, cssVars, type Ctx } from './sections';

export function SageTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  return (
    <div className={styles.wrap} style={cssVars(design, { accent: '#6a8f5f', 'sidebar-fg': '#3a3f38', 'sidebar-heading': '#2b3327', 'heading-color': '#2b3327', 'name-color': '#222', muted: '#7a807a' })}>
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
