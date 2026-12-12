import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import type { NameMode } from '../tree/metrics';
import { actions, type State, type Store } from '../state/store';
import type { TreeHandle } from './TreeView';
import { exportViewPng, exportViewSvg, printBranch } from './exporter';

export function DisplayMenu({ store, state, inTree, tree, onReload }: { store: Store; state: State; inTree: boolean; tree: TreeHandle; onReload: () => void }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async (fn: () => boolean | Promise<boolean>) => {
    const ok = await fn();
    setFailed(!ok);
    if (ok) setOpen(false);
  };
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const modes: [NameMode, string][] = [
    ['latin', t.nameLatin],
    ['arabic', t.nameArabic],
    ['both', t.nameBoth],
  ];
  return (
    <div class="display" ref={ref}>
      <button type="button" class="icon-button" aria-label={t.display} title={t.display} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 5h14M3 10h14M3 15h14" />
          <circle cx="7" cy="5" r="1.6" />
          <circle cx="13" cy="10" r="1.6" />
          <circle cx="9" cy="15" r="1.6" />
        </svg>
      </button>
      {open && (
        <div class="display-panel" role="group" aria-label={t.display}>
          <fieldset class="segmented">
            <legend>{t.nameDisplay}</legend>
            <div class="segments">
              {modes.map(([m, label]) => (
                <button type="button" aria-pressed={state.nameMode === m} onClick={() => store.set({ nameMode: m })}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset class="segmented">
            <legend>{t.textSize}</legend>
            <div class="segments">
              {t.textSizes.map((label, i) => (
                <button type="button" aria-pressed={state.textSize === i} onClick={() => store.set({ textSize: i as 0 | 1 | 2 })}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          {inTree && (
            <fieldset class="segmented">
              <legend>{t.treeDirection}</legend>
              <div class="segments">
                {(['h', 'v'] as const).map((o) => (
                  <button
                    type="button"
                    aria-pressed={state.orientation === o}
                    onClick={() => {
                      if (state.orientation !== o) store.set({ orientation: o, camera: { kind: 'initial', nonce: Date.now() } });
                    }}
                  >
                    {o === 'h' ? t.directionH : t.directionV}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div class="display-toggles">
            <button
              type="button"
              class="text-button"
              onClick={() => {
                setOpen(false);
                onReload();
              }}
            >
              {t.reloadData}
            </button>
            {state.model?.about && (
              <button
                type="button"
                class="text-button"
                onClick={() => {
                  setOpen(false);
                  store.set({ view: 'about' });
                }}
              >
                {t.about}
              </button>
            )}
            <button
              type="button"
              class="text-button"
              onClick={() => {
                setOpen(false);
                store.set({ view: 'check' });
              }}
            >
              {t.checkData}
            </button>
          </div>
          {inTree && (
            <div class="display-toggles">
              <button type="button" class="text-button" aria-pressed={state.showCurves} onClick={() => store.set({ showCurves: !state.showCurves })}>
                {state.showCurves ? t.hideMarriageCurves : t.showMarriageCurves}
              </button>
              <button type="button" class="text-button" onClick={() => actions.expandEverything(store, true)}>
                {t.openEverything}
              </button>
              <button type="button" class="text-button" onClick={() => actions.expandEverything(store, false)}>
                {t.closeToStart}
              </button>
              <button type="button" class="text-button" aria-pressed={state.legendOpen} onClick={() => store.set({ legendOpen: !state.legendOpen })}>
                {t.legend}
              </button>
              <button
                type="button"
                class="text-button"
                aria-pressed={state.filtersOpen}
                onClick={() => {
                  setOpen(false);
                  store.set({ filtersOpen: !state.filtersOpen });
                }}
              >
                {t.filterTree}
              </button>
            </div>
          )}
          {inTree && (
            <div class="display-toggles" role="group" aria-label={t.export}>
              <p class="menu-label">{t.export}</p>
              {state.view === 'tree' && (
                <>
                  <button type="button" class="text-button" onClick={() => run(() => exportViewSvg(tree))}>
                    {t.exportSvg}
                  </button>
                  <button type="button" class="text-button" onClick={() => run(() => exportViewPng(tree))}>
                    {t.exportPng}
                  </button>
                </>
              )}
              <button type="button" class="text-button" onClick={() => run(() => printBranch(state, 'A4'))}>
                {t.printBranch('A4')}
              </button>
              <button type="button" class="text-button" onClick={() => run(() => printBranch(state, 'A3'))}>
                {t.printBranch('A3')}
              </button>
              {failed && (
                <p class="note" role="alert">
                  {t.exportFailed}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
