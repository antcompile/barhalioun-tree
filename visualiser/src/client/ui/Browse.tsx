import { useState } from 'preact/hooks';
import type { Person } from '../../shared/model';
import { t } from '../i18n';
import { alphabetical, byDecade, familyTitle } from '../state/people';
import { actions, type BrowseTab, type State, type Store } from '../state/store';
import { BranchIndex } from './BranchIndex';
import { Diaspora } from './Diaspora';
import { GenerationsGrid } from './GenerationsGrid';
import { StatsView } from './StatsView';
import { PersonRow } from './PersonRow';


function Group({ state, store, id, title, people }: { state: State; store: Store; id?: string; title: string; people: Person[] }) {
  return (
    <section class="browse-group" id={id}>
      <h3>
        <span dir="auto">{title}</span> <span class="count">{t.peopleCount(people.length)}</span>
      </h3>
      <ul class="result-list">
        {people.map((p) => (
          <PersonRow state={state} person={p} onChoose={(pid) => actions.reveal(store, pid)} />
        ))}
      </ul>
    </section>
  );
}

export function Browse({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const tab = state.browseTab;
  const setTab = (b: BrowseTab) => store.set({ browseTab: b });
  const [familyId, setFamilyId] = useState(state.familyId ?? index.model.families[0]?.id);
  const families = [...index.model.families].sort((a, b) =>
    familyTitle(index, a.id, state.lang).localeCompare(familyTitle(index, b.id, state.lang), state.lang),
  );
  const tabs: [BrowseTab, string][] = [
    ['family', t.byFamily],
    ['generation', t.byGeneration],
    ['country', t.byCountry],
    ['decade', t.byDecade],
    ['branches', t.branches],
    ['stats', t.stats],
  ];
  const familyChooser = (
    <div class="chips" role="group" aria-label={t.filterFamily}>
      {families.map((f) => (
        <button type="button" class="chip" aria-pressed={f.id === familyId} onClick={() => setFamilyId(f.id)}>
          <span dir="auto">{familyTitle(index, f.id, state.lang)}</span>
        </button>
      ))}
    </div>
  );

  let body;
  if (tab === 'family') {
    const groups = alphabetical(index, familyId, state.nameMode, state.lang);
    body = (
      <>
        {familyChooser}
        <nav class="letters" aria-label={t.jumpToLetter}>
          {groups.map((g) => (
            <a href={`#letter-${encodeURIComponent(g.letter)}`} onClick={(e) => {
              e.preventDefault();
              document.getElementById(`letter-${encodeURIComponent(g.letter)}`)?.scrollIntoView({ block: 'start' });
            }}>
              {g.letter}
            </a>
          ))}
        </nav>
        {groups.map((g) => (
          <Group state={state} store={store} id={`letter-${encodeURIComponent(g.letter)}`} title={g.letter} people={g.people} />
        ))}
      </>
    );
  } else if (tab === 'generation') {
    body = <GenerationsGrid store={store} state={state} />;
  } else if (tab === 'country') {
    body = <Diaspora store={store} state={state} />;
  } else if (tab === 'branches') {
    body = <BranchIndex store={store} state={state} />;
  } else if (tab === 'stats') {
    body = <StatsView state={state} />;
  } else {
    body = byDecade(index).map((g) => (
      <Group state={state} store={store} title={g.decade === null ? t.yearNotKnown : t.decade(g.decade)} people={g.people} />
    ));
  }

  return (
    <div class="browse">
      <div class="browse-head">
        <h2>{t.browse}</h2>
        <button type="button" class="text-button" onClick={() => store.set({ view: 'tree' })}>
          {t.backToTree}
        </button>
      </div>
      <div class="tabs" role="group" aria-label={t.browse}>
        {tabs.map(([k, label]) => (
          <button type="button" class="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {body}
    </div>
  );
}
