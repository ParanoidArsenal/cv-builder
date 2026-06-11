import { Fragment } from 'react';
import styles from './TwoColTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, cssVars, type Ctx } from './sections';

export function TwoColTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  return (
    <div className={styles.page} style={cssVars(design, { accent: '#3056a8', 'sidebar-fg': '#2b2b2b', 'sidebar-heading': '#1a1a1a', 'heading-color': '#1a1a1a', 'name-color': '#000', muted: '#6c6c6c' })}>
      <header className={styles.head}><Header data={data} /></header>
      <div className={styles.cols}>
        <main className={styles.col}>{layout.main.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}</main>
        <aside className={styles.col}>{layout.side.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}</aside>
      </div>
    </div>
  );
}
