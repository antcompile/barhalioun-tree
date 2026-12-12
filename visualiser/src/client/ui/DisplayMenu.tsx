import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import type { NameMode } from '../tree/metrics';
import type { State, Store } from '../state/store';

export function DisplayMenu({ store, state, inTree, onReload }: { store: Store; state: State; inTree: boolean; onReload: () => void }) {
  const [open, setOpen] = useState(false);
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
          </div>
          {inTree && (
            <div class="display-toggles">
              <button
                type="button"
                class="text-button"
                aria-pressed={state.orientation === 'v'}
                onClick={() => store.set({ orientation: state.orientation === 'h' ? 'v' : 'h', camera: { kind: 'initial', nonce: Date.now() } })}
              >
                {t.orientation}
              </button>
              <button type="button" class="text-button" aria-pressed={state.showCurves} onClick={() => store.set({ showCurves: !state.showCurves })}>
                {state.showCurves ? t.hideMarriageCurves : t.showMarriageCurves}
              </button>
              <button type="button" class="text-button" aria-pressed={state.legendOpen} onClick={() => store.set({ legendOpen: !state.legendOpen })}>
                {t.legend}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
