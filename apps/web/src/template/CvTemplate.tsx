import styles from './CvTemplate.module.css';
import { labels, type CvData, type Language } from '@cv/types';
import { Loc, Phone, Mail, Github, Telegram } from './icons';

export function CvTemplate({ data, language, photoUrl }: { data: CvData; language: Language; photoUrl: string | null }) {
  const L = labels[language];
  const p = data.profile;
  return (
    <div className={styles.wrap} style={{ fontFamily: `"${data.font || 'Noto Serif'}", sans-serif` }}>
      <div className={styles.pageBg} aria-hidden="true" />
      <aside className={styles.sidebar}>
        {photoUrl && <img className={styles.photo} src={photoUrl} alt="" />}
        <div>
          {p.location && <div className={styles.crow}><Loc/><span>{p.location}</span></div>}
          {p.phone && <div className={styles.crow}><Phone/><span>{p.phone}</span></div>}
          {p.email && <div className={styles.crow}><Mail/><a href={`mailto:${p.email}`}>{p.email}</a></div>}
          {p.github && <div className={styles.crow}><Github/><a href={`https://github.com/${p.github}`}>GitHub {p.github}</a></div>}
          {p.telegram && <div className={styles.crow}><Telegram/><a href={`https://t.me/${p.telegram.replace('@','')}`}>{p.telegram}</a></div>}
        </div>
        <div className={styles.sbh}>{L.skills}</div>
        {data.skills.map((s,i) => <div key={i} className={styles.skill}>{s}</div>)}
        <div className={styles.sbh}>{L.languages}</div>
        {data.languages.map((l,i) => <div key={i} className={styles.lang}><b>{l.name}</b> — {l.level}</div>)}
      </aside>
      <main className={styles.main}>
        <div className={styles.name}>{p.name}</div>
        <div className={styles.headline}>{p.headline}</div>
        {data.summary.map((s,i) => <div key={i} className={styles.summary}>{s}</div>)}
        <Section label={L.experience} entries={data.experience} />
        <Section label={L.education} entries={data.education} />
      </main>
    </div>
  );
}

function Section({ label, entries }: { label: string; entries: CvData['experience'] }) {
  if (!entries.length) return null;
  return (<>
    <div className={styles.section}>{label}</div>
    {entries.map((e,i) => (
      <div key={i} className={styles.entry}>
        <div className={styles.ehead}>
          <div className={styles.etitle}>{e.title}</div>
          <div className={styles.edate}>{e.startDate}<br/>{e.endDate}</div>
        </div>
        <div className={styles.esub}>{e.organization}{e.location?`, ${e.location}`:''}</div>
        {e.intro && <div className={styles.eintro}>{e.intro}</div>}
        {e.bullets.length>0 && <ul className={styles.bullets}>{e.bullets.map((b,j)=><li key={j}>{b}</li>)}</ul>}
        {e.stack && <div className={styles.stack}><b>Stack:</b> {e.stack}</div>}
      </div>
    ))}
  </>);
}
