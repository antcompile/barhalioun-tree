import { startApp } from '../client/boot';
import { memoryAdapter } from '../client/data/fileAdapter';
import { modelFromXlsx } from './pipeline';

const TEXT = {
  en: {
    title: 'Barhalioun families, offline copy',
    intro: 'This page reads a downloaded copy of the family workbook on this computer. Nothing is sent anywhere.',
    choose: 'Choose the workbook file (.xlsx)',
    reading: 'Reading the workbook',
    failed: 'This file could not be read as the family workbook.',
  },
  ar: {
    title: 'عائلات برحليون، نسخة بلا اتصال',
    intro: 'تقرأ هذه الصفحة نسخة منزلة من جدول العائلة على هذا الحاسوب. لا يرسل أي شيء إلى أي مكان.',
    choose: 'اختر ملف الجدول (.xlsx)',
    reading: 'نقرأ الجدول',
    failed: 'تعذرت قراءة هذا الملف على أنه جدول العائلة.',
  },
};

async function stampOf(bytes: Uint8Array): Promise<string> {
  try {
    const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
    return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return `local-${bytes.length}`;
  }
}

function picker() {
  const lang = /^ar\b/.test(navigator.language) ? 'ar' : 'en';
  const tx = TEXT[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const root = document.getElementById('app')!;
  root.innerHTML = '';
  const main = document.createElement('main');
  main.className = 'static-picker';
  const h1 = document.createElement('h1');
  h1.textContent = tx.title;
  const p = document.createElement('p');
  p.textContent = tx.intro;
  const label = document.createElement('label');
  label.className = 'text-button';
  label.textContent = tx.choose;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  input.className = 'visually-hidden';
  label.appendChild(input);
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  main.append(h1, p, label, status);
  root.appendChild(main);
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    status.textContent = tx.reading;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const parser = new DOMParser();
      const model = modelFromXlsx(bytes, {
        parseXml: (s) => parser.parseFromString(s, 'application/xml'),
        sourceStamp: await stampOf(bytes),
        fetchedAt: new Date(file.lastModified).toISOString(),
      });
      if (!model.families.length) throw new Error('empty');
      root.innerHTML = '';
      startApp({ adapter: memoryAdapter(model) });
    } catch {
      status.textContent = tx.failed;
    }
  });
}

picker();
