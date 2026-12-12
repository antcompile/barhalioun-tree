import { t } from '../i18n';
import type { State, Store } from '../state/store';
import { DataDate } from './DataDate';

export function AboutPage({ store, state }: { store: Store; state: State }) {
  const about = state.model?.about;
  const qr = about?.qr;
  return (
    <div class="browse about">
      <div class="browse-head">
        <h2>{t.about}</h2>
        <button type="button" class="text-button" onClick={() => store.set({ view: 'tree' })}>
          {t.backToTree}
        </button>
      </div>
      {about?.thanks.length ? (
        <section>
          <h3>{t.aboutThanks}</h3>
          {t.aboutLanguageNote && <p class="note">{t.aboutLanguageNote}</p>}
          {about.thanks.map((p) => (
            <p class="about-text" lang="en" dir="ltr">
              {p}
            </p>
          ))}
        </section>
      ) : null}
      {qr ? (
        <section class="about-support">
          <h3>{t.aboutSupport}</h3>
          <p>{t.aboutSupportText}</p>
          <img class="about-qr" src={qr.src} alt={t.aboutQrAlt} width={240} height={240} />
          {qr.link && (
            <>
              <p class="about-url" dir="ltr" lang="en">
                <a href={qr.link} target="_blank" rel="noopener noreferrer">
                  {qr.link.replace(/^https:\/\//, '')}
                </a>
              </p>
              <p>
                <a class="text-button" href={qr.link} target="_blank" rel="noopener noreferrer">
                  {t.aboutSupportLink}
                </a>
              </p>
            </>
          )}
        </section>
      ) : null}
      <DataDate state={state} />
    </div>
  );
}
