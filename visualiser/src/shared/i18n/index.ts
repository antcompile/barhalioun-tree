import { ar } from './ar';
import { en, type Dict } from './en';

export type Lang = 'en' | 'ar';
export type { Dict };
export const dictionaries: Record<Lang, Dict> = { en, ar };
