'use client';

import { useI18n } from '@/i18n/I18nProvider';

export function LanguageToggle() {
  const { locale, hiAvailable, t, changeLocale } = useI18n();
  if (!hiAvailable) return null;

  return (
    <div
      className="lang-toggle"
      role="group"
      aria-label={t('languageGroupLabel')}
      data-testid="language-toggle"
    >
      <button
        type="button"
        className="lang-toggle__option"
        aria-pressed={locale === 'en-IN'}
        lang="en"
        onClick={() => changeLocale('en-IN')}
      >
        {t('languageEnglish')}
      </button>
      <button
        type="button"
        className="lang-toggle__option"
        aria-pressed={locale === 'hi-IN'}
        lang="hi"
        onClick={() => changeLocale('hi-IN')}
      >
        {t('languageHindi')}
      </button>
    </div>
  );
}
