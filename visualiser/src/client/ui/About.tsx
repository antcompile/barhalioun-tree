import { t } from '../i18n';
import type { State, Store } from '../state/store';

export function AboutPage({ store, state }: { store: Store; state: State }) {
  const about = state.model?.about;
  return (
    <div class="browse about">
      <div class="browse-head">
        <h2>{t.about}</h2>
        <button type="button" class="text-button" onClick={() => store.set({ view: 'tree' })}>
          {t.backToTree}
        </button>
      </div>
      {t.aboutLanguageNote && <p class="note">{t.aboutLanguageNote}</p>}
      {about?.note.length ? (
        <section lang="en" dir="ltr">
          <h3 lang={state.lang} dir="auto">{t.aboutNote}</h3>
          {about.note.map((p) => (
            <p class="about-text">{p}</p>
          ))}
        </section>
      ) : null}
      {about?.thanks.length ? (
        <section lang="en" dir="ltr">
          <h3 lang={state.lang} dir="auto">{t.aboutThanks}</h3>
          {about.thanks.map((p) => (
            <p class="about-text">{p}</p>
          ))}
        </section>
      ) : null}
    </div>
  );
}
