export interface ArabicSpelling {
  text: string;
  draft: boolean;
}

export interface SearchFields {
  given: string;
  alternates: string[];
  arabic: ArabicSpelling[];
  father?: string;
  grandfather?: string;
  fatherAr?: ArabicSpelling[];
  grandfatherAr?: ArabicSpelling[];
  family: string[];
  anchors: string[];
  spouses: string[];
  birthYear?: number;
  birthApprox?: boolean;
  deathYear?: number;
  register: string[];
  emigration: string[];
  notes: string[];
}

export interface SearchRecord {
  key: string;
  fields: SearchFields;
  order: { family: number; generation: number; sheet: number };
}

export type FieldName =
  | 'given'
  | 'alternates'
  | 'arabic'
  | 'father'
  | 'grandfather'
  | 'fatherAr'
  | 'grandfatherAr'
  | 'family'
  | 'anchors'
  | 'spouses'
  | 'birth'
  | 'death'
  | 'register'
  | 'emigration'
  | 'notes';

export type Tier = 'exact' | 'prefix' | 'equivalent' | 'sound' | 'typo' | 'skeleton';

export interface MatchedWord {
  word: string;
  field: FieldName;
  tier: Tier;
  value?: string;
}

export interface SearchResult {
  key: string;
  score: number;
  close: boolean;
  matched: MatchedWord[];
}

export interface SearchResponse {
  total: number;
  close: boolean;
  results: SearchResult[];
}
