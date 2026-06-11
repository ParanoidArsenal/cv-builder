import type { Layout } from '@cv/types';

type Region = 'main' | 'side';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
const without = (arr: string[], key: string) => arr.filter(k => k !== key);

export function reorder(layout: Layout, region: Region, from: number, to: number): Layout {
  const arr = [...layout[region]];
  if (from < 0 || from >= arr.length) return layout;
  const [k] = arr.splice(from, 1);
  arr.splice(clamp(to, 0, arr.length), 0, k);
  return { ...layout, [region]: arr };
}

export function moveBetween(layout: Layout, key: string, toRegion: Region, toIndex: number): Layout {
  const main = without(layout.main, key);
  const side = without(layout.side, key);
  const hidden = without(layout.hidden, key);
  const arr = toRegion === 'main' ? main : side;
  arr.splice(clamp(toIndex, 0, arr.length), 0, key);
  return { main, side, hidden };
}

export function hide(layout: Layout, key: string): Layout {
  return {
    main: without(layout.main, key),
    side: without(layout.side, key),
    hidden: [...without(layout.hidden, key), key],
  };
}

export function show(layout: Layout, key: string, region: Region): Layout {
  const main = without(layout.main, key);
  const side = without(layout.side, key);
  const hidden = without(layout.hidden, key);
  (region === 'main' ? main : side).push(key);
  return { main, side, hidden };
}
