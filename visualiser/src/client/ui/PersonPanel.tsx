import { useEffect, useRef, useState } from 'preact/hooks';
import type { Person } from '../../shared/model';
import { t } from '../i18n';
import { describePath, familyTitle, personDetails, type SpouseDetail } from '../state/people';
import { pathBetween } from '../tree/focus';
import { actions, type Highlight, type PanelState, type State, type Store } from '../state/store';
import { boot, siteLink } from '../state/url';
import { symbolLabel } from '../tree/markers';
import { shownName, yearsText } from '../tree/metrics';
import { countryLabel } from './SearchResults';
import { copyPersonLink, lastCopy, onCopy } from './copyLink';
import { Icon } from './Icon';
import { MiniSymbol } from './MiniSymbol';
import { personActions } from './PersonActions';

const ORDER: PanelState[] = ['peek', 'half', 'full'];
const DRAG_THRESHOLD_PX = 40;

function PersonLink({ store, state, person }: { store: Store; state: State; person: Person }) {
  const years = yearsText(person);
  return (
    <button type="button" class="person-link" onClick={() => actions.reveal(store, person.id)}>
      <MiniSymbol person={person} />
      <span dir="auto">{shownName(person, state.nameMode)}</span>
      {years && <bdi class="years-inline">{years}</bdi>}
    </button>
  );
}

function DateLine({ label, d }: { label: string; d: { written: string; parsed?: string; approx: boolean } }) {
  return (
    <div class="fact">
      <dt>{label}</dt>
      <dd>
        <bdi dir="auto">{d.written}</bdi>
        {d.parsed && d.parsed !== d.written && (
          <span class="parsed">
            {' '}
            {t.readAs(d.parsed)}
          </span>
        )}
        {d.approx && <span class="mark">{t.approximateDate}</span>}
      </dd>
    </div>
  );
}

function SpouseItem({ store, state, s }: { store: Store; state: State; s: SpouseDetail }) {
  const index = state.index!;
  const target = s.targetId ? index.byId.get(s.targetId) : undefined;
  return (
    <li class="spouse-item">
      {target ? (
        <PersonLink store={store} state={state} person={target} />
      ) : (
        <p class="spouse-name">
          <bdi dir="auto">{state.nameMode !== 'latin' && s.arabic ? s.arabic : s.name}</bdi>
        </p>
      )}
      <p class="spouse-detail">
        {s.origin && <bdi dir="auto">{t.from(s.origin.replace(/^\((.*)\)$/, '$1'))}</bdi>}
        {s.birthYear !== undefined && <span>{t.bornYear(s.birthYear)}</span>}
        {s.otherFamilyId && <span>{familyTitle(index, s.otherFamilyId, state.lang)}</span>}
        {s.comment && <bdi dir="auto">{s.comment}</bdi>}
      </p>
      {s.unresolved && <span class="mark">{t.linkUnresolved}</span>}
    </li>
  );
}

function Highlighter({ store, state, id }: { store: Store; state: State; id: string }) {
  const modes: [Highlight, string][] = [
    ['both', t.highlightBoth],
    ['ancestors', t.highlightAncestors],
    ['descendants', t.highlightDescendants],
  ];
  const picking = state.path && !state.path.to;
  const path = state.path?.to ? state.path : null;
  const index = state.index!;
  return (
    <fieldset class="segmented">
      <legend>{t.highlight}</legend>
      <div class="segments">
        {modes.map(([m, label]) => (
          <button type="button" aria-pressed={!state.path && state.highlight === m} onClick={() => store.set({ highlight: m, path: null })}>
            {label}
          </button>
        ))}
        <button type="button" aria-pressed={!!state.path} onClick={() => store.set({ path: state.path ? null : { from: id, to: null } })}>
          {t.pathTo}
        </button>
      </div>
      {picking && (
        <p class="note" role="status">
          {t.pathPick}
        </p>
      )}
      {path && <PathText state={state} from={path.from} to={path.to!} />}
    </fieldset>
  );
}

function PathText({ state, from, to }: { state: State; from: string; to: string }) {
  const index = state.index!;
  const chain = pathBetween(index, from, to);
  return (
    <div class="path-text" role="status">
      <p class="note">{t.pathBetween(shownName(index.byId.get(from)!, state.nameMode), shownName(index.byId.get(to)!, state.nameMode))}</p>
      <p dir="auto">{chain ? describePath(index, chain, state.nameMode) : t.pathNone}</p>
    </div>
  );
}

function CopyLink({ store, id }: { store: Store; id: string }) {
  const [, bump] = useState(0);
  useEffect(() => onCopy(() => bump((n) => n + 1)), []);
  const mine = lastCopy && lastCopy.id === id ? lastCopy : null;
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (mine?.result === 'manual') field.current?.select();
  }, [mine]);
  return (
    <div class="copy">
      <button type="button" class="text-button" onClick={() => copyPersonLink(store, id)}>
        {t.copyLink}
      </button>
      {mine?.result === 'copied' && (
        <span class="note" role="status">
          {t.linkCopied}
        </span>
      )}
      {mine?.result === 'manual' && (
        <label class="manual-copy">
          <span>{t.copyThisLink}</span>
          <input ref={field} type="text" readOnly value={mine.link} dir="ltr" onFocus={(e) => (e.currentTarget as HTMLInputElement).select()} />
        </label>
      )}
    </div>
  );
}

export function PersonPanel({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const details = state.selection ? personDetails(index, state.selection) : null;
  const drag = useRef<{ y: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const s = store.get();
      if (s.menu) return;
      if (s.path) store.set({ path: null });
      else if (s.panel !== 'closed') store.set({ panel: 'closed', focusId: s.selection });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store]);

  if (!details || state.panel === 'closed') return null;
  const { person } = details;

  const step = (dir: 1 | -1) => {
    const i = ORDER.indexOf(state.panel);
    if (dir < 0 && i === 0) store.set({ panel: 'closed' });
    else store.set({ panel: ORDER[Math.max(0, Math.min(ORDER.length - 1, i + dir))] });
  };
  const onPointerDown = (e: PointerEvent) => {
    drag.current = { y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (dy > DRAG_THRESHOLD_PX) step(-1);
    else if (dy < -DRAG_THRESHOLD_PX) step(1);
    else store.set({ panel: state.panel === 'full' ? 'peek' : ORDER[ORDER.indexOf(state.panel) + 1] });
  };

  const years = yearsText(person);
  const site = siteLink(boot().siteBaseUrl ?? undefined, person.key, state.lang);
  const title = shownName(person, state.nameMode);
  const otherScript = state.nameMode === 'latin' ? details.arabic : details.arabic ? details.name : undefined;
  const branches = index.model.branches.filter((b) => b.personId && index.byId.get(b.personId)?.familyId === person.familyId);
  const roleWords = symbolLabel(person, t);

  return (
    <aside class="panel" data-state={state.panel} aria-label={title}>
      <div class="panel-head">
        <button type="button" class="panel-handle" aria-label={t.panelHandle} onPointerDown={onPointerDown} onPointerUp={onPointerUp} />
        <button type="button" class="icon-button" aria-label={t.close} onClick={() => store.set({ panel: 'closed', focusId: person.id })}>
          <Icon name="close" />
        </button>
      </div>
      <div class="panel-body">
        <h2 class="panel-title">
          <MiniSymbol person={person} />
          <span dir="auto">{title}</span>
        </h2>
        {otherScript && (
          <p class="panel-alt">
            <bdi dir="auto">{otherScript}</bdi>
            {details.arabicDraft && <span class="mark">{t.arabicDraft}</span>}
          </p>
        )}
        {years && (
          <p class="panel-years">
            <bdi dir="ltr">{years}</bdi>
          </p>
        )}
        <p class="note">{roleWords}</p>
        {details.alternates.length > 0 && (
          <p class="note">
            {t.alsoWritten}: <bdi dir="auto">{details.alternates.reduce((a, b) => t.listJoin(a, b))}</bdi>
          </p>
        )}

        <dl class="facts">
          {details.birth && <DateLine label={t.born} d={details.birth} />}
          {details.death && <DateLine label={t.died} d={details.death} />}
          {!details.death && person.deceased && (
            <div class="fact">
              <dt>{t.died}</dt>
              <dd>{t.deceasedMarked}</dd>
            </div>
          )}
          {details.death?.young && (
            <div class="fact">
              <dt />
              <dd>{t.diedYoung}</dd>
            </div>
          )}
          {details.death?.unmarried && (
            <div class="fact">
              <dt />
              <dd>{t.diedUnmarried}</dd>
            </div>
          )}
          {details.registerEntries.map((r) => (
            <div class="fact">
              <dt>{t.registerEntry}</dt>
              <dd>
                <bdi dir="ltr">{r}</bdi>
              </dd>
            </div>
          ))}
          {details.emigration && (
            <div class="fact">
              <dt>{t.emigrated}</dt>
              <dd>
                <bdi dir="auto">{details.emigration.text}</bdi>
                {details.emigration.country && details.emigration.country !== details.emigration.text && (
                  <span class="parsed"> {t.readAs(countryLabel(details.emigration.country, state.lang))}</span>
                )}
              </dd>
            </div>
          )}
        </dl>
        {details.motherAssumed && <p class="mark-line">{t.motherAssumed}</p>}
        {details.nothingRecorded && <p class="note">{t.nothingRecorded}</p>}

        {details.notes.length > 0 && (
          <>
            <h3>{t.notes}</h3>
            <ul class="notes">
              {details.notes.map((n) => (
                <li dir="auto">{n}</li>
              ))}
            </ul>
          </>
        )}
        {details.sideNotes.length > 0 && (
          <>
            <h3>{t.sideNotes}</h3>
            <ul class="notes">
              {details.sideNotes.map((n) => (
                <li dir="auto">{n}</li>
              ))}
            </ul>
          </>
        )}

        <div class="actions">
          {personActions(store, state, person.id).map((a) => (
            <button type="button" class="text-button" onClick={a.run}>
              {a.label}
            </button>
          ))}
        </div>
        <CopyLink store={store} id={person.id} />
        {site && (
          <p>
            <a class="text-button" href={site} target="_blank" rel="noopener">
              {t.openOnWebsite}
            </a>
          </p>
        )}

        <Highlighter store={store} state={state} id={person.id} />

        {details.parent && (
          <>
            <h3>{t.parent}</h3>
            <PersonLink store={store} state={state} person={details.parent} />
          </>
        )}
        {details.spouses.length > 0 && (
          <>
            <h3>{t.spouses}</h3>
            <ul>
              {details.spouses.map((s) => (
                <SpouseItem store={store} state={state} s={s} />
              ))}
            </ul>
          </>
        )}
        <h3>{t.children}</h3>
        {details.children.length ? (
          <ul>
            {details.children.map((c) => (
              <li>
                <PersonLink store={store} state={state} person={c} />
              </li>
            ))}
          </ul>
        ) : (
          <p class="note">{t.noChildren}</p>
        )}
        {details.siblings.length > 0 && (
          <>
            <h3>{t.siblings}</h3>
            <ul>
              {details.siblings.map((c) => (
                <li>
                  <PersonLink store={store} state={state} person={c} />
                </li>
              ))}
            </ul>
          </>
        )}
        {branches.length > 0 && (
          <>
            <h3>{t.jumpToBranch}</h3>
            <ul>
              {branches.map((b) => (
                <li>
                  <button type="button" class="person-link" onClick={() => actions.reveal(store, b.personId!)}>
                    <span dir="auto">{state.lang === 'ar' && b.labelAr ? b.labelAr : b.labelEn}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </aside>
  );
}
