import React from 'react';
import styles from './sections.module.css';
import { labels, type CvData, type Language, resolveDesign, isCustomKey, customKey } from '@cv/types';
import { Loc, Phone, Mail, Github, Telegram } from './icons';

export function cssVars(design: ReturnType<typeof resolveDesign>, theme: Record<string, string>): React.CSSProperties {
  return {
    ['--body-font' as any]: `"${design.bodyFont}", sans-serif`,
    ['--heading-font' as any]: `"${design.headingFont}", sans-serif`,
    ['--fs' as any]: `${design.fontSize}pt`,
    ['--lh' as any]: `${design.lineHeight}`,
    ['--entry-gap' as any]: `${design.entryGap}px`,
    ['--section-gap' as any]: `${design.sectionGap}px`,
    ...Object.fromEntries(Object.entries(theme).map(([k, v]) => [`--${k}`, v])),
  } as React.CSSProperties;
}

export type Ctx = {
  data: CvData;
  language: Language;
  photoUrl: string | null;
  design: ReturnType<typeof resolveDesign>;
};

export function Header({ data }: { data: CvData }) {
  const p = data.profile;
  return (
    <>
      <div className={styles.name}>{p.name}</div>
      <div className={styles.headline}>{p.headline}</div>
    </>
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

export function renderSection(key: string, ctx: Ctx): React.ReactNode {
  const { data, language, photoUrl, design } = ctx;
  const L = labels[language];
  const p = data.profile;

  const ovStyle = (sectionKey: string): React.CSSProperties => {
    const o = design.overrides[sectionKey];
    return {
      ...(o?.font ? { fontFamily: `"${o.font}", sans-serif` } : {}),
      ...(o?.fontSize ? { fontSize: `${o.fontSize}pt` } : {}),
    };
  };

  if (isCustomKey(key)) {
    const section = (data.customSections ?? []).find((s) => customKey(s.id) === key);
    if (!section) return null;
    const style = ovStyle(key);
    if (section.shape === 'entries') {
      return <Section label={section.title} entries={section.entries} style={style} />;
    }
    if (section.shape === 'list') {
      return (
        <div style={style}>
          <div className={styles.sbh}>{section.title}</div>
          {section.list.map((item, i) => <div key={i} className={styles.skill}>{item}</div>)}
        </div>
      );
    }
    return (
      <div style={style}>
        <div className={styles.sbh}>{section.title}</div>
        {section.text.map((paragraph, i) => <div key={i} className={styles.summary}>{paragraph}</div>)}
      </div>
    );
  }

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
}
