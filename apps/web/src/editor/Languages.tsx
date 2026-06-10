import type { CvData } from '@cv/types';
type Lang = CvData['languages'][number];
export function Languages({ items, onChange }: { items: Lang[]; onChange: (v: Lang[]) => void }) {
  const set = (i: number, k: keyof Lang, v: string) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  const add = () => onChange([...items, { name: '', level: '' }]);
  const del = (i: number) => onChange(items.filter((_, j) => j !== i));
  return (
    <div className="block">
      <div className="block-h"><b>Languages</b><button onClick={add}>+ Add</button></div>
      {items.map((it, i) => (
        <div className="row" key={i}>
          <input placeholder="Language" value={it.name} onChange={e => set(i, 'name', e.target.value)} />
          <input placeholder="Level" value={it.level} onChange={e => set(i, 'level', e.target.value)} />
          <button className="danger" onClick={() => del(i)}>✕</button>
        </div>
      ))}
    </div>
  );
}
