import { Fragment } from 'react';
import styles from './TimesTemplate.module.css';
import { resolveDesign, resolveLayout, type CvData, type Language } from '@cv/types';
import { Header, renderSection, cssVars, type Ctx } from './sections';

export function TimesTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const design = resolveDesign(data);
  const layout = resolveLayout(data);
  const ctx: Ctx = { data, language, photoUrl, design };
  const order = [...layout.main, ...layout.side];
  return (
    <div className={styles.page} style={{
      ...cssVars(design, { accent: '#555', 'sidebar-fg': '#2b2b2b', 'sidebar-heading': '#1a1a1a', 'heading-color': '#1a1a1a', 'name-color': '#000', muted: '#6c6c6c' }),
      ['--body-font' as any]: '"Liberation Serif", "Noto Serif", serif',
      ['--heading-font' as any]: '"Liberation Serif", "Noto Serif", serif',
    }}>
      <header className={styles.head}><Header data={data} /></header>
      {order.map(k => <Fragment key={k}>{renderSection(k, ctx)}</Fragment>)}
    </div>
  );
}
