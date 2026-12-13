import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';

export const VAULT_VERSION = 1;
export const KDF_ITERATIONS = 600_000;
export const FIXED_SALT_SO_DEVICES_KEEP_THEIR_KEY = 'barhalioun.com/families access v1';

export interface Sealed {
  iv: string;
  ct: string;
}

export interface Vault {
  v: typeof VAULT_VERSION;
  sourceStamp: string;
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string };
  keys: Sealed[];
  data: Sealed;
}

const subtle = () => globalThis.crypto.subtle;
const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const own = (bytes: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(bytes);

export function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromB64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function normaliseEmail(email: string): string {
  return email.normalize('NFKC').trim().toLowerCase();
}

export function looksLikeEmail(s: string): boolean {
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s);
}

export async function emailKey(email: string, iterations = KDF_ITERATIONS, salt = FIXED_SALT_SO_DEVICES_KEEP_THEIR_KEY): Promise<Uint8Array> {
  const base = await subtle().importKey('raw', own(strToU8(normaliseEmail(email))), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: own(strToU8(salt)), iterations }, base, 256);
  return new Uint8Array(bits);
}

async function aes(raw: Uint8Array, use: 'encrypt' | 'decrypt'): Promise<CryptoKey> {
  return subtle().importKey('raw', own(raw), 'AES-GCM', false, [use]);
}

async function encrypt(raw: Uint8Array, plain: Uint8Array): Promise<Sealed> {
  const iv = random(12);
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, await aes(raw, 'encrypt'), own(plain)));
  return { iv: toB64(iv), ct: toB64(ct) };
}

async function decrypt(raw: Uint8Array, s: Sealed): Promise<Uint8Array | null> {
  try {
    const plain = await subtle().decrypt({ name: 'AES-GCM', iv: own(fromB64(s.iv)) }, await aes(raw, 'decrypt'), own(fromB64(s.ct)));
    return new Uint8Array(plain);
  } catch {
    return null;
  }
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function allowedEmails(emails: string[]): string[] {
  return [...new Set(emails.map(normaliseEmail).filter(looksLikeEmail))];
}

export async function seal(json: string, emails: string[], opts: { sourceStamp: string; iterations?: number }): Promise<Vault> {
  const iterations = opts.iterations ?? KDF_ITERATIONS;
  const allowed = allowedEmails(emails);
  if (!allowed.length) throw new Error('No allowed email: the site would open for nobody.');
  const dataKey = random(32);
  const keys: Sealed[] = [];
  for (const email of allowed) keys.push(await encrypt(await emailKey(email, iterations), dataKey));
  return {
    v: VAULT_VERSION,
    sourceStamp: opts.sourceStamp,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: FIXED_SALT_SO_DEVICES_KEEP_THEIR_KEY },
    keys: shuffle(keys),
    data: await encrypt(dataKey, gzipSync(strToU8(json))),
  };
}

export async function openVaultOrNull(vault: Vault, key: Uint8Array): Promise<string | null> {
  for (const k of vault.keys) {
    const dataKey = await decrypt(key, k);
    if (!dataKey) continue;
    const plain = await decrypt(dataKey, vault.data);
    return plain ? strFromU8(gunzipSync(plain)) : null;
  }
  return null;
}

export function vaultKey(vault: Vault, email: string): Promise<Uint8Array> {
  return emailKey(email, vault.kdf.iterations, vault.kdf.salt);
}
