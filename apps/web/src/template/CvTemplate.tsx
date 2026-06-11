import React, { Fragment } from 'react';
import styles from './CvTemplate.module.css';
import { labels, type CvData, type Language, resolveDesign, resolveLayout, type SectionKey } from '@cv/types';
import { Loc, Phone, Mail, Github, Telegram } from './icons';

export function CvTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const L = labels[language];
  const p = data.profile;
  const d = resolveDesign(data);
  const layout = resolveLayout(data);

  const ovStyle = (key: SectionKey): React.CSSProperties => {
    const o = d.overrides[key];
    return {
      ...(o?.font ? { fontFamily: `"${o.font}", sans-serif` } : {}),
      ...(o?.fontSize ? { fontSize: `${o.fontSize}pt` } : {}),
    };
  };

  const renderSection = (key: string): React.ReactNode => {
    switch (key) {
      case 'photo':
        return photoUrl ? <img className={styles.photo} src={photoUrl} alt="" /> : null;
      case 'contact':
        return (
          <div>
            {p.location && <div className={styles.crow}><Loc/><span>{p.location}</span></div>}
            {p.phone && <div className={styles.crow}><Phone/><span>{p.phone}</span></div>}
            {p.email && <div className={styles.crow}><Mail/><a href={`mailto:${p.email}`}>{p.email.replace(/([@.])/g, '$1​')}</a></div>}
            {p.github && <div className={styles.crow}><Github/><a href={`https://github.com/${p.github}`}>GitHub {p.github}</a></div>}
            {p.telegram && <div className={styles.crow}><Telegram/><a href={`https://t.me/${p.telegram.replace('@','')}`}>{p.telegram.replace(/([@_])/g, '$1​')}</a></div>}
          </div>
        );
      case 'summary':
        return (
          <div style={ovStyle('summary')}>
            {data.summary.map((s, i) => <div key={i} className={styles.summary}>{s}</div>)}
          </div>
        );
      case 'skills':
        return (
          <div style={ovStyle('skills')}>
            <div className={styles.sbh}>{L.skills}</div>
            {data.skills.map((skill, i) => <div key={i} className={styles.skill}>{skill}</div>)}
          </div>
        );
      case 'languages':
        return (
          <div style={ovStyle('languages')}>
            <div className={styles.sbh}>{L.languages}</div>
            {data.languages.map((lang, i) => <div key={i} className={styles.lang}><b>{lang.name}</b> — {lang.level}</div>)}
          </div>
        );
      case 'experience':
        return <Section label={L.experience} entries={data.experience} style={ovStyle('experience')} />;
      case 'education':
        return <Section label={L.education} entries={data.education} style={ovStyle('education')} />;
      default:
        return null;
    }
  };

  return (
    <div className={styles.wrap} style={{
      ['--body-font' as any]: `"${d.bodyFont}", sans-serif`,
      ['--heading-font' as any]: `"${d.headingFont}", sans-serif`,
      ['--fs' as any]: `${d.fontSize}pt`,
      ['--lh' as any]: `${d.lineHeight}`,
      ['--entry-gap' as any]: `${d.entryGap}px`,
      ['--section-gap' as any]: `${d.sectionGap}px`,
    }}>
      <div className={styles.pageBg} aria-hidden="true" />
      <aside className={styles.sidebar}>
        {layout.side.map(k => <Fragment key={k}>{renderSection(k)}</Fragment>)}
      </aside>
      <main className={styles.main}>
        <div className={styles.name}>{p.name}</div>
        <div className={styles.headline}>{p.headline}</div>
        {layout.main.map(k => <Fragment key={k}>{renderSection(k)}</Fragment>)}
      </main>
    </div>
  );
}

function Section({ label, entries, style }: { label: string; entries: CvData['experience']; style?: React.CSSProperties }) {
  if (!entries.length) return null;
  return (
    <div style={style}>
      <div className={styles.section}>{label}</div>
      {entries.map((entry, i) => (
        <div key={i} className={styles.entry}>
          <div className={styles.ehead}>
            <div className={styles.etitle}>{entry.title}</div>
            <div className={styles.edate}>{entry.startDate}<br/>{entry.endDate}</div>
          </div>
          <div className={styles.esub}>{entry.organization}{entry.location ? `, ${entry.location}` : ''}</div>
          {entry.intro && <div className={styles.eintro}>{entry.intro}</div>}
          {entry.bullets.length > 0 && <ul className={styles.bullets}>{entry.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
          {entry.stack && <div className={styles.stack}><b>Stack:</b> {entry.stack}</div>}
        </div>
      ))}
    </div>
  );
}
