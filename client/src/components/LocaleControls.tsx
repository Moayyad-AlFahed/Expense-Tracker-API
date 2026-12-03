import { useTranslation } from 'react-i18next';
import { setAppLanguage, type AppLang } from '../i18n';
import { useTheme } from '../theme/ThemeContext';

export function LocaleControls({
  compact,
  header,
}: {
  compact?: boolean;
  header?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const lang = (i18n.language === 'ar' ? 'ar' : 'en') as AppLang;

  function toggleLang() {
    setAppLanguage(lang === 'en' ? 'ar' : 'en');
  }

  const buttons = (
    <>
      <button
        type="button"
        className={`icon-btn lang-toggle${header ? ' icon-btn--header' : ''}`}
        onClick={toggleLang}
        aria-label={t('lang.switch')}
        title={lang === 'en' ? t('lang.ar') : t('lang.en')}
      >
        {compact && !header ? (lang === 'en' ? 'ع' : 'EN') : lang === 'en' ? 'AR' : 'En'}
      </button>
      <button
        type="button"
        className={`icon-btn${header ? ' icon-btn--header' : ''}`}
        onClick={toggleTheme}
        aria-label={t('theme.toggle')}
        title={t('theme.toggle')}
      >
        {theme === 'light' ? '☾' : '☀'}
      </button>
    </>
  );

  if (header) {
    return <div className="locale-controls">{buttons}</div>;
  }

  return buttons;
}