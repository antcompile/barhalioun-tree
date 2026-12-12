import type { Person } from '../../shared/model';
import { t } from '../i18n';
import { rowData } from '../state/people';
import type { State } from '../state/store';
import { MiniSymbol } from './MiniSymbol';

export interface RowProps {
  state: State;
  person: Person;
  id?: string;
  active?: boolean;
  role?: 'option';
  snippet?: { label: string; value: string } | null;
  onChoose: (id: string) => void;
}

export function PersonRow({ state, person, id, active, role, snippet, onChoose }: RowProps) {
  const d = rowData(state.index!, person, state.nameMode, state.lang);
  return (
    <li
      id={id}
      role={role}
      aria-selected={role === 'option' ? !!active : undefined}
      class={active ? 'person-row active' : 'person-row'}
      onMouseDown={(e) => role === 'option' && e.preventDefault()}
      onClick={() => onChoose(person.id)}
    >
      <button type="button" class="row-button" tabIndex={role === 'option' ? -1 : 0}>
        <span class="row-main">
          <MiniSymbol person={person} />
          <span class="row-lineage" dir="auto">
            {d.lineage}
          </span>
        </span>
        <span class="row-meta">
          <span dir="auto">{d.family}</span>
          <span>{t.generation(d.generation)}</span>
          {d.years && <bdi dir="ltr">{d.years}</bdi>}
          {d.arabic && (
            <span class="row-alt" dir="auto">
              {d.arabic}
            </span>
          )}
        </span>
        {snippet && (
          <span class="row-snippet">
            {snippet.label}: <bdi dir="auto">{snippet.value}</bdi>
          </span>
        )}
      </button>
    </li>
  );
}
