import { createHash } from 'node:crypto';
import { base32Lower, pathKey, personKey, sha256, utf8 } from './personKey';

describe('person key', () => {
  it('reproduces the shared test values of plan 01 section 2.8', () => {
    expect(personKey('123/adam~0/nouh~1')).toBe('w7abrdcwlaj3');
    expect(personKey('123/adam~0/_~0')).toBe('tk7kxine4jpf');
  });

  it('agrees with Node crypto on SHA-256', () => {
    for (const s of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(1000), 'يوسف/élie/😀']) {
      expect(Buffer.from(sha256(utf8(s))).toString('hex')).toBe(createHash('sha256').update(s, 'utf8').digest('hex'));
    }
  });

  it('encodes base32 RFC 4648 lower case without padding', () => {
    expect(base32Lower(utf8('foobar'))).toBe('mzxw6ytboi');
    expect(base32Lower(utf8('f'))).toBe('my');
  });

  it('builds the path key from K1 of the sanitised name', () => {
    expect(pathKey(123, [{ name: 'Adam', ordinal: 0 }, { name: 'Nouh', ordinal: 1 }])).toBe('123/adam~0/nouh~1');
    expect(pathKey(123, [{ name: 'Adam', ordinal: 0 }, { name: '', ordinal: 0 }])).toBe('123/adam~0/_~0');
    expect(pathKey(9, [{ name: 'Élie Jean', ordinal: 2 }])).toBe('9/elie jean~2');
    expect(pathKey(9, [{ name: '?', ordinal: 0 }])).toBe('9/_~0');
  });
});
