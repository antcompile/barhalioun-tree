import type { Person } from '../../shared/model';
import type { Store } from '../state/store';
import { t } from '../i18n';
import { Icon } from './Icon';
import { MiniSymbol } from './MiniSymbol';

const sample = (sex: Person['sex'], extra: Partial<Person> = {}): Person =>
  ({ id: '', key: '', familyId: '', name: { primary: '', alternates: [], folded: '' }, sex, childIds: [], generation: 0, unionIds: [], ...extra }) as Person;

const ROWS: [Person, string][] = [
  [sample('M'), t.man],
  [sample('F'), t.woman],
  [sample('U'), t.sexUnknown],
  [sample('M', { role: 'priest' }), t.priest],
  [sample('F', { role: 'nun' }), t.nun],
  [sample('M', { unnamed: true }), t.unnamed],
];

export function Legend({ store }: { store: Store }) {
  return (
    <section class="legend" aria-label={t.legend}>
      <div class="legend-head">
        <span>{t.legend}</span>
        <button type="button" class="icon-button" aria-label={t.closeLegend} onClick={() => store.set({ legendOpen: false })}>
          <Icon name="close" />
        </button>
      </div>
      <ul>
        {ROWS.map(([p, label]) => (
          <li>
            <MiniSymbol person={p} />
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
