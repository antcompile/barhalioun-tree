import { dataFindings, distance, nameWords, similarNames } from '../src/client/state/spelling';
import { publicIssue, toVisitorModel } from '../src/server/visitorModel';
import type { Model } from '../src/shared/model';

const person = (id: string, primary: string, sex: 'M' | 'F', extra: Record<string, unknown> = {}) => ({
  id, key: id, familyId: 'f1', name: { primary, alternates: [], folded: primary.toLowerCase() }, sex, childIds: [], generation: 2, unionIds: [], ...extra,
});

const model = (people: unknown[], unions: unknown[] = []) =>
  ({ schemaVersion: 2, fieldSet: 'all', sourceStamp: 's', generatedAt: 'g', families: [{ id: 'f1', title: 'Quorvan', rootIds: [], personCount: 0 }], people, unions, branches: [] }) as unknown as Model;

describe('spelling check', () => {
  it('measures edits, swaps included', () => {
    expect(distance('youssef', 'yousef', 2)).toBe(1);
    expect(distance('hanneh', 'hanenh', 2)).toBe(1);
    expect(distance('elias', 'tobias', 1)).toBe(2);
  });

  it('reads only the name part of a spouse cell', () => {
    expect(nameWords('Zeidan Jabbour Quorvan big Family Between Argentina')).toEqual(['Zeidan', 'Jabbour', 'Quorvan']);
    expect(nameWords('Mariam Bou Korvan')).toEqual(['Mariam', 'Korvan']);
    expect(nameWords('1. Hanneh1841/33 Korvan')).toEqual([]);
  });

  it('pairs a rare spelling with a common one of the same sex only', () => {
    const people = [
      person('a', 'Youssef', 'M'), person('b', 'Youssef', 'M'), person('c', 'Yousef', 'M'),
      person('d', 'Hanna', 'M'), person('e', 'Hanneh', 'F'),
    ];
    const pairs = similarNames(model(people));
    expect(pairs.map((p) => [p.pool, p.rare.text, p.rare.count, p.common.text, p.common.count])).toEqual([['M', 'Yousef', 1, 'Youssef', 2]]);
    expect(pairs[0].rare.personIds).toEqual(['c']);
  });

  it('checks family names from spouse cells against the family tabs', () => {
    const people = [person('a', 'Elias', 'M')];
    const unions = [{ id: 'u1', personId: 'a', order: 1, partnerName: 'Mariam Elias Quorvann' }];
    const pairs = similarNames(model(people, unions));
    expect(pairs.find((p) => p.pool === 'family')).toMatchObject({ rare: { text: 'Quorvann', spouseOf: ['a'] }, common: { text: 'Quorvan' } });
  });

  it('flags names and dates that break the conventions', () => {
    const people = [
      person('p', 'Elias', 'M', { birth: { text: '1900', year: 1900 } }),
      person('c', 'tanios', 'M', { parentId: 'p', birth: { text: '1905', year: 1905 }, death: { text: '1890', year: 1890 } }),
      person('u', '?', 'M'),
      person('x', 'Hanna_2', 'M'),
    ];
    const kinds = dataFindings(model(people)).map((f) => `${f.kind}:${f.personId}`);
    expect(kinds).toEqual(['deathBeforeBirth:c', 'parentAge:c', 'digits:x', 'symbols:x', 'lowercase:c']);
  });

  it('publishes sheet findings without web addresses or colours, and only on request', () => {
    const issue = { code: 'LINK_AS_URL', severity: 'info', gid: 1, a1: 'B2', message: 'm', detail: { value: 'https://docs.google.com/x', text: 'ok', colour: '#fff' } } as const;
    expect(publicIssue(issue)).toEqual({ code: 'LINK_AS_URL', severity: 'info', gid: 1, a1: 'B2', message: 'm', detail: { text: 'ok' } });
    expect(toVisitorModel({ ...model([]), issues: [issue] } as Model, 'all').issues).toBeUndefined();
  });
});
