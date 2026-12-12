import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { actions, type State, type Store } from '../state/store';

export function BranchIndex({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const branches = index.model.branches ?? [];
  return (
    <div class="branches">
      <p class="note">{t.branchesIntro}</p>
      <ul class="result-list">
        {branches.map((b) => {
          const head = b.personId ? index.byId.get(b.personId) : undefined;
          const main = state.lang === 'ar' && b.labelAr ? b.labelAr : b.labelEn;
          const other = state.lang === 'ar' ? b.labelEn : b.labelAr;
          return (
            <li class="person-row">
              <button type="button" class="row-button" disabled={!head} onClick={() => head && actions.reveal(store, head.id)}>
                <span class="row-main" dir="auto">
                  {main}
                </span>
                {other && other !== main && (
                  <span class="row-alt" dir="auto">
                    {other}
                  </span>
                )}
                <span class="row-meta">{head ? familyTitle(index, head.familyId, state.lang) : t.branchNotLinked}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
