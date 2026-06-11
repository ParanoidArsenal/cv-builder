import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { CvData, Language } from '@cv/types';
import { api } from '../api';
import { PhotoField } from '../editor/PhotoField';
import { CvTemplate } from '../template/CvTemplate';
import { StringList } from '../editor/StringList';
import { Entries } from '../editor/Entries';
import { Languages } from '../editor/Languages';
import '../editor/editor.css';

export function EditPage() {
  const { id } = useParams();
  const { data: cv, isError } = useQuery({ queryKey: ['cv', id], queryFn: () => api.get(id!) });
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [data, setData] = useState<CvData | null>(null);
  const [saved, setSaved] = useState(true);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const loadedFor = useRef<string>();
  const first = useRef(true);

  useEffect(() => {
    if (cv && loadedFor.current !== cv.id) {
      setTitle(cv.title); setLanguage(cv.language); setData(cv.data); setPhotoUrl(cv.photoPath);
      loadedFor.current = cv.id; first.current = true;
    }
  }, [cv]);

  useEffect(() => {
    if (!data || !id) return;
    if (first.current) { first.current = false; return; }
    setSaved(false);
    const t = setTimeout(() => { api.update(id, { title, language, data }).then(() => setSaved(true)); }, 600);
    return () => clearTimeout(t);
  }, [title, language, data, id]);

  if (isError) return <div className="loading">Failed to load this CV. <a href="/">Back to all CVs</a></div>;
  if (!cv || !data) return <div className="loading">Loading…</div>;
  const patch = (p: Partial<CvData>) => setData(d => ({ ...d!, ...p }));
  const pf = (k: keyof CvData['profile'], v: string) => setData(d => ({ ...d!, profile: { ...d!.profile, [k]: v } }));
  const profileKeys = ['name', 'headline', 'location', 'phone', 'email', 'github', 'telegram'] as const;

  return (
    <div className="editor">
      <div className="topbar">
        <a href="/">← All CVs</a>
        <input className="title-input" value={title} onChange={e => setTitle(e.target.value)} />
        <select value={language} onChange={e => setLanguage(e.target.value as Language)}>
          <option value="en">EN</option><option value="ru">RU</option>
        </select>
        <select value={data.font || 'Noto Serif'} onChange={e => patch({ font: e.target.value })}>
          <optgroup label="Sans-serif">
            <option>Inter</option>
            <option>Roboto</option>
            <option>Noto Sans</option>
            <option>Liberation Sans</option>
            <option>DejaVu Sans</option>
          </optgroup>
          <optgroup label="Serif">
            <option>Noto Serif</option>
            <option>Liberation Serif</option>
            <option>DejaVu Serif</option>
          </optgroup>
          <optgroup label="Monospace">
            <option>DejaVu Sans Mono</option>
            <option>Liberation Mono</option>
          </optgroup>
        </select>
        <span className="save">{saved ? 'Saved ✓' : 'Saving…'}</span>
        <button className="pdf" onClick={() => window.open(api.pdfUrl(id!), '_blank')}>Export PDF</button>
      </div>
      <div className="cols">
        <div className="form">
          <div className="block">
            <b>Profile</b>
            {profileKeys.map(k => (
              <input key={k} placeholder={k} value={data.profile[k]} onChange={e => pf(k, e.target.value)} />
            ))}
            <PhotoField cvId={id!} photoUrl={photoUrl} onUploaded={setPhotoUrl} />
          </div>
          <StringList label="Summary" items={data.summary} onChange={s => patch({ summary: s })} multiline />
          <StringList label="Skills" items={data.skills} onChange={s => patch({ skills: s })} />
          <Languages items={data.languages} onChange={l => patch({ languages: l })} />
          <Entries label="Experience" items={data.experience} onChange={x => patch({ experience: x })} />
          <Entries label="Education" items={data.education} onChange={x => patch({ education: x })} />
        </div>
        <div className="preview"><div className="preview-scale"><CvTemplate data={data} language={language} photoUrl={photoUrl} /></div></div>
      </div>
    </div>
  );
}
