import { Fragment } from 'react';
import styles from './OnyxTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, cssVars, type Ctx } from './sections';

export function OnyxTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  return (
    <div className={styles.wrap} style={cssVars(design, { accent: '#2f8f83', 'sidebar-fg': '#e9edec', 'sidebar-heading': '#ffffff', 'heading-color': '#1a1a1a', 'name-color': '#111', muted: '#6c6c6c' })}>
      <div className={styles.pageBg} aria-hidden="true" />
      <main className={styles.main}>
        <Header data={data} />
        {layout.main.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
      </main>
      <aside className={styles.sidebar}>
        {layout.side.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
      </aside>
    </div>
  );
}
