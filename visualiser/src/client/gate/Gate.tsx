import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Model } from '../../shared/model';
import { fromB64, openVaultOrNull, toB64, vaultKey, type Vault } from '../../shared/vault';
import type { DataAdapter } from '../data/adapter';
import { startApp } from '../boot';

const KEY_STORAGE = 'viz.accessKey';
const VAULT_URL = 'vault.json';
const STAMP_URL = 'stamp.json';

type Phase = 'checking' | 'form' | 'opening' | 'refused' | 'offline';

const TEXT = {
  en: {
    title: 'Barhalioun families',
    lead: 'This family tree is private. Enter the email address the family has on its list.',
    label: 'Email address',
    open: 'Open the family tree',
    opening: 'Opening…',
    refused: 'This email is not on the list. Check the spelling, or ask the family to add it.',
    offline: 'The site could not be reached. Check your connection and try again.',
  },
  ar: {
    title: 'عائلات برحليون',
    lead: 'شجرة العائلة هذه خاصة. أدخل بريدك الإلكتروني المسجّل لدى العائلة.',
    label: 'البريد الإلكتروني',
    open: 'افتح شجرة العائلة',
    opening: 'جارٍ الفتح…',
    refused: 'هذا البريد غير موجود في القائمة. تحقّق من الكتابة أو اطلب من العائلة إضافته.',
    offline: 'تعذّر الوصول إلى الموقع. تحقّق من الاتصال وحاول مجدداً.',
  },
};

const storage = {
  get: () => {
    try {
      return localStorage.getItem(KEY_STORAGE);
    } catch {
      return null;
    }
  },
  set: (v: string) => {
    try {
      localStorage.setItem(KEY_STORAGE, v);
    } catch {
      return;
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(KEY_STORAGE);
    } catch {
      return;
    }
  },
};

function savedLang(): 'en' | 'ar' {
  try {
    return localStorage.getItem('viz.lang') === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

async function fetchVault(): Promise<Vault> {
  const res = await fetch(VAULT_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Vault;
}

async function openModelOrNull(vault: Vault, key: Uint8Array): Promise<Model | null> {
  const json = await openVaultOrNull(vault, key);
  return json ? (JSON.parse(json) as Model) : null;
}

export function vaultAdapter(key: Uint8Array, first: Model): DataAdapter {
  let pending: Model | null = first;
  return {
    async load(knownStamp) {
      if (pending) {
        const m = pending;
        pending = null;
        return m;
      }
      const vault = await fetchVault();
      if (knownStamp && vault.sourceStamp === knownStamp) return 'unchanged';
      const model = await openModelOrNull(vault, key);
      if (!model) {
        storage.clear();
        location.reload();
        throw new Error('access removed');
      }
      return model;
    },
    async poll() {
      const res = await fetch(STAMP_URL, { cache: 'no-store' });
      if (!res.ok) return undefined;
      const body = (await res.json()) as { sourceStamp?: unknown };
      return typeof body.sourceStamp === 'string' ? body.sourceStamp : undefined;
    },
  };
}

async function tryKey(key: Uint8Array, vault?: Vault): Promise<Model | null> {
  return openModelOrNull(vault ?? (await fetchVault()), key);
}

function start(key: Uint8Array, model: Model) {
  storage.set(toB64(key));
  startApp({ adapter: vaultAdapter(key, model) });
}

function Gate() {
  const [phase, setPhase] = useState<Phase>(storage.get() ? 'checking' : 'form');
  const [email, setEmail] = useState('');
  const vault = useRef<Vault | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const lang = savedLang();
  const t = TEXT[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const saved = storage.get();
    if (!saved) return;
    tryKey(fromB64(saved))
      .then((model) => {
        if (model) return start(fromB64(saved), model);
        storage.clear();
        setPhase('form');
      })
      .catch(() => setPhase('offline'));
  }, []);

  useEffect(() => {
    if (phase === 'form' || phase === 'refused' || phase === 'offline') input.current?.focus();
  }, [phase]);

  const submit = async (e: Event) => {
    e.preventDefault();
    if (!email.trim() || phase === 'opening') return;
    setPhase('opening');
    try {
      vault.current ??= await fetchVault();
      const key = await vaultKey(vault.current, email);
      const model = await tryKey(key, vault.current);
      if (model) start(key, model);
      else setPhase('refused');
    } catch {
      vault.current = null;
      setPhase('offline');
    }
  };

  if (phase === 'checking') {
    return (
      <div class="gate">
        <p class="gate-lead">{t.opening}</p>
      </div>
    );
  }

  const message = phase === 'refused' ? t.refused : phase === 'offline' ? t.offline : null;
  return (
    <div class="gate">
      <form class="gate-card" onSubmit={submit} noValidate>
        <h1>{t.title}</h1>
        <p class="gate-lead">{t.lead}</p>
        <label for="gate-email">{t.label}</label>
        <input
          ref={input}
          id="gate-email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellcheck={false}
          dir="ltr"
          required
          value={email}
          aria-invalid={phase === 'refused'}
          aria-describedby={message ? 'gate-message' : undefined}
          onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
        />
        {message && (
          <p id="gate-message" class="gate-message" role="alert">
            {message}
          </p>
        )}
        <button type="submit" class="gate-submit" disabled={phase === 'opening'}>
          {phase === 'opening' ? t.opening : t.open}
        </button>
      </form>
    </div>
  );
}

export function unlockThenStart(mount: HTMLElement = document.getElementById('app')!) {
  render(<Gate />, mount);
}
