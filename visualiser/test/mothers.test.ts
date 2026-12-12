import { attributeMothers } from '../src/shared/parse/mothers';

describe('attribution of children to a union', () => {
  it('no union: nothing', () => {
    expect(attributeMothers({ parentId: 'p', childIds: ['c'], unionIds: [] }).attributions).toEqual([]);
  });
  it('one union: not inferred', () => {
    expect(attributeMothers({ parentId: 'p', childIds: ['c1', 'c2'], unionIds: ['u1'] })).toEqual({
      attributions: [
        { childId: 'c1', unionId: 'u1', inferred: false },
        { childId: 'c2', unionId: 'u1', inferred: false },
      ],
      inferred: false,
    });
  });
  it('two unions: first one, inferred on every child', () => {
    const r = attributeMothers({ parentId: 'p', childIds: ['c1', 'c2'], unionIds: ['u1', 'u2'] });
    expect(r.inferred).toBe(true);
    expect(r.attributions.every((a) => a.unionId === 'u1' && a.inferred)).toBe(true);
  });
  it('wording such as "kids from S2" does not move children in version 1', () => {
    const r = attributeMothers({ parentId: 'p', childIds: ['c1'], unionIds: ['u1', 'u2'] });
    expect(r.attributions[0].unionId).toBe('u1');
  });
  it('no children: no inference reported', () => {
    expect(attributeMothers({ parentId: 'p', childIds: [], unionIds: ['u1', 'u2'] }).inferred).toBe(false);
  });
});
