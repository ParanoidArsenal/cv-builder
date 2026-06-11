import { Fragment } from 'react';
import styles from './CompactTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, cssVars, type Ctx } from './sections';

export function CompactTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  const order = [...layout.main, ...layout.side];
  return (
    <div className={styles.page} style={cssVars(design, { accent: '#444', 'sidebar-fg': '#2b2b2b', 'sidebar-heading': '#1a1a1a', 'heading-color': '#1a1a1a', 'name-color': '#000', muted: '#6c6c6c' })}>
      <Header data={data} />
      {order.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
    </div>
  );
}
