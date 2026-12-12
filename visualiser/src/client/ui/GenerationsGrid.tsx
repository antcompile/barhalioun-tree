import { useMemo, useState } from 'preact/hooks';
import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { computeStats } from '../state/stats';
import { actions, type State, type Store } from '../state/store';
import { PersonRow } from './PersonRow';

export function GenerationsGrid({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const s = useMemo(() => computeStats(index.model), [index]);
  const [cell, setCell] = useState<{ family: string; gen: number } | null>(null);
  const gens = s.perGeneration.map((g) => g.generation);
  const chosen = cell ? s.generationGrid.get(cell.family)?.get(cell.gen) ?? [] : [];
  return (
    <div class="generations">
      <p class="note">{t.generationsIntro}</p>
      <div class="table-scroll">
        <table class="matrix gen-grid">
          <caption class="visually-hidden">{t.byGeneration}</caption>
          <thead>
            <tr>
              <th scope="col">{t.filterFamily}</th>
              {gens.map((g) => (
                <th scope="col" class="num">
                  {g + 1}
                </th>
              ))}
              <th scope="col" class="num">
                {t.totalLabel}
              </th>
            </tr>
          </thead>
          <tbody>
            {index.model.families.map((f) => {
              const row = s.generationGrid.get(f.id);
              const name = familyTitle(index, f.id, state.lang);
              return (
                <tr>
                  <th scope="row">
                    <bdi dir="auto">{name}</bdi>
                  </th>
                  {gens.map((g) => {
                    const n = row?.get(g)?.length ?? 0;
                    return (
                      <td class="num">
                        {n > 0 && (
                          <button
                            type="button"
                            class="cell-button"
                            aria-pressed={cell?.family === f.id && cell.gen === g}
                            aria-label={t.generationCell(name, g + 1, n)}
                            onClick={() => setCell({ family: f.id, gen: g })}
                          >
                            {n}
                          </button>
                        )}
                      </td>
                    );
                  })}
                  <td class="num">{f.personCount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {cell && (
        <section class="browse-group">
          <h3>
            <bdi dir="auto">{familyTitle(index, cell.family, state.lang)}</bdi>, {t.generation(cell.gen + 1)} <span class="count">{t.peopleCount(chosen.length)}</span>
          </h3>
          <ul class="result-list">
            {chosen.map((id) => (
              <PersonRow state={state} person={index.byId.get(id)!} onChoose={(pid) => actions.reveal(store, pid)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
