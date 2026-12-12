import { useMemo } from 'preact/hooks';
import type { Issue, Person } from '../../shared/model';
import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { shownName } from '../tree/metrics';
import { actions, type State, type Store } from '../state/store';
import { dataFindings, similarNames, type CheckKind, type Finding, type Pool, type SimilarPair, type Spelling } from '../state/spelling';

const LINKS_GID = 1017195745;
const POOLS: Pool[] = ['F', 'M', 'family', 'U'];

const column = (generation: number) => String.fromCharCode(64 + Math.min(Math.max(generation, 1), 26));

function groupBy<T, K>(items: T[], key: (x: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const x of items) {
    const k = key(x);
    const list = m.get(k);
    if (list) list.push(x);
    else m.set(k, [x]);
  }
  return m;
}

export function CheckPage({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const model = index.model;
  const pairs = useMemo(() => similarNames(model), [model]);
  const findings = useMemo(() => dataFindings(model), [model]);
  const issues = model.issues ?? [];
  const lang = state.lang;

  const tabTitle = (gid: number) => (gid === LINKS_GID ? 'Links' : model.families.find((f) => f.id === `f${gid}`) ? familyTitle(index, `f${gid}`, lang) : String(gid));
  const where = (p: Person) => t.checkColumn(familyTitle(index, p.familyId, lang), column(p.generation));

  const PersonLine = ({ id, spouse, extra }: { id: string; spouse?: boolean; extra?: string }) => {
    const p = index.byId.get(id);
    if (!p) return null;
    const name = shownName(p, state.nameMode);
    return (
      <li>
        <button type="button" class="check-row" onClick={() => actions.reveal(store, id)}>
          <span class="check-main" dir="auto">
            {extra ? <bdi>{extra}</bdi> : null}
            {extra ? ' · ' : null}
            <bdi>{spouse ? t.checkSpouseOf(name, p.sex) : name}</bdi>
          </span>
          <span class="check-meta">{where(p)}</span>
        </button>
      </li>
    );
  };

  const occurrences = (s: Spelling) => (
    <ul class="check-list">
      {s.personIds.map((id) => (
        <PersonLine id={id} />
      ))}
      {s.spouseOf.map((id) => (
        <PersonLine id={id} spouse />
      ))}
    </ul>
  );

  const pairsByPool = groupBy(pairs, (p: SimilarPair) => p.pool);
  const poolLabel: Record<Pool, string> = { M: t.poolM, F: t.poolF, U: t.poolU, family: t.poolFamily };
  const findingsByKind = groupBy(findings, (f: Finding) => f.kind);
  const issuesByCode = groupBy(issues, (i: Issue) => i.code);

  return (
    <div class="browse check">
      <div class="browse-head">
        <h2>{t.checkData}</h2>
        <button type="button" class="text-button" onClick={() => store.set({ view: 'tree' })}>
          {t.backToTree}
        </button>
      </div>
      <p class="note">{t.checkIntro}</p>

      <section>
        <h3>
          {t.checkSimilar} <span class="count">{pairs.length}</span>
        </h3>
        <p class="note">{t.checkSimilarNote}</p>
        {pairs.length === 0 && <p>{t.checkNone}</p>}
        {POOLS.filter((pool) => pairsByPool.has(pool)).map((pool) => (
          <details class="check-group">
            <summary>
              {poolLabel[pool]} <span class="count">{pairsByPool.get(pool)!.length}</span>
            </summary>
            <ul class="check-pairs">
              {pairsByPool.get(pool)!.map((pair) => (
                <li>
                  <details>
                    <summary dir="ltr" lang="en">
                      <span class="check-rare">{pair.rare.text}</span> <span class="count">{pair.rare.count}</span>
                      {' / '}
                      <span>{pair.common.text}</span> <span class="count">{pair.common.count}</span>
                    </summary>
                    {occurrences(pair.rare)}
                  </details>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section>
        <h3>
          {t.checkNames} <span class="count">{findings.length}</span>
        </h3>
        {findings.length === 0 && <p>{t.checkNone}</p>}
        {[...findingsByKind].map(([kind, list]) => (
          <details class="check-group">
            <summary>
              {t.checkKind[kind as CheckKind]} <span class="count">{list.length}</span>
            </summary>
            <ul class="check-list">
              {list.map((f) => (
                <PersonLine id={f.personId} spouse={f.spouse} extra={f.text} />
              ))}
            </ul>
          </details>
        ))}
      </section>

      {issues.length > 0 && (
      <section>
        <h3>
          {t.checkSheet} <span class="count">{issues.length}</span>
        </h3>
        {t.checkSheetNote && <p class="note">{t.checkSheetNote}</p>}
        {[...issuesByCode].map(([, list]) => (
          <details class="check-group">
            <summary>
              <span lang="en" dir="auto">{list[0].message}</span> <span class="count">{list.length}</span>
            </summary>
            <ul class="check-list">
              {list.map((i) => {
                const cell = t.checkCell(tabTitle(i.gid), i.a1);
                const detail = i.detail ? Object.values(i.detail).filter(Boolean).join(' · ') : '';
                return i.personId && index.byId.has(i.personId) ? (
                  <PersonLine id={i.personId} extra={detail ? `${cell} · ${detail}` : cell} />
                ) : (
                  <li class="check-static">
                    <span class="check-main" dir="auto">
                      <bdi>{cell}</bdi>
                      {detail ? ' · ' : null}
                      {detail ? <bdi>{detail}</bdi> : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </section>
      )}
    </div>
  );
}
