import { extractXlsx } from '../xlsx/extractXlsx';
import { parseWorkbook } from '../shared/parse/index';
import { toVisitorModel } from '../server/visitorModel';
import type { Model } from '../shared/model';

export interface PipelineOptions {
  parseXml: (xml: string) => Document;
  sourceStamp: string;
  fetchedAt: string;
  now?: Date;
}

export function modelFromXlsx(bytes: Uint8Array, o: PipelineOptions): Model {
  const snapshot = extractXlsx(bytes, { parseXml: o.parseXml, sourceStamp: o.sourceStamp, fetchedAt: o.fetchedAt });
  const { model } = parseWorkbook(snapshot, { now: o.now });
  return toVisitorModel(model, 'all');
}
