export type FieldSet = 'all' | 'names';

export interface Model {
  schemaVersion: 2;
  fieldSet: FieldSet;
  sourceStamp: string;
  generatedAt: string;
  families: Family[];
  people: Person[];
  unions: Union[];
  branches: Branch[];
  issues?: Issue[];
  ignoredTabs?: { gid: number; title: string }[];
  spreadsheetId?: string;
  about?: About;
}
export interface About {
  thanks: string[];
  qr?: { src: string; link?: string };
}
export interface Family {
  id: string;
  title: string;
  titleAr?: string;
  rootIds: string[];
  personCount: number;
}
export interface PersonName {
  primary: string;
  alternates: string[];
  ar?: string;
  arStatus?: 'ok' | 'draft';
  folded: string;
}
export interface Person {
  id: string;
  key: string;
  familyId: string;
  name: PersonName;
  sex: 'M' | 'F' | 'U';
  role?: 'priest' | 'nun';
  parentId?: string;
  childIds: string[];
  generation: number;
  unionIds: string[];
  parentUnionId?: string;
  parentUnionInferred?: boolean;
  unnamed?: boolean;
  birth?: DateInfo;
  death?: DeathInfo;
  deceased?: boolean;
  emigration?: { text: string; country?: string };
  noteLines?: NoteLine[];
  annotations?: string[];
  anchors?: string[];
  cell?: { gid: number; a1: string; row: number; col: number; rowEnd: number };
  colour?: string;
}
export interface DateInfo {
  text: string;
  year?: number;
  month?: number;
  day?: number;
  approx?: boolean;
  registerEntry?: string;
  alternatives?: string[];
}
export interface DeathInfo extends DateInfo {
  diedYoung?: boolean;
  diedUnmarried?: boolean;
  context?: string;
}
export interface NoteLine {
  kind: 'or' | 'birthDeath' | 'spouse' | 'emigration' | 'note' | 'register' | 'other';
  text: string;
}
export interface Union {
  id: string;
  personId: string;
  order: number;
  partnerName: string;
  partnerNameAr?: string;
  partnerId?: string;
  partnerOrigin?: string;
  partnerBirthYear?: number;
  comment?: string;
  resolvedBy?: 'namedRange' | 'literalRange' | 'namedRangeText' | 'nameMatch';
  confidence?: 'high' | 'medium' | 'low';
}
export interface Branch {
  labelEn: string;
  labelAr?: string;
  personId?: string;
  linked: boolean;
}
export type Severity = 'error' | 'warning' | 'info';
export interface Issue {
  code: string;
  severity: Severity;
  gid: number;
  a1: string;
  personId?: string;
  message: string;
  detail?: Record<string, string>;
}
