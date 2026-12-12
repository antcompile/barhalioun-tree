import type { Model } from '../../shared/model';

export interface DataAdapter {
  load(knownStamp?: string): Promise<Model | 'unchanged'>;
  poll?(): Promise<string | undefined>;
  stamp?(): string | undefined;
}
