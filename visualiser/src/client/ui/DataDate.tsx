import { t } from '../i18n';
import type { State } from '../state/store';

export function formatDataDate(iso: string | undefined, lang: 'en' | 'ar'): string | null {
  const ms = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(ms)) return null;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-LB-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Beirut' }).format(ms);
}

export function DataDate({ state }: { state: State }) {
  const date = formatDataDate(state.model?.generatedAt, state.lang);
  return date ? <p class="data-date">{t.dataUpdated(date)}</p> : null;
}
