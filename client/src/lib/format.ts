import type { AppLang } from '../i18n';

const MONEY_LOCALE: Record<AppLang, string> = {
  ar: 'ar-SY',
  en: 'en-SY',
};

export function formatMoney(amount: number, lang: AppLang): string {
  const locale = MONEY_LOCALE[lang] ?? 'ar-SY';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'SYP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string, lang: AppLang): string {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  return new Date(iso).toLocaleDateString(locale);
}

export function monthName(monthIndex: number, lang: AppLang): string {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  return new Date(2000, monthIndex, 1).toLocaleString(locale, { month: 'long' });
}

export function formatPercent(ratio: number, lang: AppLang): string {
  const locale = MONEY_LOCALE[lang] ?? 'ar-SY';
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(ratio);
}