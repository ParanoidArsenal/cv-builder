import type { CvData } from '@cv/types';
import { StringList } from './StringList';
type Entry = CvData['experience'][number];
export function Entries({ label, items, onChange }: { label: string; items: Entry[]; onChange: (v: Entry[]) => void }) {
  const setE = (i: number, patch: Partial<Entry>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const add = () => onChange([...items, { title: '', organization: '', location: '', startDate: '', endDate: '', intro: '', bullets: [], stack: '' }]);
  const del = (i: number) => onChange(items.filter((_, j) => j !== i));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const a = [...items]; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="block">
      <div className="block-h"><b>{label}</b><button onClick={add}>+ Add entry</button></div>
      {items.map((e, i) => (
        <div className="entry-edit" key={i}>
          <div className="entry-edit-h"><span>#{i + 1}</span>
            <div className="rowbtns">
              <button onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
              <button className="danger" onClick={() => del(i)}>Remove</button>
            </div>
          </div>
          <input placeholder="Title" value={e.title} onChange={ev => setE(i, { title: ev.target.value })} />
          <input placeholder="Organization" value={e.organization} onChange={ev => setE(i, { organization: ev.target.value })} />
          <input placeholder="Location" value={e.location} onChange={ev => setE(i, { location: ev.target.value })} />
          <div className="two">
            <input placeholder="Start (e.g. July 2021)" value={e.startDate} onChange={ev => setE(i, { startDate: ev.target.value })} />
            <input placeholder="End (e.g. Present)" value={e.endDate} onChange={ev => setE(i, { endDate: ev.target.value })} />
          </div>
          <textarea placeholder="Intro (optional)" value={e.intro || ''} onChange={ev => setE(i, { intro: ev.target.value })} />
          <StringList label="Bullets" items={e.bullets} onChange={b => setE(i, { bullets: b })} multiline />
          <input placeholder="Stack (optional)" value={e.stack || ''} onChange={ev => setE(i, { stack: ev.target.value })} />
        </div>
      ))}
    </div>
  );
}
