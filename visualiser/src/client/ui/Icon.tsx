const PATHS: Record<string, string> = {
  fit: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4',
  selected: 'M10 4a6 6 0 1 0 0.01 0M10 9a1 1 0 1 0 0.01 0',
  root: 'M4 3v14M4 10h12',
  plus: 'M10 4v12M4 10h12',
  minus: 'M4 10h12',
  list: 'M7 5h10M7 10h10M7 15h10M3 5h0.01M3 10h0.01M3 15h0.01',
  tree: 'M4 4h4M8 4v12M8 10h4M8 16h4M12 7h4M12 13h4',
  legend: 'M3 4h5v5H3zM14.5 6.5a2.5 2.5 0 1 0 0.01 0M3 15h14',
  close: 'M5 5l10 10M15 5L5 15',
  turn: 'M5 15V7a3 3 0 0 1 3-3h7M12 1l3 3-3 3',
  map: 'M3 5l4-2 6 2 4-2v12l-4 2-6-2-4 2zM7 3v12M13 5v12',
  filter: 'M3 5h14M6 10h8M9 15h2',
  download: 'M10 3v10M6 9l4 4 4-4M4 17h12',
};

export function Icon({ name }: { name: keyof typeof PATHS | string }) {
  return (
    <svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
