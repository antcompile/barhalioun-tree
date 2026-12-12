import { dictionaries, type Dict, type Lang } from '../shared/i18n';

export let t: Dict = dictionaries.en;
export let lang: Lang = 'en';

export function setLang(next: Lang) {
  lang = next;
  t = dictionaries[next];
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
  }
}
