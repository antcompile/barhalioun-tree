import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { actions, VILLAGE, type State, type Store } from '../state/store';
import { bornAround, scopePeople, ticks, timeRange, TIME_HALF_WINDOW, TIME_TICK } from '../state/timeline';
import { reducedMotion } from '../tree/zoom';

const PLAY_STEP = 5;
const PLAY_MS = 900;

export function Timeline({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const familyId = state.familyId!;
  const people = useMemo(() => scopePeople(index, familyId, familyId === VILLAGE), [index, familyId]);
  const range = useMemo(() => timeRange(people), [people]);
  const [playing, setPlaying] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const year = state.timeYear;

  useEffect(() => {
    const el = bar.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setNarrow(el.clientWidth < 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => setPlaying(false), [familyId]);

  useEffect(() => {
    if (!playing || !range) return;
    const id = setInterval(() => {
      const cur = store.get().timeYear;
      const next = cur === null || cur >= range.max ? range.min : Math.min(range.max, cur + PLAY_STEP);
      actions.timeJump(store, next);
      if (next >= range.max) setPlaying(false);
    }, reducedMotion() ? PLAY_MS * 2 : PLAY_MS);
    return () => clearInterval(id);
  }, [playing, range]);

  if (!range) return <div class="timeline-empty" />;
  const count = year === null ? 0 : bornAround(people, year).ids.length;
  const marks = ticks(range.min, range.max, narrow && range.max - range.min > 150 ? TIME_TICK * 2 : TIME_TICK);
  const span = range.max - range.min;
  const value = year ?? range.min;

  return (
    <div class={year === null ? 'timeline' : 'timeline active'} ref={bar} role="group" aria-label={t.timeline}>
      <button
        type="button"
        class="icon-button"
        aria-label={playing ? t.timelinePause : t.timelinePlay}
        title={playing ? t.timelinePause : t.timelinePlay}
        aria-pressed={playing}
        onClick={() => setPlaying(!playing)}
      >
        <svg class="icon flip" viewBox="0 0 20 20" aria-hidden="true">
          {playing ? <path class="solid" d="M6 4h3v12H6zM11 4h3v12h-3z" /> : <path class="solid" d="M6 4l10 6-10 6z" />}
        </svg>
      </button>
      <div class="timeline-track">
        <input
          type="range"
          min={range.min}
          max={range.max}
          step={1}
          value={value}
          aria-label={t.timeline}
          aria-valuetext={year === null ? t.timelinePick : t.timelineBorn(year - TIME_HALF_WINDOW, year + TIME_HALF_WINDOW, count)}
          onInput={(e) => {
            setPlaying(false);
            actions.timeJump(store, Number((e.target as HTMLInputElement).value));
          }}
        />
        <div class="timeline-ticks" aria-hidden="true">
          {marks.map((y) => (
            <button
              type="button"
              tabIndex={-1}
              class="timeline-tick"
              style={{ insetInlineStart: `${((y - range.min) / span) * 100}%` }}
              onClick={() => {
                setPlaying(false);
                actions.timeJump(store, y);
              }}
            >
              {y}
            </button>
          ))}
        </div>
      </div>
      <p class="timeline-status" aria-live="polite">
        {year === null ? t.timelinePick : t.timelineBorn(year - TIME_HALF_WINDOW, year + TIME_HALF_WINDOW, count)}
      </p>
      {year !== null && (
        <button
          type="button"
          class="icon-button"
          aria-label={t.timelineClear}
          title={t.timelineClear}
          onClick={() => {
            setPlaying(false);
            actions.timeJump(store, null);
          }}
        >
          <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      )}
    </div>
  );
}
