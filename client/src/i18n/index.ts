import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './ar.json';
import en from './en.json';

const LANG_KEY = 'expense-tracker-lang';

export type AppLang = 'en' | 'ar';

export function readStoredLang(): AppLang | null {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'en' || v === 'ar') return v;
  } catch {
    /* ignore */
  }
  return null;
}

export function saveLang(lang: AppLang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
}

export function applyDocumentLang(lang: AppLang) {
  document.documentElement.lang = lang === 'ar' ? 'ar' : 'en';
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

const initialLang = readStoredLang() ?? 'ar';
applyDocumentLang(initialLang);

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function setAppLanguage(lang: AppLang) {
  saveLang(lang);
  applyDocumentLang(lang);
  void i18n.changeLanguage(lang);
}

export default i18n;