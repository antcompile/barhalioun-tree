import type { Person } from '../../shared/model';
import { barPath, shapePath, symbolFor } from '../tree/markers';

export function MiniSymbol({ person }: { person: Person }) {
  const spec = symbolFor(person);
  const cls = spec.dotted ? 'sym dotted' : spec.filled ? 'sym filled' : 'sym hollow';
  return (
    <svg class="mini-symbol" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      <path class={cls} d={shapePath(spec.kind, 7, 8)} />
      {spec.bar && <path class="bar" d={barPath(7, 8)} />}
    </svg>
  );
}
