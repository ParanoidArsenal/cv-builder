export function StringList({ label, items, onChange, multiline }: { label: string; items: string[]; onChange: (v: string[]) => void; multiline?: boolean }) {
  const set = (i: number, v: string) => onChange(items.map((it, j) => (j === i ? v : it)));
  const add = () => onChange([...items, '']);
  const del = (i: number) => onChange(items.filter((_, j) => j !== i));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const a = [...items]; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="block">
      <div className="block-h"><b>{label}</b><button onClick={add}>+ Add</button></div>
      {items.map((it, i) => (
        <div className="row" key={i}>
          {multiline ? <textarea value={it} onChange={e => set(i, e.target.value)} /> : <input value={it} onChange={e => set(i, e.target.value)} />}
          <div className="rowbtns">
            <button onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
            <button onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
            <button className="danger" onClick={() => del(i)}>✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}
